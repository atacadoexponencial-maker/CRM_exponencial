// B66: a compra recente do contato. É a que a conversão ao Meta leva como valor
// (B66-03) e a que a janela do movimento para Ganho oferece como "É esta venda"
// (B66-04). "Recente" são 7 dias, pela data da venda (PER-B66-06).

import type { SupabaseClient } from "@supabase/supabase-js"

export const DIAS_DA_COMPRA_RECENTE = 7

export interface CompraRecente {
  id: string
  valor: number
  /** Dia da venda, `aaaa-mm-dd`. */
  data: string
  origem: string
}

/** O primeiro dia que ainda conta como recente, em Brasília (`aaaa-mm-dd`). */
export function inicioDaCompraRecente(agora: Date = new Date()): string {
  const limite = new Date(agora.getTime() - DIAS_DA_COMPRA_RECENTE * 86_400_000)
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(limite)
}

/**
 * A compra mais recente do contato nos últimos 7 dias, ou null. Sempre dentro da empresa.
 * Erro do banco é lançado: quem chama não pode confundir "não consegui ler" com "não tem compra".
 */
export async function compraRecenteDoContato(
  supabase: SupabaseClient,
  workspaceId: string,
  contactId: string,
): Promise<CompraRecente | null> {
  const { data, error } = await supabase
    .from("contact_purchases")
    .select("id, valor, data, origem")
    .eq("workspace_id", workspaceId)
    .eq("contact_id", contactId)
    .gte("data", inicioDaCompraRecente())
    .order("data", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(`Erro ao ler a compra recente: ${error.message}`)
  return data ? { id: data.id, valor: Number(data.valor), data: data.data, origem: data.origem } : null
}

/** B66-04: a compra indicada, se for deste contato e desta empresa; senão null. Erro do banco é lançado. */
export async function compraDoContato(
  supabase: SupabaseClient,
  workspaceId: string,
  contactId: string,
  compraId: string,
): Promise<CompraRecente | null> {
  const { data, error } = await supabase
    .from("contact_purchases")
    .select("id, valor, data, origem")
    .eq("id", compraId)
    .eq("workspace_id", workspaceId)
    .eq("contact_id", contactId)
    .maybeSingle()
  if (error) throw new Error(`Erro ao ler a compra: ${error.message}`)
  return data ? { id: data.id, valor: Number(data.valor), data: data.data, origem: data.origem } : null
}

/** B66-04: o que a janela do movimento para Ganho manda: a compra que já existe ou uma nova. */
export type VendaDoGanho = { compraId: string } | { compra: import("@/lib/compras").CompraEntrada }

export const COMPRA_OBRIGATORIA_NO_GANHO = "Registre a compra para mover o card para Ganho"
export const COMPRA_NAO_E_MAIS_RECENTE = "Essa compra não está mais entre as recentes do contato. Registre a compra de novo."
export const FALHA_AO_GANHAR = "Não foi possível mover o card para Ganho. Tente de novo."
export const CARD_MUDOU_OU_SEM_PERMISSAO = "Não foi possível mover: o card já mudou de etapa ou você não tem permissão. Recarregue a página."
