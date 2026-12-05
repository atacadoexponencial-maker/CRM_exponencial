"use server"

import { redirect } from "next/navigation"
import { sessaoAtual } from "@/lib/sessao"
import { boasVindasPendente, marcarBoasVindas } from "@/lib/boas-vindas"

/**
 * Botão "Começar a usar". Quem estava com as boas-vindas pendentes acabou de criar a
 * empresa: a pendência é desligada e o próximo passo é conectar o WhatsApp, como era
 * antes desta tela. Quem só reabriu a tela volta ao Dashboard.
 */
export async function concluirBoasVindas(): Promise<void> {
  const { supabase, user } = await sessaoAtual()
  if (!user) redirect("/login")

  const pendente = await boasVindasPendente(supabase, user.id)
  if (!pendente) redirect("/dashboard")

  // Se a gravação falhar, a pessoa fica na tela e pode tentar de novo.
  if (!(await marcarBoasVindas(user.id, false))) redirect("/boas-vindas")
  redirect("/configuracoes/whatsapp")
}
