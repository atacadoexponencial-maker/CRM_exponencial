// B65-01: quantas conversas a pessoa tem com mensagem de cliente ainda não lida.
// Conta conversas, não mensagens. O banco já esconde o que ela não vê; o filtro repete
// a regra do alcance (B63), como a caixa de entrada faz em `listarConversas`.

import type { createClient } from "@/integrations/supabase/server"
import type { Alcance } from "@/lib/alcance"

type Cliente = Awaited<ReturnType<typeof createClient>>

export async function contarConversasNaoLidas(
  supabase: Cliente,
  { workspaceId, alcance, userId }: { workspaceId: string; alcance: Alcance; userId: string },
): Promise<number> {
  let consulta = supabase
    .from("conversations")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .gt("unread_count", 0)

  if (alcance === "atribuidos") {
    consulta = consulta.eq("assigned_to", userId)
  } else if (alcance === "atribuidos_e_sem_dono") {
    consulta = consulta.or(`assigned_to.eq.${userId},assigned_to.is.null`)
  }

  const { count } = await consulta
  return count ?? 0
}
