// Transmissão da mensagem nova para a caixa de entrada aberta no navegador.
//
// Extraído do webhook da Meta na B6-02, para os dois canais transmitirem no
// mesmo tópico e com o mesmo formato — é o que faz a caixa de entrada não
// distinguir de onde a mensagem veio. O corpo enviado é idêntico ao de antes.
//
// Nunca derruba quem chamou: mensagem gravada e não transmitida aparece no
// próximo carregamento da página; exceção aqui perderia a resposta ao webhook e
// faria o gateway reenviar um evento já gravado.

import { createServiceClient } from "@/integrations/supabase/service"
import { comLinksDosAnexos } from "@/lib/anexos-do-chat"

export type MensagemTransmitida = {
  id: string
  conversation_id: string
  workspace_id: string
  direction: string
  type: string
  content: string
  created_at: string
  status: string | null
  /** B25-02: saiu do número por outro aparelho, e não pelo CRM. */
  sent_from_phone?: boolean
  /** Tipo do arquivo, com o codec quando é vídeo. */
  media_mime_type?: string | null
  /** Nome original do arquivo e a prévia, quando houver. */
  media_filename?: string | null
  media_thumbnail_url?: string | null
  /** Texto que veio junto da mídia; sem ele, a tela aberta mostrava só o arquivo. */
  media_caption?: string | null
}

async function enviarAoRealtime(mensagens: Array<{ topic: string; event: string; payload: unknown }>): Promise<void> {
  await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": process.env.SUPABASE_SERVICE_ROLE_KEY!,
      "Authorization": `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      // B19-04: canais privados — só entra quem passa na policy de realtime.messages.
      messages: mensagens.map((m) => ({ ...m, private: true })),
    }),
  })
}

async function transmitir(workspaceId: string, event: string, payload: unknown): Promise<void> {
  await enviarAoRealtime([{ topic: `workspace:${workspaceId}`, event, payload }])
}

/**
 * B21-01: a mensagem leva o texto, então não vai mais para o tópico da empresa toda.
 * Vai para `workspace:<id>:gestao` (Admin/Gerente) e para `usuario:<responsável>`.
 * B45-03: conversa sem responsável vai para `workspace:<id>:sem-responsavel`, que
 * toda a empresa ouve, como na caixa de entrada (fila aberta).
 */
export async function transmitirMensagem(transmitida: MensagemTransmitida): Promise<void> {
  const svc = createServiceClient()
  // B49-01: a mídia vai com link assinado de 1 hora, não com o endereço gravado
  const [mensagem] = await comLinksDosAnexos(svc, transmitida.workspace_id, [transmitida])
  const { data: conversa } = await svc
    .from("conversations")
    .select("assigned_to")
    .eq("id", mensagem.conversation_id)
    .eq("workspace_id", mensagem.workspace_id)
    .maybeSingle()

  const topicos = [`workspace:${mensagem.workspace_id}:gestao`]
  if (conversa?.assigned_to) topicos.push(`usuario:${conversa.assigned_to}`)
  // B45-03: fila aberta: a conversa sem responsável chega a todos os atendentes
  else if (conversa) topicos.push(`workspace:${mensagem.workspace_id}:sem-responsavel`)

  await enviarAoRealtime(topicos.map((topic) => ({ topic, event: "nova_mensagem", payload: mensagem })))
}

/**
 * B13-02: o contato foi para a lixeira. A caixa de entrada aberta tira as
 * conversas dele — as políticas do banco já as escondem, mas a tela aberta não
 * relê sozinha.
 */
export async function transmitirContatoExcluido(workspaceId: string, contactId: string): Promise<void> {
  await transmitir(workspaceId, "contato_excluido", { contact_id: contactId })
}

/** B13-05: o contato saiu da lixeira; a caixa de entrada aberta volta a mostrá-lo. */
export async function transmitirContatoRestaurado(workspaceId: string, contactId: string): Promise<void> {
  await transmitir(workspaceId, "contato_restaurado", { contact_id: contactId })
}

/**
 * B65-02: chegou notificação no sino destas pessoas. Vai para o tópico pessoal de cada
 * uma (`usuario:<id>`), sem o conteúdo: o sino pergunta ao servidor o que chegou.
 * Nunca derruba quem chamou.
 */
export async function transmitirNotificacao(userIds: string[]): Promise<void> {
  if (userIds.length === 0) return
  try {
    await enviarAoRealtime(userIds.map((id) => ({ topic: `usuario:${id}`, event: "nova_notificacao", payload: {} })))
  } catch {
    // Sem o aviso ao vivo, o sino mostra na próxima vez que a página carregar
  }
}
