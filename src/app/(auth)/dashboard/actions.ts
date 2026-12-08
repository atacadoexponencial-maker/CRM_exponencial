"use server"

import { sessaoAtual } from "@/lib/sessao"
import {
  calcularMetricas,
  calcularPerformanceVendedores,
  compraEhDoAtendente,
  rangeDoPeriodo,
  type CardRow,
  type FiltroDashboard,
  type HistoryRow,
  type MetricasDashboard,
  type PerformanceVendedor,
  type PurchaseRow,
} from "@/lib/metricas-dashboard"

import {
  calcularVariacoes,
  contarCardsPorEtapa,
  filtrarParaHoje,
  minutosDesde,
  rangeAnterior,
  type EtapaComQuantidade,
  type VariacoesDashboard,
} from "@/lib/painel-dashboard"
import { ETAPAS_ENTRADA } from "@/app/(auth)/pipeline/etapas-e-tipos"
import { contatosDoFiltroPorCampo } from "@/lib/campos-personalizados-servidor"
import { listarMinhaAgenda, type ItemAgenda } from "@/app/(auth)/agenda/actions"
import { previaDaMensagemGravada } from "@/lib/whatsapp/recebimento"
import { fusoDaEmpresa } from "@/lib/fuso-da-empresa"
import { emPedacos, lerTodasAsLinhas } from "@/lib/ler-todas-as-linhas"

/** Quantos cards vão em cada consulta do histórico (o filtro vai no endereço da requisição). */
const CARDS_POR_CONSULTA = 200

export type { FiltroDashboard, MetricasDashboard, PerformanceVendedor, PeriodoKey } from "@/lib/metricas-dashboard"
export type { EtapaComQuantidade, Variacao, VariacoesDashboard } from "@/lib/painel-dashboard"

async function carregarDados(filtro: FiltroDashboard) {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return null

  // Atendente vê apenas as próprias métricas (o RLS de pipeline_cards já
  // restringe, mas forçamos o filtro para purchases e consistência)
  const atendenteId = perfil.role === "atendente" ? user.id : (filtro.atendenteId ?? null)

  // B38-07: contatos do filtro por campo, para os cards (e as compras, abaixo)
  const doCampoDosCards = await contatosDoFiltroPorCampo(supabase, perfil.workspace_id, filtro.campo)

  // Todas as linhas, e não só as 1000 primeiras que o Supabase devolve por consulta
  const [cardsData, purchasesData] = await Promise.all([
    lerTodasAsLinhas<CardRow>((de, ate) => {
      let consulta = supabase
        .from("pipeline_cards")
        .select("id, contact_id, etapa, funil, atendente_id, created_at")
        .eq("workspace_id", perfil.workspace_id)
      if (atendenteId) consulta = consulta.eq("atendente_id", atendenteId)
      return consulta.order("id").range(de, ate) as unknown as PromiseLike<{ data: CardRow[] | null; error: unknown }>
    }),
    lerTodasAsLinhas<PurchaseRow>(
      (de, ate) =>
        supabase
          .from("contact_purchases")
          // B13-03: compra de contato na lixeira não conta; volta ao restaurar.
          // B30-03: atendente da venda, para a performance e o filtro por atendente.
          .select("contact_id, data, valor, atendente_id, contato:contacts!inner(excluido_em)")
          .eq("workspace_id", perfil.workspace_id)
          .is("contato.excluido_em", null)
          .order("id")
          .range(de, ate) as unknown as PromiseLike<{ data: PurchaseRow[] | null; error: unknown }>
    ),
  ])

  const cards = cardsData.filter((c) => !doCampoDosCards || (!!c.contact_id && doCampoDosCards.has(c.contact_id)))

  const history: HistoryRow[] = []
  for (const ids of emPedacos(cards.map((c) => c.id), CARDS_POR_CONSULTA)) {
    history.push(
      ...(await lerTodasAsLinhas<HistoryRow>(
        (de, ate) =>
          supabase
            .from("pipeline_card_history")
            .select("card_id, para_etapa, created_at")
            .in("card_id", ids)
            .order("id")
            .range(de, ate) as unknown as PromiseLike<{ data: HistoryRow[] | null; error: unknown }>
      ))
    )
  }

  // B45-04: com filtro de atendente, as compras dos contatos da carteira dele
  let purchases = purchasesData
  // B38-07: só as compras dos contatos que atendem ao filtro por campo
  if (doCampoDosCards) purchases = purchases.filter((p) => doCampoDosCards.has(p.contact_id))
  if (atendenteId) {
    const carteira = await lerTodasAsLinhas<{ id: string }>((de, ate) =>
      supabase
        .from("contacts")
        .select("id")
        .eq("workspace_id", perfil.workspace_id)
        .eq("atendente_id", atendenteId)
        .order("id")
        .range(de, ate)
    )
    const contatosDoAtendente = new Set<string | null>(carteira.map((c) => c.id))
    purchases = purchases.filter((p) => compraEhDoAtendente(p, contatosDoAtendente))
  }

  return { perfil, cards, history, purchases }
}

export async function buscarMetricasDashboard(filtro: FiltroDashboard): Promise<MetricasDashboard | null> {
  const dados = await carregarDados(filtro)
  if (!dados) return null

  return calcularMetricas(dados.cards, dados.history, dados.purchases, rangeDoPeriodo(filtro, await fusoDaEmpresa()))
}

export async function buscarPerformanceVendedores(
  filtro: FiltroDashboard
): Promise<PerformanceVendedor[] | null> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil || !["admin", "gerente"].includes(perfil.role)) return null

  // B10-05: dados e atendentes não dependem um do outro.
  const [dados, { data: atendentesData }] = await Promise.all([
    carregarDados({ ...filtro, atendenteId: null }),
    supabase
      .from("profiles")
      .select("id, name")
      .eq("workspace_id", perfil.workspace_id)
      .eq("status", "active")
      .order("name"),
  ])
  if (!dados) return null

  const atendentes = (atendentesData ?? []).map((a) => ({ id: a.id as string, nome: a.name as string }))

  return calcularPerformanceVendedores(
    atendentes,
    dados.cards,
    dados.history,
    dados.purchases,
    rangeDoPeriodo(filtro, await fusoDaEmpresa())
  )
}

// ── B36-04: blocos novos do Dashboard ─────────────────────────────────────────

export type PainelDashboard = {
  metricas: MetricasDashboard
  variacoes: VariacoesDashboard
  funilEntrada: EtapaComQuantidade[]
  /** B41-06: os funis da empresa, com os cards por etapa (o gráfico escolhe qual mostrar). */
  funisDaEmpresa?: Array<{ id: string; nome: string; etapas: EtapaComQuantidade[] }>
}

/**
 * Métricas do período, a variação sobre o período anterior de mesmo tamanho e o
 * funil de Entrada por etapa, de uma leitura só. O filtro de atendente vale para
 * tudo; o Atendente vê só o que é dele.
 */
export async function buscarPainelDashboard(filtro: FiltroDashboard): Promise<PainelDashboard | null> {
  const dados = await carregarDados(filtro)
  if (!dados) return null

  const range = rangeDoPeriodo(filtro, await fusoDaEmpresa())
  const metricas = calcularMetricas(dados.cards, dados.history, dados.purchases, range)
  const anterior = calcularMetricas(dados.cards, dados.history, dados.purchases, rangeAnterior(range))

  // B41-06: as mesmas leituras de cards (filtro de atendente e RLS valem igual)
  const { supabase, perfil } = await sessaoAtual()
  const { data: funis } = perfil
    ? await supabase
        .from("funis")
        .select("id, nome, created_at, funil_etapas (id, nome, ordem)")
        .eq("workspace_id", perfil.workspace_id)
        .order("created_at")
    : { data: [] }
  return {
    metricas,
    variacoes: calcularVariacoes(metricas, anterior),
    funilEntrada: contarCardsPorEtapa(dados.cards, ETAPAS_ENTRADA, "entrada"),
    funisDaEmpresa: (funis ?? []).map((f) => ({
      id: f.id,
      nome: f.nome,
      etapas: contarCardsPorEtapa(
        dados.cards,
        [...(f.funil_etapas ?? [])].sort((a, b) => a.ordem - b.ordem).map((e) => ({ id: e.id, label: e.nome })),
        f.id
      ),
    })),
  }
}

export type TarefaDeHoje = ItemAgenda & { atrasado: boolean }

/** "Para hoje": as tarefas da Agenda de quem está logado, atrasadas e do dia. */
export async function listarParaHoje(): Promise<TarefaDeHoje[]> {
  return filtrarParaHoje(await listarMinhaAgenda(), await fusoDaEmpresa())
}

export type ConversaEsperando = {
  conversaId: string
  contatoNome: string
  trecho: string
  desde: string
  /** Minutos de espera, contados no servidor quando a tela abre. */
  minutosEsperando: number
  funil: "entrada" | "recompra" | null
}

/** Quantas conversas o bloco conta no máximo; a tela mostra as 5 mais antigas. */
const LIMITE_ESPERANDO = 50
/** O teto da função do banco. Com atendente escolhido, a busca vai até ele antes de filtrar. */
const TETO_ESPERANDO = 200

/**
 * "Esperando resposta": conversas abertas em que o cliente mandou a última
 * mensagem. A permissão é a do Chat (a função do banco roda com a de quem chama).
 *
 * Com um atendente escolhido no filtro do Dashboard (Admin e Gerente), ficam só as
 * conversas atribuídas a ele. O Atendente vê sempre as dele: o filtro não vale para ele.
 */
export async function listarEsperandoResposta(atendenteId?: string | null): Promise<{ conversas: ConversaEsperando[]; total: number }> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user) return { conversas: [], total: 0 }

  const doAtendente = perfil && perfil.role !== "atendente" ? (atendenteId ?? null) : null

  type Linha = { conversa_id: string; contato_nome: string | null; telefone: string | null; trecho: string | null; tipo: string | null; desde: string; funil: string | null }
  const { data } = await supabase.rpc("conversas_esperando_resposta", { p_limite: doAtendente ? TETO_ESPERANDO : LIMITE_ESPERANDO })
  let linhas = (data ?? []) as Linha[]

  if (doAtendente && linhas.length > 0) {
    // Em lotes, para a lista de ids caber no endereço da consulta.
    const atribuidas = new Set<string>()
    for (let i = 0; i < linhas.length; i += 100) {
      const { data: lote } = await supabase
        .from("conversations")
        .select("id")
        .eq("assigned_to", doAtendente)
        .in("id", linhas.slice(i, i + 100).map((l) => l.conversa_id))
      for (const c of lote ?? []) atribuidas.add(c.id)
    }
    linhas = linhas.filter((l) => atribuidas.has(l.conversa_id)).slice(0, LIMITE_ESPERANDO)
  }

  return {
    total: linhas.length,
    conversas: linhas.slice(0, 5).map((l) => ({
      conversaId: l.conversa_id,
      contatoNome: l.contato_nome || l.telefone || "—",
      trecho: previaDaMensagemGravada(l.tipo, l.trecho),
      desde: l.desde,
      minutosEsperando: minutosDesde(l.desde),
      funil: l.funil === "entrada" || l.funil === "recompra" ? l.funil : null,
    })),
  }
}
