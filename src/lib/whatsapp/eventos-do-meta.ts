// B66-02: eventos do Meta (API de Conversões para mensagens). Único arquivo que conhece
// o endpoint do conjunto de dados; o envio do evento em si fica na B66-03.
//
// Documentação: https://developers.facebook.com/documentation/ads-commerce/conversions-api/business-messaging
// O conjunto de dados é da conta do WhatsApp Business (WABA): `POST /<waba>/dataset`
// cria, ou devolve o que já existe. Exige a permissão `whatsapp_business_manage_events`.

import type { SupabaseClient } from "@supabase/supabase-js"
import { GRAPH } from "./versao-da-graph"

export const SEM_PERMISSAO_DE_EVENTOS = "A conexão deste número não tem permissão para eventos. Reconecte o número"
export const FALHA_AO_LIGAR_EVENTOS = "Não foi possível ligar os eventos do Meta. Tente novamente."

// Códigos da Graph para token sem a permissão ou vencido. O 100 (parâmetro inválido)
// fica de fora: pedido malformado não é falta de permissão.
const CODIGOS_DE_PERMISSAO = [3, 10, 190, 200, 294]

type RespostaDaGraph = { id?: string; error?: { code?: number; message?: string } }

/** Pede à Meta o conjunto de dados da conta do WhatsApp Business. Devolve o id ou o erro, em português. */
export async function pedirConjuntoDeDados(
  credenciais: { wabaId: string; accessToken: string },
  buscar: typeof fetch = fetch,
): Promise<{ datasetId: string } | { erro: string }> {
  let resposta: Response
  try {
    resposta = await buscar(`${GRAPH}/${credenciais.wabaId}/dataset`, {
      method: "POST",
      headers: { Authorization: `Bearer ${credenciais.accessToken}` },
    })
  } catch {
    return { erro: FALHA_AO_LIGAR_EVENTOS }
  }
  const corpo = (await resposta.json().catch(() => ({}))) as RespostaDaGraph
  if (resposta.ok && typeof corpo.id === "string" && corpo.id) return { datasetId: corpo.id }

  const codigo = corpo.error?.code
  console.error("[whatsapp] eventos do Meta não ligados:", resposta.status, codigo)
  const semPermissao = resposta.status === 401 || resposta.status === 403 || (codigo != null && CODIGOS_DE_PERMISSAO.includes(codigo))
  return { erro: semPermissao ? SEM_PERMISSAO_DE_EVENTOS : FALHA_AO_LIGAR_EVENTOS }
}

/** A empresa tem algum número da API Oficial em uso com os eventos do Meta ligados? */
export async function empresaTemEventosDoMeta(supabase: SupabaseClient, workspaceId: string): Promise<boolean> {
  const { data } = await supabase
    .from("whatsapp_connections")
    .select("id")
    .eq("workspace_id", workspaceId)
    .or("canal.eq.meta,canal.is.null")
    .neq("status", "removed")
    .not("meta_dataset_id", "is", null)
    .limit(1)
  return (data?.length ?? 0) > 0
}
