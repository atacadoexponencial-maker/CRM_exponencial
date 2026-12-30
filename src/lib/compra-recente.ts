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
