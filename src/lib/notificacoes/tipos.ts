// B65-02: o que o sino mostra. Sem nada de servidor aqui: a tela também importa.

export const TIPOS_DE_NOTIFICACAO = ["pedido_novo", "numero_desconectado", "numero_banido", "lembrete_vencido"] as const
export type TipoDeNotificacao = (typeof TIPOS_DE_NOTIFICACAO)[number]

/** Uma linha do sino, como o servidor entrega. */
export type Notificacao = {
  id: string
  tipo: TipoDeNotificacao
  titulo: string
  detalhe: string
  /** Para onde o clique leva: um caminho do CRM. */
  link: string
  /** Quando chegou (ISO). */
  criadaEm: string
  lida: boolean
}

/** Quantas o sino mostra, da mais nova para a mais antiga. */
export const LIMITE_DO_SINO = 30
/** Notificação mais velha que isto sai do sino e é apagada. */
export const DIAS_DE_NOTIFICACAO = 30

/** "agora", "há 5 min", "há 2 h", "há 3 dias". */
export function haQuantoTempo(iso: string, agora: Date = new Date()): string {
  const minutos = Math.floor((agora.getTime() - new Date(iso).getTime()) / 60_000)
  if (!Number.isFinite(minutos) || minutos < 1) return "agora"
  if (minutos < 60) return `há ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `há ${horas} h`
  const dias = Math.floor(horas / 24)
  return dias === 1 ? "há 1 dia" : `há ${dias} dias`
}
