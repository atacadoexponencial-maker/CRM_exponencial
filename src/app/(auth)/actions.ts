"use server"

// Ações do que aparece em todas as telas de quem está logado (o menu e os avisos).

import { sessaoAtual } from "@/lib/sessao"
import { alcanceDaSessao } from "@/lib/alcance"
import { contarConversasNaoLidas } from "@/lib/avisos/nao-lidas"
import {
  contarNotificacoesNovasDe,
  listarNotificacoes,
  marcarComoLida,
  marcarTodasComoLidasDe,
  registrarSinoAberto,
} from "@/lib/notificacoes"
import type { Notificacao } from "@/lib/notificacoes/tipos"

/** B65-01: o número que aparece na frente de "Chat" no menu. Sem sessão, zero. */
export async function contarNaoLidasDoChat(): Promise<number> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return 0
  const alcance = await alcanceDaSessao(supabase)
  return contarConversasNaoLidas(supabase, { workspaceId: perfil.workspace_id, alcance, userId: user.id })
}

// ---------------------------------------------------------------- sino (B65-02)

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Quantas notificações chegaram desde a última vez que a pessoa abriu o sino. */
export async function contarNotificacoesNovas(): Promise<number> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return 0
  return contarNotificacoesNovasDe(supabase, user.id)
}

/** A pessoa abriu o sino: devolve a lista dela e zera o número do sino. */
export async function abrirSino(): Promise<{ notificacoes: Notificacao[] }> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return { notificacoes: [] }
  const notificacoes = await listarNotificacoes(supabase, user.id)
  await registrarSinoAberto(supabase, user.id)
  return { notificacoes }
}

/** Marca uma notificação como lida. Só vale para a notificação da própria pessoa. */
export async function marcarNotificacaoComoLida(id: string): Promise<{ erro?: string }> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return { erro: "Sessão expirada. Entre de novo." }
  if (typeof id !== "string" || !UUID.test(id)) return { erro: "Notificação não encontrada." }
  const marcou = await marcarComoLida(supabase, user.id, id)
  return marcou ? {} : { erro: "Notificação não encontrada." }
}

/** Marca todas as notificações da pessoa como lidas. */
export async function marcarTodasComoLidas(): Promise<{ erro?: string }> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return { erro: "Sessão expirada. Entre de novo." }
  const marcou = await marcarTodasComoLidasDe(supabase, user.id)
  return marcou ? {} : { erro: "Não foi possível marcar as notificações como lidas." }
}
