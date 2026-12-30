// B66-01: anúncio de origem do contato. A Meta manda `referral` na mensagem que nasce
// de um anúncio de clique para o WhatsApp; o `ctwa_clid` é o clique, e é ele que a
// conversão (B66-03) devolve ao Meta. Sem o clique não há o que guardar.
//
// Formato: https://developers.facebook.com/documentation/ads-commerce/conversions-api/business-messaging

import type { SupabaseClient } from "@supabase/supabase-js"

/** O `referral` de uma mensagem do webhook da Meta. */
export interface ReferralDaMeta {
  ctwa_clid?: string
  headline?: string
  body?: string
  source_type?: string
  source_id?: string
  source_url?: string
}

export interface AnuncioDeOrigem {
  clique: string
  titulo: string | null
}

const LIMITE_DO_TITULO = 200

/** O anúncio que trouxe a mensagem, ou null quando ela não veio de anúncio. */
export function anuncioDaMensagem(mensagem: { referral?: ReferralDaMeta | null }): AnuncioDeOrigem | null {
  const clique = typeof mensagem.referral?.ctwa_clid === "string" ? mensagem.referral.ctwa_clid.trim() : ""
  if (!clique) return null
  const titulo = typeof mensagem.referral?.headline === "string" ? mensagem.referral.headline.trim() : ""
  return { clique, titulo: titulo ? titulo.slice(0, LIMITE_DO_TITULO) : null }
}

/**
 * Grava o anúncio no contato; o mais novo substitui o antigo (CA-B66-14), e mensagem
 * de anúncio antigo que a Meta entrega atrasada não passa por cima do mais novo.
 * Falha aqui não derruba o recebimento da mensagem: fica só o registro do erro.
 */
export async function guardarAnuncioDeOrigem(
  supabase: SupabaseClient,
  alvo: { workspaceId: string; contactId: string; connectionId: string | null; recebidaEm: string },
  anuncio: AnuncioDeOrigem,
): Promise<void> {
  const { error } = await supabase
    .from("contacts")
    .update({
      anuncio_clique: anuncio.clique,
      anuncio_titulo: anuncio.titulo,
      anuncio_em: alvo.recebidaEm,
      anuncio_connection_id: alvo.connectionId,
    })
    .eq("id", alvo.contactId)
    .eq("workspace_id", alvo.workspaceId)
    .or(`anuncio_em.is.null,anuncio_em.lte.${alvo.recebidaEm}`)
  if (error) console.error("[whatsapp] anúncio de origem não gravado:", error.message)
}
