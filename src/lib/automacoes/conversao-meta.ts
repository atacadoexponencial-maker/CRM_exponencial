// Ação "enviar conversão ao Meta" (B66-03). Avisa o Meta, pela API de Conversões para
// mensagens, que o contato que chegou por um anúncio de clique para o WhatsApp virou
// venda (ou outro evento do funil), para a campanha aprender com quem compra.
//
// Documentação: https://developers.facebook.com/documentation/ads-commerce/conversions-api/business-messaging
//
// O que decide o envio:
// - O contato precisa ter o clique do anúncio guardado (B66-01). Sem ele não há o que
//   enviar: a ação conta como feita e anota o porquê; o fluxo segue.
// - A conversão sai pelo número em que o contato chegou pelo anúncio (SUP-B66-03), que
//   precisa estar com os eventos do Meta ligados (B66-02). Tudo é lido com o filtro da
//   empresa: a conexão de outra empresa nunca é usada.
// - O valor é o da compra da venda, quando o card foi a Ganho pela janela de registrar
//   compra (B66-04); senão, o da compra mais recente do contato nos últimos 7 dias; sem
//   compra, o evento sai sem valor.
// - O identificador do evento é o mesmo quando a mesma execução repete o envio: o Meta
//   conta uma venda só.
// - Recusa do Meta vira falha no histórico, sem nova tentativa (SUP-B66-04).

import { createHash } from "node:crypto"
import { compraDoContato, compraRecenteDoContato, type CompraRecente } from "@/lib/compra-recente"
import { eventoDoMetaValido, type BlocoAcao, type ResultadoAcao } from "@/lib/fluxo-automacao"
import { empresaTemEventosDoMeta } from "@/lib/whatsapp/eventos-do-meta"
import { GRAPH } from "@/lib/whatsapp/versao-da-graph"
import type { ContextoDaExecucao } from "./contexto"

export const CONVERSAO_ENVIADA = "Conversão enviada ao Meta"
export const CONVERSAO_ENVIADA_SEM_VALOR = "Conversão enviada ao Meta: enviada sem valor"
export const CONTATO_SEM_ANUNCIO = "Não enviada: o contato não veio de anúncio"
export const EVENTOS_DESLIGADOS = "Não enviada: os eventos do Meta não estão ligados"
export const META_RECUSOU = "Falhou: o Meta recusou a conversão"
export const META_NAO_RESPONDEU = "Falhou: o Meta não respondeu"

const TEMPO_LIMITE_MS = 10_000

const falhou = (motivo: string): ResultadoAcao => ({ ok: false, motivo })
const anotou = (nota: string): ResultadoAcao => ({ ok: true, nota })

// Códigos da Graph para token sem a permissão ou vencido (os mesmos de `eventos-do-meta.ts`)
const CODIGOS_DE_PERMISSAO = [3, 10, 200, 294]
const CODIGO_DE_TOKEN_VENCIDO = 190

/** O motivo da recusa, em português, a partir da resposta da Graph. */
function motivoDaRecusa(status: number, codigo: number | undefined): string {
  if (codigo === CODIGO_DE_TOKEN_VENCIDO || status === 401) return "a conexão do número venceu. Reconecte o número"
  if (status === 403 || (codigo != null && CODIGOS_DE_PERMISSAO.includes(codigo))) {
    return "a conexão do número não tem permissão para eventos. Reconecte o número"
  }
  if (codigo === 100) return "o Meta não aceitou os dados da conversão"
  if (codigo === 4 || codigo === 17 || codigo === 80004 || status === 429) return "muitas conversões em pouco tempo"
  return codigo != null ? `erro ${codigo} do Meta` : "o Meta não respondeu como esperado"
}

/** O mesmo envio (regra, bloco, contato e venda) tem sempre o mesmo identificador. */
function identificadorDoEvento(partes: string[]): string {
  return createHash("sha256").update(partes.join("|")).digest("hex").slice(0, 40)
}

export async function enviarConversaoAoMeta(
  contexto: ContextoDaExecucao,
  contactId: string,
  bloco: BlocoAcao,
): Promise<ResultadoAcao> {
  const { supabase, gatilho } = contexto
  const evento = bloco.parametros.evento
  if (!eventoDoMetaValido(evento)) return falhou("A ação está sem configuração")

  const { data: contato, error } = await supabase
    .from("contacts")
    .select("anuncio_clique, anuncio_connection_id")
    .eq("id", contactId)
    .eq("workspace_id", gatilho.workspaceId)
    .maybeSingle()
  if (error) return falhou("Erro ao consultar o banco")

  if (!contato?.anuncio_clique) {
    const ligados = await empresaTemEventosDoMeta(supabase, gatilho.workspaceId)
    return anotou(ligados ? CONTATO_SEM_ANUNCIO : EVENTOS_DESLIGADOS)
  }
  if (!contato.anuncio_connection_id) return anotou(EVENTOS_DESLIGADOS)

  // O número em que o contato chegou pelo anúncio, da mesma empresa e ainda em uso
  const { data: conexao, error: erroDaConexao } = await supabase
    .from("whatsapp_connections")
    .select("waba_id, access_token, meta_dataset_id, canal, status")
    .eq("id", contato.anuncio_connection_id)
    .eq("workspace_id", gatilho.workspaceId)
    .maybeSingle()
  if (erroDaConexao) return falhou("Erro ao consultar o banco")
  if (
    !conexao?.meta_dataset_id ||
    !conexao.waba_id ||
    !conexao.access_token ||
    conexao.canal === "gateway" ||
    conexao.status === "removed"
  ) {
    return anotou(EVENTOS_DESLIGADOS)
  }

  // Sem conseguir ler a compra, não envia: sairia sem valor uma venda que tem valor
  let compra: CompraRecente | null
  try {
    // B66-04: o movimento para Ganho diz qual é a compra da venda; sem ela, a mais recente
    const daVenda = gatilho.tipo === "card_movido" && gatilho.compraId
      ? await compraDoContato(supabase, gatilho.workspaceId, contactId, gatilho.compraId)
      : null
    compra = daVenda ?? (await compraRecenteDoContato(supabase, gatilho.workspaceId, contactId))
  } catch {
    return falhou("Erro ao consultar o banco")
  }
  const dados: Record<string, unknown> = {
    event_name: evento,
    event_time: Math.floor(Date.now() / 1000),
    event_id: identificadorDoEvento([
      contexto.regra?.id ?? "sem-regra",
      bloco.id,
      contactId,
      evento as string,
      compra?.id ?? contato.anuncio_clique,
    ]),
    action_source: "business_messaging",
    messaging_channel: "whatsapp",
    user_data: { whatsapp_business_account_id: conexao.waba_id, ctwa_clid: contato.anuncio_clique },
  }
  if (compra) dados.custom_data = { currency: "BRL", value: compra.valor }

  let resposta: Response
  try {
    resposta = await fetch(`${GRAPH}/${conexao.meta_dataset_id}/events`, {
      method: "POST",
      headers: { Authorization: `Bearer ${conexao.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ data: [dados], partner_agent: "crmatacadoexp" }),
      // Meta sem resposta não prende a automação: os blocos seguintes rodam
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    })
  } catch {
    return falhou(META_NAO_RESPONDEU)
  }
  if (!resposta.ok) {
    const corpo = (await resposta.json().catch(() => ({}))) as { error?: { code?: number } }
    // Só o status e o código: a resposta pode trazer dado do contato
    console.error("[automacoes] conversão recusada pelo Meta:", resposta.status, corpo.error?.code)
    return falhou(`${META_RECUSOU} (${motivoDaRecusa(resposta.status, corpo.error?.code)})`)
  }
  return anotou(compra ? CONVERSAO_ENVIADA : CONVERSAO_ENVIADA_SEM_VALOR)
}
