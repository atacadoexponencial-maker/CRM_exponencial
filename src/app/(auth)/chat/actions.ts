"use server"

import { createClient } from "@/integrations/supabase/server"
import { lerNomesDosFunis } from "@/lib/funis"
import { createServiceClient } from "@/integrations/supabase/service"
import { formatarDataCurta, formatarHoraDoDia } from "@/lib/datas"
import { fusoDaEmpresa } from "@/lib/fuso-da-empresa"
import { resumoDeCompras, type ResumoDeCompras } from "@/lib/resumo-de-compras"
import { perfilDoMapa, perfisRfvDosContatos } from "@/lib/perfil-rfv-do-contato"
import type { PerfilRfv } from "@/lib/relatorios/rfv"
import { motivoSemProvider, resolverProviderDaConversa, statusInicialDoEnvio } from "@/lib/whatsapp"
import type { Mensagem, TipoMensagem, DirecaoMensagem, StatusMensagem } from "./tipos-mensagem"
import type { Conversa } from "./tipos-conversa"
import { listarConversas, TAMANHO_PAGINA_CONVERSAS } from "./conversas"
import { atualizarDadosContato } from "@/app/(auth)/contatos/actions"

/** Mesmo teto do painel: limite da requisição no Vercel, não do WhatsApp. */
const LIMITE_ANEXO_BYTES = 4 * 1024 * 1024
import { sessaoAtual } from "@/lib/sessao"
import { alcanceDaSessao } from "@/lib/alcance"
import { AVISO_ARQUIVO_SEM_LINK, comLinksDosAnexos, linkParaEnvio } from "@/lib/anexos-do-chat"
import { passarContatosPara } from "@/lib/carteira"
import { ETAPAS_ENTRADA, ETAPAS_RECOMPRA } from "@/app/(auth)/pipeline/etapas-e-tipos"
import { dispararEtiquetaAplicada, dispararMensagemEnviadaPeloTime } from "@/lib/automacoes/gatilhos-do-crm"

/**
 * B11-05: a mensagem saiu e foi gravada. As regras de "mensagem enviada pelo
 * time" rodam depois da resposta, e nunca atrasam nem desfazem o envio. O chat
 * não manda legenda com a mídia: só a mensagem de texto tem texto.
 */
async function dispararRegrasDoTime(
  conversa: { workspace_id: string; contact_id: string },
  conversaId: string,
  gravada: { id: string } | null,
  tipoMensagem: string,
  texto = ""
): Promise<void> {
  if (!gravada) return
  await dispararMensagemEnviadaPeloTime({
    workspaceId: conversa.workspace_id,
    contactId: conversa.contact_id,
    conversationId: conversaId,
    messageId: gravada.id,
    tipoMensagem,
    texto,
  })
}

async function enviarMensagemSemMotivo(conversaId: string, texto: string): Promise<MensagemGravada | null> {
  const supabase = await createClient()

  const { data: conversa, error: errConversa } = await supabase
    .from("conversations")
    .select("workspace_id, contact_id, contact:contacts(phone_number)")
    .eq("id", conversaId)
    .single()

  if (errConversa || !conversa) throw new AvisoDoEnvio("Conversa não encontrada")

  type ConversaRow = { workspace_id: string; contact_id: string; contact: { phone_number: string } | null }
  const { workspace_id, contact_id, contact } = conversa as unknown as ConversaRow
  if (!contact) throw new AvisoDoEnvio("Contato não encontrado")

  const provider = await resolverProviderDaConversa(createServiceClient(), conversaId, workspace_id)

  // B23-06: número desconectado explica por quê, em vez de "não encontrada"
  if (!provider) throw new AvisoDoEnvio(await motivoSemProvider(createServiceClient(), conversaId, workspace_id))

  const resultado = await provider.enviarTexto(contact.phone_number, texto)

  if (!resultado.ok) throw new AvisoDoEnvio(resultado.motivo)

  const wamid = resultado.mensagemId

  const agora = new Date().toISOString()

  const { data: gravada, error: errMsg } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversaId,
      workspace_id,
      direction: "enviada",
      type: "texto",
      content: texto,
      status: statusInicialDoEnvio(provider.canal),
      wamid,
      created_at: agora,
    })
    .select("id")
    .single()

  if (errMsg) throw new Error(errMsg.message)

  await supabase
    .from("conversations")
    .update({ last_message_text: texto, last_message_at: agora })
    .eq("id", conversaId)

  await dispararRegrasDoTime({ workspace_id, contact_id }, conversaId, gravada, "texto", texto)
  return gravada ? { id: gravada.id, status: statusInicialDoEnvio(provider.canal) } : null
}

/**
 * B44-10: falha que a pessoa precisa ler (tipo, tamanho, conexão, recusa do canal).
 * Erro de banco ou de armazenamento não é aviso: aparece como "tente de novo".
 */
class AvisoDoEnvio extends Error {}

/** B44-10: tipos aceitos no chat, com a extensão que o CRM grava (nunca a do nome). */
const EXTENSAO_DA_IMAGEM: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }
const EXTENSAO_DO_VIDEO: Record<string, string> = { "video/mp4": "mp4", "video/3gpp": "3gp" }
const EXTENSAO_DO_AUDIO: Record<string, string> = {
  "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac", "audio/amr": "amr", "audio/webm": "webm",
}
const AVISO_TIPO_NAO_ACEITO = "Tipo de arquivo não aceito."
/** O tipo sem parâmetros: "audio/ogg; codecs=opus" → "audio/ogg". */
const tipoBase = (tipo: string) => tipo.split(";")[0].trim().toLowerCase()

async function enviarImagemSemMotivo(conversaId: string, formData: FormData): Promise<MensagemGravada | null> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new AvisoDoEnvio("Não autorizado")

  const arquivo = formData.get("arquivo") as File
  if (!arquivo || !EXTENSAO_DA_IMAGEM[tipoBase(arquivo.type)]) throw new AvisoDoEnvio(AVISO_TIPO_NAO_ACEITO)
  if (arquivo.size > LIMITE_ANEXO_BYTES) throw new AvisoDoEnvio("Arquivo muito grande (máximo 4 MB por envio)")

  const { data: conversa, error: errConversa } = await supabase
    .from("conversations")
    .select("workspace_id, contact_id, contact:contacts(phone_number)")
    .eq("id", conversaId)
    .single()

  if (errConversa || !conversa) throw new AvisoDoEnvio("Conversa não encontrada")

  type ConversaRow = { workspace_id: string; contact_id: string; contact: { phone_number: string } | null }
  const { workspace_id, contact_id, contact } = conversa as unknown as ConversaRow
  if (!contact) throw new AvisoDoEnvio("Contato não encontrado")

  const provider = await resolverProviderDaConversa(createServiceClient(), conversaId, workspace_id)

  // B23-06: número desconectado explica por quê, em vez de "não encontrada"
  if (!provider) throw new AvisoDoEnvio(await motivoSemProvider(createServiceClient(), conversaId, workspace_id))

  const serviceClient = createServiceClient()
  const ext = EXTENSAO_DA_IMAGEM[tipoBase(arquivo.type)]
  const path = `${workspace_id}/${conversaId}/${Date.now()}.${ext}`

  const { error: errUpload } = await serviceClient.storage
    .from("chat-attachments")
    .upload(path, arquivo, { contentType: arquivo.type })

  if (errUpload) throw new Error(`Erro no upload: ${errUpload.message}`)

  const { data: { publicUrl } } = serviceClient.storage
    .from("chat-attachments")
    .getPublicUrl(path)

  // B49-02: a Meta e o gateway baixam de um link assinado; o endereço gravado só acha o arquivo
  const link = await linkParaEnvio(serviceClient, workspace_id, publicUrl, provider.canal)
  if (!link) throw new AvisoDoEnvio(AVISO_ARQUIVO_SEM_LINK)

  const resultado = await provider.enviarMidia(contact.phone_number, {
    url: link,
    tipo: "imagem",
  })

  if (!resultado.ok) throw new AvisoDoEnvio(resultado.motivo)

  const agora = new Date().toISOString()

  const { data: gravada, error: errMsg } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversaId,
      workspace_id,
      direction: "enviada",
      type: "imagem",
      content: publicUrl,
      status: statusInicialDoEnvio(provider.canal),
      // Sem o wamid, o status que o gateway manda depois não encontra a mensagem.
      wamid: resultado.mensagemId,
      created_at: agora,
    })
    .select("id")
    .single()

  if (errMsg) throw new Error(errMsg.message)

  await supabase
    .from("conversations")
    .update({ last_message_text: "📷 Imagem", last_message_at: agora })
    .eq("id", conversaId)

  await dispararRegrasDoTime({ workspace_id, contact_id }, conversaId, gravada, "imagem")
  return gravada ? { id: gravada.id, status: statusInicialDoEnvio(provider.canal) } : null
}

const TIPOS_DOCUMENTO_VALIDOS = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.presentation",
]

async function enviarDocumentoSemMotivo(conversaId: string, formData: FormData): Promise<MensagemGravada | null> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new AvisoDoEnvio("Não autorizado")

  const arquivo = formData.get("arquivo") as File
  if (!arquivo || !TIPOS_DOCUMENTO_VALIDOS.includes(arquivo.type)) throw new AvisoDoEnvio("Tipo de arquivo inválido")
  if (arquivo.size > LIMITE_ANEXO_BYTES) throw new AvisoDoEnvio("Arquivo muito grande (máximo 4 MB por envio)")

  const { data: conversa, error: errConversa } = await supabase
    .from("conversations")
    .select("workspace_id, contact_id, contact:contacts(phone_number)")
    .eq("id", conversaId)
    .single()

  if (errConversa || !conversa) throw new AvisoDoEnvio("Conversa não encontrada")

  type ConversaRow = { workspace_id: string; contact_id: string; contact: { phone_number: string } | null }
  const { workspace_id, contact_id, contact } = conversa as unknown as ConversaRow
  if (!contact) throw new AvisoDoEnvio("Contato não encontrado")

  const provider = await resolverProviderDaConversa(createServiceClient(), conversaId, workspace_id)

  // B23-06: número desconectado explica por quê, em vez de "não encontrada"
  if (!provider) throw new AvisoDoEnvio(await motivoSemProvider(createServiceClient(), conversaId, workspace_id))

  const serviceClient = createServiceClient()
  const nomeArquivoSanitizado = arquivo.name.replace(/[^a-zA-Z0-9._-]/g, "_")
  const path = `${workspace_id}/${conversaId}/${Date.now()}-${nomeArquivoSanitizado}`

  const { error: errUpload } = await serviceClient.storage
    .from("chat-attachments")
    .upload(path, arquivo, { contentType: arquivo.type })

  if (errUpload) throw new Error(`Erro no upload: ${errUpload.message}`)

  const { data: { publicUrl } } = serviceClient.storage
    .from("chat-attachments")
    .getPublicUrl(path)

  // B49-02: a Meta e o gateway baixam de um link assinado; o endereço gravado só acha o arquivo
  const link = await linkParaEnvio(serviceClient, workspace_id, publicUrl, provider.canal)
  if (!link) throw new AvisoDoEnvio(AVISO_ARQUIVO_SEM_LINK)

  const resultado = await provider.enviarMidia(contact.phone_number, {
    url: link,
    tipo: "documento",
    nomeArquivo: arquivo.name,
  })

  if (!resultado.ok) throw new AvisoDoEnvio(resultado.motivo)

  const agora = new Date().toISOString()

  const { data: gravada, error: errMsg } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversaId,
      workspace_id,
      direction: "enviada",
      type: "documento",
      content: publicUrl,
      // Nome original, para o balão (o caminho no Storage é gerado por nós).
      media_filename: arquivo.name,
      media_mime_type: arquivo.type || null,
      status: statusInicialDoEnvio(provider.canal),
      // Sem o wamid, o status que o gateway manda depois não encontra a mensagem.
      wamid: resultado.mensagemId,
      created_at: agora,
    })
    .select("id")
    .single()

  if (errMsg) throw new Error(errMsg.message)

  await supabase
    .from("conversations")
    .update({ last_message_text: "📄 Documento", last_message_at: agora })
    .eq("id", conversaId)

  await dispararRegrasDoTime({ workspace_id, contact_id }, conversaId, gravada, "documento")
  return gravada ? { id: gravada.id, status: statusInicialDoEnvio(provider.canal) } : null
}

async function enviarVideoSemMotivo(conversaId: string, formData: FormData): Promise<MensagemGravada | null> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new AvisoDoEnvio("Não autorizado")

  const arquivo = formData.get("arquivo") as File
  if (!arquivo || !EXTENSAO_DO_VIDEO[tipoBase(arquivo.type)]) throw new AvisoDoEnvio(AVISO_TIPO_NAO_ACEITO)
  if (arquivo.size > LIMITE_ANEXO_BYTES) throw new AvisoDoEnvio("Arquivo muito grande (máximo 4 MB por envio)")

  const { data: conversa, error: errConversa } = await supabase
    .from("conversations")
    .select("workspace_id, contact_id, contact:contacts(phone_number)")
    .eq("id", conversaId)
    .single()

  if (errConversa || !conversa) throw new AvisoDoEnvio("Conversa não encontrada")

  type ConversaRow = { workspace_id: string; contact_id: string; contact: { phone_number: string } | null }
  const { workspace_id, contact_id, contact } = conversa as unknown as ConversaRow
  if (!contact) throw new AvisoDoEnvio("Contato não encontrado")

  const provider = await resolverProviderDaConversa(createServiceClient(), conversaId, workspace_id)

  // B23-06: número desconectado explica por quê, em vez de "não encontrada"
  if (!provider) throw new AvisoDoEnvio(await motivoSemProvider(createServiceClient(), conversaId, workspace_id))

  const serviceClient = createServiceClient()
  const ext = EXTENSAO_DO_VIDEO[tipoBase(arquivo.type)]
  const path = `${workspace_id}/${conversaId}/${Date.now()}.${ext}`

  const { error: errUpload } = await serviceClient.storage
    .from("chat-attachments")
    .upload(path, arquivo, { contentType: arquivo.type })

  if (errUpload) throw new Error(`Erro no upload: ${errUpload.message}`)

  const { data: { publicUrl } } = serviceClient.storage
    .from("chat-attachments")
    .getPublicUrl(path)

  // B49-02: a Meta e o gateway baixam de um link assinado; o endereço gravado só acha o arquivo
  const link = await linkParaEnvio(serviceClient, workspace_id, publicUrl, provider.canal)
  if (!link) throw new AvisoDoEnvio(AVISO_ARQUIVO_SEM_LINK)

  const resultado = await provider.enviarMidia(contact.phone_number, {
    url: link,
    tipo: "video",
  })

  if (!resultado.ok) throw new AvisoDoEnvio(resultado.motivo)

  const agora = new Date().toISOString()

  const { data: gravada, error: errMsg } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversaId,
      workspace_id,
      direction: "enviada",
      type: "video",
      content: publicUrl,
      status: statusInicialDoEnvio(provider.canal),
      // Sem o wamid, o status que o gateway manda depois não encontra a mensagem.
      wamid: resultado.mensagemId,
      created_at: agora,
    })
    .select("id")
    .single()

  if (errMsg) throw new Error(errMsg.message)

  await supabase
    .from("conversations")
    .update({ last_message_text: "🎥 Vídeo", last_message_at: agora })
    .eq("id", conversaId)

  await dispararRegrasDoTime({ workspace_id, contact_id }, conversaId, gravada, "video")
  return gravada ? { id: gravada.id, status: statusInicialDoEnvio(provider.canal) } : null
}

async function enviarAudioSemMotivo(conversaId: string, formData: FormData): Promise<MensagemGravada | null> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new AvisoDoEnvio("Não autorizado")

  const arquivo = formData.get("arquivo") as File
  if (!arquivo || !EXTENSAO_DO_AUDIO[tipoBase(arquivo.type)]) throw new AvisoDoEnvio(AVISO_TIPO_NAO_ACEITO)
  if (arquivo.size > LIMITE_ANEXO_BYTES) throw new AvisoDoEnvio("Arquivo muito grande (máximo 4 MB por envio)")

  const { data: conversa, error: errConversa } = await supabase
    .from("conversations")
    .select("workspace_id, contact_id, contact:contacts(phone_number)")
    .eq("id", conversaId)
    .single()

  if (errConversa || !conversa) throw new AvisoDoEnvio("Conversa não encontrada")

  type ConversaRow = { workspace_id: string; contact_id: string; contact: { phone_number: string } | null }
  const { workspace_id, contact_id, contact } = conversa as unknown as ConversaRow
  if (!contact) throw new AvisoDoEnvio("Contato não encontrado")

  const provider = await resolverProviderDaConversa(createServiceClient(), conversaId, workspace_id)

  // B23-06: número desconectado explica por quê, em vez de "não encontrada"
  if (!provider) throw new AvisoDoEnvio(await motivoSemProvider(createServiceClient(), conversaId, workspace_id))

  const serviceClient = createServiceClient()
  const ext = EXTENSAO_DO_AUDIO[tipoBase(arquivo.type)]
  const path = `${workspace_id}/${conversaId}/${Date.now()}.${ext}`

  const { error: errUpload } = await serviceClient.storage
    .from("chat-attachments")
    .upload(path, arquivo, { contentType: arquivo.type })

  if (errUpload) throw new Error(`Erro no upload: ${errUpload.message}`)

  const { data: { publicUrl } } = serviceClient.storage
    .from("chat-attachments")
    .getPublicUrl(path)

  // B49-02: a Meta e o gateway baixam de um link assinado; o endereço gravado só acha o arquivo
  const link = await linkParaEnvio(serviceClient, workspace_id, publicUrl, provider.canal)
  if (!link) throw new AvisoDoEnvio(AVISO_ARQUIVO_SEM_LINK)

  const resultado = await provider.enviarMidia(contact.phone_number, {
    url: link,
    tipo: "audio",
  })

  if (!resultado.ok) throw new AvisoDoEnvio(resultado.motivo)

  const agora = new Date().toISOString()

  const { data: gravada, error: errMsg } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversaId,
      workspace_id,
      direction: "enviada",
      type: "audio",
      content: publicUrl,
      status: statusInicialDoEnvio(provider.canal),
      // Sem o wamid, o status que o gateway manda depois não encontra a mensagem.
      wamid: resultado.mensagemId,
      created_at: agora,
    })
    .select("id")
    .single()

  if (errMsg) throw new Error(errMsg.message)

  await supabase
    .from("conversations")
    .update({ last_message_text: "🎤 Áudio", last_message_at: agora })
    .eq("id", conversaId)

  await dispararRegrasDoTime({ workspace_id, contact_id }, conversaId, gravada, "audio")
  return gravada ? { id: gravada.id, status: statusInicialDoEnvio(provider.canal) } : null
}

/**
 * Resultado dos envios: o motivo volta como valor, nunca como exceção. No
 * sucesso, o id da mensagem gravada, para a tela trocar o provisório por ele e
 * receber os avisos de entregue e lida sem recarregar (B26-01).
 */
export type ResultadoDoEnvio = { erro?: string; mensagemId?: string; status?: StatusMensagem }

/** A mensagem que o envio gravou, e com que status (B26-02: na fila, no canal direto). */
type MensagemGravada = { id: string; status: StatusMensagem }

/**
 * B45-03: fila aberta. Quem responde uma conversa sem responsável vira o dono dela, do
 * contato, dos cards e das outras conversas. A tomada é uma gravação só, "se ainda
 * estiver sem responsável": de dois que respondem juntos, um fica com ela e o outro não
 * envia. B63-03 (PER-B63-01): vale para todos os cargos, Admin e Gerente também.
 */
async function assumirSeSemResponsavel(conversaId: string): Promise<void> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return
  const { data: conversa } = await supabase.from("conversations").select("assigned_to").eq("id", conversaId).maybeSingle()
  if (!conversa || conversa.assigned_to) return

  // O banco não deixa o atendente trocar o responsável (B21-01): grava o servidor
  const svc = createServiceClient()
  const { data: tomada, error } = await svc
    .from("conversations")
    .update({ assigned_to: user.id })
    .eq("id", conversaId)
    .eq("workspace_id", perfil.workspace_id)
    .is("assigned_to", null)
    .select("contact_id")
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!tomada) throw new AvisoDoEnvio("outro atendente já está atendendo esta conversa.")
  if (tomada.contact_id) {
    const { error: erroDono } = await passarContatosPara(svc, {
      workspaceId: perfil.workspace_id, contactIds: [tomada.contact_id], para: user.id, motivo: "pelo_chat", por: user.id,
    })
    if (erroDono) throw new Error(erroDono.message)
  }
}

/**
 * Envolve os envios do chat. Em produção o Next.js troca a mensagem de toda
 * exceção de Server Action por um texto genérico, e o atendente via só o
 * triângulo vermelho — sem saber que o número estava desconectado.
 */
async function comMotivo(
  conversaId: string,
  enviar: () => Promise<MensagemGravada | null>,
  aoFalhar?: (motivo: string) => Promise<void>
): Promise<ResultadoDoEnvio> {
  try {
    await assumirSeSemResponsavel(conversaId)
    const gravada = await enviar()
    return gravada ? { mensagemId: gravada.id, status: gravada.status } : {}
  } catch (erro) {
    const aviso = await avisoDaConexao(conversaId).catch(() => null)
    // B44-10: só aviso para a pessoa vira texto; erro interno (banco, armazenamento) não.
    const motivo = `Não enviada: ${
      aviso ?? (erro instanceof AvisoDoEnvio && erro.message ? erro.message : "tente de novo em instantes.")
    }`
    // Registrar a falha nunca troca o motivo que o atendente vai ler.
    if (aoFalhar) await aoFalhar(motivo).catch(() => {})
    return { erro: motivo }
  }
}

/**
 * A tentativa que falhou fica na conversa, com o motivo. Antes ela existia só
 * na tela de quem tentou: saindo e voltando, ou para outro atendente, era como
 * se ninguém tivesse escrito.
 */
async function registrarFalhaDeTexto(conversaId: string, texto: string, motivo: string): Promise<void> {
  const supabase = await createClient()
  const { data: conversa } = await supabase
    .from("conversations")
    .select("workspace_id")
    .eq("id", conversaId)
    .single()
  if (!conversa) return

  await supabase.from("messages").insert({
    conversation_id: conversaId,
    workspace_id: conversa.workspace_id,
    direction: "enviada",
    type: "texto",
    content: texto,
    status: "falhou",
    status_error: motivo,
  })
}

/** Quando o problema é o número da conversa, diz o que fazer. */
async function avisoDaConexao(conversaId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("conversations")
    .select("conexao:whatsapp_connections(status)")
    .eq("id", conversaId)
    .maybeSingle()

  const status = (data as { conexao?: { status: string } | null } | null)?.conexao?.status
  if (status === "removed") {
    return "o número desta conversa foi removido. Conecte-o de novo em Configurações → WhatsApp."
  }
  if (status === "banned") return "o número desta conversa foi banido pelo WhatsApp."
  if (status && status !== "connected") {
    return "o número desta conversa está desconectado. Reconecte em Configurações → WhatsApp."
  }
  return null
}

export async function enviarMensagem(conversaId: string, texto: string): Promise<ResultadoDoEnvio> {
  return comMotivo(
    conversaId,
    () => enviarMensagemSemMotivo(conversaId, texto),
    (motivo) => registrarFalhaDeTexto(conversaId, texto, motivo)
  )
}

export async function enviarImagem(conversaId: string, formData: FormData): Promise<ResultadoDoEnvio> {
  return comMotivo(conversaId, () => enviarImagemSemMotivo(conversaId, formData))
}

export async function enviarDocumento(conversaId: string, formData: FormData): Promise<ResultadoDoEnvio> {
  return comMotivo(conversaId, () => enviarDocumentoSemMotivo(conversaId, formData))
}

export async function enviarVideo(conversaId: string, formData: FormData): Promise<ResultadoDoEnvio> {
  return comMotivo(conversaId, () => enviarVideoSemMotivo(conversaId, formData))
}

export async function enviarAudio(conversaId: string, formData: FormData): Promise<ResultadoDoEnvio> {
  return comMotivo(conversaId, () => enviarAudioSemMotivo(conversaId, formData))
}

export async function buscarAtendentes(workspaceId: string): Promise<Array<{ id: string; nome: string }>> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("workspace_id", workspaceId)
    .order("name", { ascending: true })

  if (error) throw new Error(error.message)

  return (data ?? []).map((p) => ({ id: p.id, nome: p.name ?? "" }))
}

export async function atribuirConversa(conversaId: string, atendenteId: string): Promise<{ nomeAtribuido: string }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Não autorizado")

  const { data: perfil } = await supabase
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (!perfil || perfil.role === "atendente") throw new Error("Sem permissão para atribuir conversas")

  // B21-01: o responsável é sempre alguém da mesma empresa.
  const { data: atendente } = await supabase
    .from("profiles")
    .select("name")
    .eq("id", atendenteId)
    .eq("workspace_id", perfil.workspace_id)
    .single()

  if (!atendente) throw new Error("Atendente não encontrado")

  const { data: conversa, error } = await supabase
    .from("conversations")
    .update({ assigned_to: atendenteId, status: "em_atendimento" })
    .eq("id", conversaId)
    .select("contact_id")
    .maybeSingle()

  if (error) throw new Error(error.message)

  // B45-02: um dono só: o contato, os cards e as outras conversas vão junto
  if (conversa?.contact_id) {
    const { error: erroDono } = await passarContatosPara(supabase, {
      workspaceId: perfil.workspace_id, contactIds: [conversa.contact_id], para: atendenteId, motivo: "pelo_chat", por: user.id,
    })
    if (erroDono) throw new Error(erroDono.message)
  }

  return { nomeAtribuido: atendente.name ?? "" }
}

export async function transferirConversa(conversaId: string, atendenteId: string): Promise<{ nomeAtribuido: string }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Não autorizado")

  const { data: perfil } = await supabase
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (!perfil) throw new Error("Não autorizado")

  if (perfil.role === "atendente") {
    // B21-01: atendente só passa adiante conversa que é dele.
    const { data: conversa } = await supabase
      .from("conversations")
      .select("id")
      .eq("id", conversaId)
      .eq("assigned_to", user.id)
      .maybeSingle()

    if (!conversa) throw new Error("Sem permissão para transferir conversa")

    const { data: timesUsuario } = await supabase
      .from("user_teams")
      .select("team_id")
      .eq("user_id", user.id)

    const teamIds = (timesUsuario ?? []).map((r) => r.team_id)

    if (teamIds.length === 0) throw new Error("Sem permissão para transferir conversa")

    const { data: membroTime } = await supabase
      .from("user_teams")
      .select("user_id")
      .in("team_id", teamIds)
      .eq("user_id", atendenteId)
      .limit(1)
      .maybeSingle()

    if (!membroTime) throw new Error("Sem permissão para transferir para este atendente")
  }

  const { data: atendente } = await supabase
    .from("profiles")
    .select("name")
    .eq("id", atendenteId)
    .eq("workspace_id", perfil.workspace_id)
    .single()

  if (!atendente) throw new Error("Atendente não encontrado")

  // B21-01: o banco não deixa o atendente trocar o responsável; conferido acima que a
  // conversa é dele e o colega é do time, a troca é gravada pelo servidor.
  const gravador = perfil.role === "atendente" ? createServiceClient() : supabase
  const { data: conversa, error } = perfil.role === "atendente"
    ? await gravador
        .from("conversations")
        .update({ assigned_to: atendenteId })
        .eq("id", conversaId)
        .eq("workspace_id", perfil.workspace_id)
        .eq("assigned_to", user.id)
        .select("contact_id")
        .maybeSingle()
    : await supabase
        .from("conversations")
        .update({ assigned_to: atendenteId })
        .eq("id", conversaId)
        .select("contact_id")
        .maybeSingle()

  if (error) throw new Error(error.message)

  // B45-02: um dono só: o contato, os cards e as outras conversas vão junto. Pelo
  // atendente, também com a chave de serviço (o banco não o deixa trocar o responsável).
  if (conversa?.contact_id) {
    const { error: erroDono } = await passarContatosPara(gravador, {
      workspaceId: perfil.workspace_id, contactIds: [conversa.contact_id], para: atendenteId, motivo: "pelo_chat", por: user.id,
    })
    if (erroDono) throw new Error(erroDono.message)
  }

  return { nomeAtribuido: atendente.name ?? "" }
}

export async function resolverConversa(conversaId: string): Promise<void> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Não autorizado")

  const { error } = await supabase
    .from("conversations")
    .update({ status: "resolvida" })
    .eq("id", conversaId)

  if (error) throw new Error(error.message)
}

export async function reabrirConversa(conversaId: string): Promise<{ novoStatus: "em_atendimento" | "em_espera" }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Não autorizado")

  const { data: conversa } = await supabase
    .from("conversations")
    .select("assigned_to")
    .eq("id", conversaId)
    .single()

  if (!conversa) throw new Error("Conversa não encontrada")

  const novoStatus: "em_atendimento" | "em_espera" = conversa.assigned_to ? "em_atendimento" : "em_espera"

  const { error } = await supabase
    .from("conversations")
    .update({ status: novoStatus })
    .eq("id", conversaId)

  if (error) throw new Error(error.message)

  return { novoStatus }
}

/** Cadastro e funil do contato, para a ficha do chat (pedido dela em 20/10/2026). */
export interface CadastroDoContato {
  contactId: string
  classificacao: string
  tipo: string | null
  cidade: string | null
  /** B32-02: sigla do estado, ou nula. */
  uf: string | null
  icp: string | null
  atendente: string | null
  /** B43-01: perfil RFV da hora; null = sem compras; ausente = não lido. */
  perfilRfv?: PerfilRfv | null
  tags: string[]
  /** Etapa (rótulo) em cada funil em que há card. B41-03: `nome` do funil da empresa. */
  funis: Array<{ funil: string; etapa: string; nome?: string }>
}

export interface InfoContato {
  dataPrimeiroContato: string
  /** B36-06: resumo das compras do cliente para a ficha (total, pedidos, ticket, última). */
  compras?: ResumoDeCompras
  cadastro: CadastroDoContato
}

const ROTULO_DA_ETAPA: Record<string, string> = Object.fromEntries(
  [...ETAPAS_ENTRADA, ...ETAPAS_RECOMPRA].map((e) => [e.id, e.label])
)

export async function buscarInfoContato(conversaId: string): Promise<InfoContato> {
  const supabase = await createClient()

  const { data: conversa, error: errConversa } = await supabase
    .from("conversations")
    .select("contact_id, contact:contacts(created_at, classificacao, tipo, cidade, uf, icp, atendente:profiles!contacts_atendente_id_fkey(name))")
    .eq("id", conversaId)
    .single()

  if (errConversa || !conversa) throw new Error("Conversa não encontrada")

  type ConversaRow = {
    contact_id: string
    contact: {
      created_at: string
      classificacao: string | null
      tipo: string | null
      cidade: string | null
      uf: string | null
      icp: string | null
      atendente: { name: string } | { name: string }[] | null
    } | null
  }
  const { contact_id, contact } = conversa as unknown as ConversaRow

  if (!contact) throw new Error("Contato não encontrado")

  const dataPrimeiroContato = formatarDataCurta(contact.created_at, await fusoDaEmpresa())

  // Mesmas regras de acesso das outras telas: a RLS filtra cards e tags.
  // B36-06: as compras vêm pelo servidor; a conversa acima já passou pela RLS de quem
  // pede, e o Atendente nem sempre lê as compras do contato pela RLS.
  const [{ data: cards }, { data: tags }, { data: compras }, perfis] = await Promise.all([
    supabase.from("pipeline_cards").select("funil, etapa").eq("contact_id", contact_id),
    supabase.from("contact_tags").select("tag").eq("contact_id", contact_id).order("created_at"),
    createServiceClient().from("contact_purchases").select("valor, data").eq("contact_id", contact_id),
    perfisRfvDosContatos(supabase, [contact_id]),
  ])

  const atendente = Array.isArray(contact.atendente) ? contact.atendente[0] : contact.atendente
  const nomes = await lerNomesDosFunis(supabase, (cards ?? []).map((c) => c.funil))
  const ordemDoFunil = (f: string) => (f === "entrada" ? 0 : f === "recompra" ? 1 : 2)
  const cadastro: CadastroDoContato = {
    contactId: contact_id,
    classificacao: contact.classificacao ?? "sem_historico",
    tipo: contact.tipo,
    cidade: contact.cidade,
    uf: contact.uf,
    icp: contact.icp,
    atendente: atendente?.name ?? null,
    perfilRfv: perfilDoMapa(perfis, contact_id),
    tags: (tags ?? []).map((t) => t.tag as string),
    funis: (cards ?? [])
      .filter((c) => c.funil === "entrada" || c.funil === "recompra" || nomes.funis[c.funil])
      .sort((a, b) => ordemDoFunil(a.funil) - ordemDoFunil(b.funil))
      .map((c) =>
        c.funil === "entrada" || c.funil === "recompra"
          ? { funil: c.funil, etapa: ROTULO_DA_ETAPA[c.etapa] ?? c.etapa }
          : { funil: c.funil, etapa: nomes.etapas[c.etapa] ?? c.etapa, nome: nomes.funis[c.funil] }
      ),
  }

  return { dataPrimeiroContato, cadastro, compras: resumoDeCompras(compras ?? [], await fusoDaEmpresa()) }
}

/**
 * O nome pela ficha do chat. 02/12/2026: passa pela mesma gravação do perfil do
 * contato. Antes ia direto ao banco, e para o atendente a RLS recusava ("Erro ao
 * salvar"); também não validava nem registrava a edição.
 */
export async function atualizarNomeContato(contactId: string, nome: string): Promise<void> {
  const { erro } = await atualizarDadosContato(contactId, { nome })
  if (erro) throw new Error(erro)
}

export async function marcarComoLidas(conversaId: string): Promise<void> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Não autorizado")

  await supabase
    .from("conversations")
    .update({ unread_count: 0 })
    .eq("id", conversaId)

  // B7-01: até aqui, "marcar como lida" só zerava o contador do CRM — o
  // contato continuava vendo duas marcas de entregue, porque nenhum canal era
  // avisado. Os dois canais oferecem a operação; o recibo passa a sair de
  // verdade.
  await avisarLeituraNoCanal(supabase, conversaId)
}

/**
 * Manda o recibo de leitura pelo canal da conversa.
 *
 * **Nunca lança.** Abrir a conversa é a operação que o atendente pediu, e ela
 * não pode falhar porque o recibo não saiu — gateway fora do ar, número
 * desconectado ou mensagem sem identificador são todos motivos legítimos para
 * não haver recibo, e nenhum deles é erro do atendente.
 */
async function avisarLeituraNoCanal(
  supabase: Awaited<ReturnType<typeof createClient>>,
  conversaId: string
): Promise<void> {
  try {
    const { data: conversa } = await supabase
      .from("conversations")
      .select("workspace_id, contact:contacts(phone_number)")
      .eq("id", conversaId)
      .maybeSingle()

    type ConversaRow = { workspace_id: string; contact: { phone_number: string } | null }
    const linha = conversa as unknown as ConversaRow | null
    if (!linha?.contact) return

    // A Meta confirma UMA mensagem, e é a última recebida que representa a
    // conversa lida. Sem identificador não há o que confirmar na Meta; o
    // gateway usaria só o destino, mas não vale manter dois caminhos aqui.
    const { data: ultima } = await supabase
      .from("messages")
      .select("wamid")
      .eq("conversation_id", conversaId)
      .eq("direction", "recebida")
      .not("wamid", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!ultima?.wamid) return

    const provider = await resolverProviderDaConversa(createServiceClient(), conversaId, linha.workspace_id)
    if (!provider?.suporta("marcar_lida")) return

    await provider.marcarComoLida({
      mensagemId: ultima.wamid,
      destino: linha.contact.phone_number,
    })
  } catch {
    // Silêncio de propósito: ver o comentário da função.
  }
}

/**
 * Conversa criada com a caixa de entrada aberta. Mesmas regras da carga da
 * página: fora do workspace, ou de outro atendente, volta `null`.
 */
export async function buscarConversa(conversaId: string): Promise<Conversa | null> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return null

  const [conversa] = await listarConversas(supabase, {
    workspaceId: perfil.workspace_id,
    alcance: await alcanceDaSessao(supabase),
    userId: user.id,
    conversaId,
  })
  return conversa ?? null
}

/**
 * Página seguinte da caixa de entrada (B10-04): as conversas com atividade
 * anterior a `antesDe`, nas mesmas regras de visibilidade da carga.
 */
export async function carregarMaisConversas(antesDe: string): Promise<Conversa[]> {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return []

  return listarConversas(supabase, {
    workspaceId: perfil.workspace_id,
    alcance: await alcanceDaSessao(supabase),
    userId: user.id,
    antesDe,
    limite: TAMANHO_PAGINA_CONVERSAS,
  })
}

/** Quantas mensagens a conversa carrega ao abrir: as mais recentes. */
const MENSAGENS_POR_CONVERSA = 1000

export async function buscarMensagens(conversaId: string): Promise<Mensagem[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("messages")
    .select("id, workspace_id, conversation_id, direction, type, content, status, status_error, reply_to_id, reply_preview_text, created_at, sent_from_phone, media_mime_type, media_filename, media_thumbnail_url, media_caption, edited_at, deleted_at")
    .eq("conversation_id", conversaId)
    // Check-up 02/12: as mais novas primeiro, até o teto. O banco devolve no máximo
    // 1.000 linhas por leitura; lendo das mais antigas, conversa longa abria sem as
    // mensagens mais recentes. Agora o que fica de fora é o começo da conversa.
    .order("created_at", { ascending: false })
    .limit(MENSAGENS_POR_CONVERSA)

  if (error) throw new Error(error.message)

  // A tela mostra da mais antiga para a mais nova
  const emOrdem = [...(data ?? [])].reverse()

  // B49-01: as mídias vão com link assinado de 1 hora, só da própria empresa
  const linhas = emOrdem.length > 0 ? await comLinksDosAnexos(createServiceClient(), emOrdem[0].workspace_id, emOrdem) : []

  const fuso = await fusoDaEmpresa()
  return linhas.map((row) => {
    const horario = formatarHoraDoDia(row.created_at, fuso)

    const mensagem: Mensagem = {
      id: row.id,
      conversaId: row.conversation_id,
      tipo: row.type as TipoMensagem,
      direcao: row.direction as DirecaoMensagem,
      conteudo: row.content,
      horario,
      status: (row.status ?? undefined) as StatusMensagem | undefined,
      ...(row.status === "falhou" && row.status_error ? { motivoFalha: row.status_error } : {}),
      ...(row.sent_from_phone ? { enviadaPeloCelular: true } : {}),
      ...(row.media_mime_type ? { tipoDoArquivo: row.media_mime_type } : {}),
      ...(row.media_filename ? { nomeDoArquivo: row.media_filename } : {}),
      ...(row.media_thumbnail_url ? { miniatura: row.media_thumbnail_url } : {}),
      // 02/12/2026: a legenda era gravada, mas a tela nunca a lia
      ...(row.media_caption?.trim() ? { legenda: row.media_caption } : {}),
      // B23-05: marcas de edição e exclusão pelo contato (o canal direto já as gravava, B6-03)
      ...(row.edited_at ? { editada: true } : {}),
      ...(row.deleted_at ? { apagada: true } : {}),
    }

    if (row.reply_to_id && row.reply_preview_text) {
      mensagem.replyDe = { id: row.reply_to_id, texto: row.reply_preview_text }
    }

    return mensagem
  })
}

export type EtiquetaWorkspace = {
  id: string
  nome: string
  cor: string
}

export async function listarEtiquetasWorkspace(): Promise<EtiquetaWorkspace[]> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: perfil } = await supabase
    .from("profiles")
    .select("workspace_id")
    .eq("id", user.id)
    .single()

  if (!perfil) return []

  const { data } = await supabase
    .from("labels")
    .select("id, name, color")
    .eq("workspace_id", perfil.workspace_id)
    .order("name")

  if (!data) return []

  return data.map((l) => ({ id: l.id, nome: l.name, cor: l.color }))
}

export async function aplicarEtiqueta(
  conversaId: string,
  labelId: string
): Promise<{ erro?: string }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { error } = await supabase
    .from("conversation_labels")
    .insert({ conversation_id: conversaId, label_id: labelId })

  if (error) return { erro: "Não foi possível aplicar a etiqueta." }

  // B11-06: só depois de gravar; etiqueta repetida falha no insert e não chega aqui
  await dispararEtiquetaAplicada(conversaId, labelId)

  return {}
}

export async function removerEtiqueta(
  conversaId: string,
  labelId: string
): Promise<{ erro?: string }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { error } = await supabase
    .from("conversation_labels")
    .delete()
    .eq("conversation_id", conversaId)
    .eq("label_id", labelId)

  if (error) return { erro: "Não foi possível remover a etiqueta." }

  return {}
}
