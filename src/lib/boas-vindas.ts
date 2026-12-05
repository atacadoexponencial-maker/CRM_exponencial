// Boas-vindas: a tela de apresentação que quem cria a empresa pelo convite vê uma vez.
//
// **Só backend.** O perfil guarda `boas_vindas_pendente`; o usuário não tem permissão
// de gravar essa coluna, então ligar e desligar passa pela chave de serviço, sempre
// filtrando pelo próprio usuário.

import type { SupabaseClient } from "@supabase/supabase-js"
import { createServiceClient } from "@/integrations/supabase/service"

export const ROTA_BOAS_VINDAS = "/boas-vindas"

/**
 * Player do vídeo "Visão Geral CRM", hospedado na conta da empresa na Panda Vídeos
 * (decisão de 05/12/2026). Para trocar o vídeo, troque este endereço pelo de
 * incorporação (embed) do vídeo novo.
 */
export const PLAYER_DE_BOAS_VINDAS =
  "https://player-vz-718ea161-967.tv.pandavideo.com.br/embed/?v=0765e589-98c9-4a6a-aaae-a3b5e6b97b81"

/**
 * A pessoa ainda não passou pela tela? Lido com a sessão dela (o RLS mostra o próprio
 * perfil). Qualquer falha conta como "não pendente": a tela de boas-vindas nunca pode
 * trancar alguém fora do CRM.
 */
export async function boasVindasPendente(supabase: SupabaseClient, userId: string): Promise<boolean> {
  try {
    const { data } = await supabase.from("profiles").select("boas_vindas_pendente").eq("id", userId).maybeSingle()
    return (data as { boas_vindas_pendente?: boolean } | null)?.boas_vindas_pendente === true
  } catch {
    return false
  }
}

/** Liga (cadastro por convite) ou desliga (botão da tela) a pendência de um usuário. */
export async function marcarBoasVindas(userId: string, pendente: boolean): Promise<boolean> {
  const { error } = await createServiceClient()
    .from("profiles")
    .update({ boas_vindas_pendente: pendente })
    .eq("id", userId)
  return !error
}
