// B65-02: as notificações do sino, no servidor.
//
// **Só backend.** Quem grava é sempre o servidor, com a chave de serviço, já sabendo
// quem deve receber: a tabela `notifications` não deixa o usuário inserir. A leitura e
// o "marcar como lida" usam o cliente de quem está logado, e o banco só entrega e só
// deixa mexer nas notificações da própria pessoa.
//
// Os tipos gerados (`types.ts`) ainda não conhecem a tabela nem as colunas novas de
// `profiles`: eles saem do banco de teste, que recebe a migration depois. Até lá, as
// consultas daqui passam por um cliente sem os tipos gerados.

import type { SupabaseClient } from "@supabase/supabase-js"
import { transmitirNotificacao } from "@/lib/whatsapp/realtime"
import {
  DIAS_DE_NOTIFICACAO,
  LIMITE_DO_SINO,
  TIPOS_DE_NOTIFICACAO,
  type Notificacao,
  type TipoDeNotificacao,
} from "./tipos"

type Banco = { from: (tabela: string) => unknown }
const semTipos = (cliente: Banco) => cliente as unknown as SupabaseClient

export type NovaNotificacao = {
  workspaceId: string
  /** Quem recebe. Repetidos e vazios são ignorados. */
  destinatarios: string[]
  tipo: TipoDeNotificacao
  titulo: string
  detalhe: string
  /** Caminho do CRM para onde o clique leva. */
  link: string
  /** O que originou o aviso, ex.: `pedido:<id>`. A mesma chave não avisa a mesma pessoa duas vezes. */
  chave: string
}

const inicioDaJanela = (agora: Date = new Date()) =>
  new Date(agora.getTime() - DIAS_DE_NOTIFICACAO * 24 * 60 * 60 * 1000).toISOString()

/**
 * Grava a notificação para cada destinatário e avisa o sino de quem recebeu.
 * Devolve quem recebeu de verdade (quem já tinha a mesma chave fica de fora).
 * Nunca derruba quem chamou: o pedido, o evento do número e o relógio seguem mesmo se
 * o aviso falhar.
 */
export async function gravarNotificacoes(svc: Banco, nova: NovaNotificacao): Promise<string[]> {
  try {
    const destinatarios = [...new Set(nova.destinatarios.filter(Boolean))]
    if (destinatarios.length === 0) return []
    const banco = semTipos(svc)

    const { data, error } = await banco
      .from("notifications")
      .upsert(
        destinatarios.map((userId) => ({
          workspace_id: nova.workspaceId,
          user_id: userId,
          tipo: nova.tipo,
          titulo: nova.titulo.slice(0, 120),
          detalhe: nova.detalhe.slice(0, 300),
          link: nova.link,
          chave: nova.chave,
        })),
        { onConflict: "user_id,chave", ignoreDuplicates: true },
      )
      .select("user_id")
    if (error) return []

    const avisados = ((data ?? []) as Array<{ user_id: string }>).map((linha) => linha.user_id)

    // As antigas saem do sino e do banco
    await banco.from("notifications").delete().eq("workspace_id", nova.workspaceId).lt("created_at", inicioDaJanela())

    if (avisados.length > 0) await transmitirNotificacao(avisados)
    return avisados
  } catch {
    return []
  }
}

/** Usuários ativos da empresa; com `papeis`, só os desses cargos. */
export async function usuariosAtivosDaEmpresa(
  svc: Banco,
  workspaceId: string,
  papeis?: Array<"admin" | "gerente" | "atendente">,
): Promise<string[]> {
  let consulta = semTipos(svc).from("profiles").select("id").eq("workspace_id", workspaceId).eq("status", "active")
  if (papeis) consulta = consulta.in("role", papeis)
  const { data } = await consulta
  return ((data ?? []) as Array<{ id: string }>).map((p) => p.id)
}

type Linha = { id: string; tipo: string; titulo: string; detalhe: string; link: string; created_at: string; read_at: string | null }

/** As mais recentes da pessoa, da mais nova para a mais antiga. */
export async function listarNotificacoes(supabase: Banco, userId: string): Promise<Notificacao[]> {
  const { data } = await semTipos(supabase)
    .from("notifications")
    .select("id, tipo, titulo, detalhe, link, created_at, read_at")
    .eq("user_id", userId)
    .gte("created_at", inicioDaJanela())
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMITE_DO_SINO)

  return ((data ?? []) as Linha[])
    .filter((linha) => (TIPOS_DE_NOTIFICACAO as readonly string[]).includes(linha.tipo))
    .map((linha) => ({
      id: linha.id,
      tipo: linha.tipo as TipoDeNotificacao,
      titulo: linha.titulo,
      detalhe: linha.detalhe,
      link: linha.link,
      criadaEm: linha.created_at,
      lida: linha.read_at !== null,
    }))
}

/** Quantas chegaram desde a última vez que a pessoa abriu o sino. */
export async function contarNotificacoesNovasDe(supabase: Banco, userId: string): Promise<number> {
  const banco = semTipos(supabase)
  const { data: perfil } = await banco.from("profiles").select("notificacoes_vistas_em").eq("id", userId).maybeSingle()
  const vistasEm = (perfil as { notificacoes_vistas_em?: string | null } | null)?.notificacoes_vistas_em ?? null
  const janela = inicioDaJanela()

  const { count } = await banco
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gt("created_at", vistasEm && vistasEm > janela ? vistasEm : janela)
  return count ?? 0
}

/** A pessoa abriu o sino: o que chegou até agora deixa de contar como novo. */
export async function registrarSinoAberto(supabase: Banco, userId: string): Promise<void> {
  await semTipos(supabase).from("profiles").update({ notificacoes_vistas_em: new Date().toISOString() }).eq("id", userId)
}

/** Marca uma notificação da pessoa como lida. `false` se ela não existe ou não é dela. */
export async function marcarComoLida(supabase: Banco, userId: string, id: string): Promise<boolean> {
  const { data, error } = await semTipos(supabase)
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
  return !error && (data ?? []).length > 0
}

/** Marca todas as não lidas da pessoa como lidas. */
export async function marcarTodasComoLidasDe(supabase: Banco, userId: string): Promise<boolean> {
  const { error } = await semTipos(supabase)
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null)
  return !error
}

/** B65-06: a escolha "Som das notificações" da pessoa. Ligado enquanto ela não desligar. */
export async function somDasNotificacoesDe(supabase: Banco, userId: string): Promise<boolean> {
  const { data } = await semTipos(supabase).from("profiles").select("som_notificacoes").eq("id", userId).maybeSingle()
  return (data as { som_notificacoes?: boolean } | null)?.som_notificacoes !== false
}

/** B65-06: grava a escolha do som no perfil de quem está logado. */
export async function gravarSomDasNotificacoes(
  supabase: Banco,
  userId: string,
  ligado: boolean,
): Promise<boolean> {
  const { data, error } = await semTipos(supabase)
    .from("profiles")
    .update({ som_notificacoes: ligado })
    .eq("id", userId)
    .select("id")
  return !error && (data ?? []).length === 1
}
