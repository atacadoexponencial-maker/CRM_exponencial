// B65-01: o tempo real que vale em qualquer tela do CRM, e não só na do Chat.
//
// Usa uma conexão própria. O cliente do Supabase devolve o mesmo canal para o mesmo
// tópico, e a tela do Chat abre e fecha os canais dela: com a conexão dividida, sair do
// Chat derrubaria também a escuta do menu. A sessão é a mesma, lida do cliente de sempre.
//
// Só roda no navegador.

import { RealtimeClient } from "@supabase/supabase-js"
import { createClient } from "@/integrations/supabase/client"
import type { Alcance } from "@/lib/alcance"

/** O que a mensagem transmitida traz e o menu usa. O texto fica de fora de propósito. */
export type MensagemAvisada = { conversation_id: string; direction: string }

export type OuvintesDeAvisos = {
  workspaceId: string
  userId: string
  alcance: Alcance
  /** Uma conversa que a pessoa vê mudou (chegou mensagem, foi lida, trocou de dono). */
  aoMudarConversa: () => void
  /** Chegou ou saiu mensagem numa conversa que a pessoa vê. */
  aoReceberMensagem: (mensagem: MensagemAvisada) => void
  /** B65-02: chegou notificação no sino da pessoa. */
  aoReceberNotificacao: () => void
  /** A conexão voltou depois de cair: o que chegou no meio não é reenviado. */
  aoReconectar: () => void
}

/** Os tópicos de mensagem nova que cada alcance pode ouvir (B21-01, B45-03 e B63). */
export function topicosDeMensagem(workspaceId: string, userId: string, alcance: Alcance): string[] {
  if (alcance === "todos") return [`workspace:${workspaceId}:gestao`]
  const topicos = [`usuario:${userId}`]
  if (alcance === "atribuidos_e_sem_dono") topicos.push(`workspace:${workspaceId}:sem-responsavel`)
  return topicos
}

function enderecoDoTempoReal(): string {
  const endereco = new URL("realtime/v1", process.env.NEXT_PUBLIC_SUPABASE_URL!)
  endereco.protocol = endereco.protocol.replace("http", "ws")
  return endereco.href
}

/** Entra nos canais e devolve a função que sai deles. */
export function ouvirAvisos(ouvintes: OuvintesDeAvisos): () => void {
  const { workspaceId, userId, alcance } = ouvintes
  const supabase = createClient()
  const tempoReal = new RealtimeClient(enderecoDoTempoReal(), {
    params: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
    // O canal entra com a credencial de quem está logado: sem ela o banco esconde as
    // conversas e o canal privado recusa a entrada (B19-04).
    accessToken: async () => (await supabase.auth.getSession()).data.session?.access_token ?? null,
  })

  let jaEntrou = false
  const aoMudarEstado = (estado: string) => {
    if (estado !== "SUBSCRIBED") return
    if (jaEntrou) ouvintes.aoReconectar()
    jaEntrou = true
  }

  // O tópico pessoal é de todo mundo: leva as notificações do sino (B65-02) e, para quem
  // não vê a empresa toda, também as mensagens das conversas dele.
  const topicoPessoal = `usuario:${userId}`
  const canais = [
    tempoReal
      .channel(`workspace:${workspaceId}`, { config: { private: true } })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversations", filter: `workspace_id=eq.${workspaceId}` },
        () => ouvintes.aoMudarConversa(),
      ),
    ...[...new Set([...topicosDeMensagem(workspaceId, userId, alcance), topicoPessoal])].map((topico) => {
      const canal = tempoReal.channel(topico, { config: { private: true } })
      if (topico !== topicoPessoal || alcance !== "todos") {
        canal.on("broadcast", { event: "nova_mensagem" }, (evento: { payload: unknown }) =>
          ouvintes.aoReceberMensagem(evento.payload as MensagemAvisada),
        )
      }
      if (topico === topicoPessoal) {
        canal.on("broadcast", { event: "nova_notificacao" }, () => ouvintes.aoReceberNotificacao())
      }
      return canal
    }),
  ]

  let encerrado = false
  tempoReal
    .setAuth()
    .catch(() => {})
    .then(() => {
      if (encerrado) return
      canais.forEach((canal, i) => canal.subscribe(i === 0 ? aoMudarEstado : undefined))
    })

  return () => {
    encerrado = true
    tempoReal.removeAllChannels().catch(() => {})
    tempoReal.disconnect()
  }
}
