"use server"

// Ações do que aparece em todas as telas de quem está logado (o menu e os avisos).

import { sessaoAtual } from "@/lib/sessao"
import { alcanceDaSessao } from "@/lib/alcance"
import { contarConversasNaoLidas } from "@/lib/avisos/nao-lidas"

/** B65-01: o número que aparece na frente de "Chat" no menu. Sem sessão, zero. */
export async function contarNaoLidasDoChat(): Promise<number> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return 0
  const alcance = await alcanceDaSessao(supabase)
  return contarConversasNaoLidas(supabase, { workspaceId: perfil.workspace_id, alcance, userId: user.id })
}
