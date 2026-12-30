"use client"

// B65: o que o menu mostra e que muda na hora, em qualquer tela: o contador do Chat
// (B65-01), o número do sino (B65-02) e o toque de quando chega algo (B65-06).
// A conta é sempre do servidor: a tela só pergunta de novo quando algo muda.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { contarNaoLidasDoChat, contarNotificacoesNovas } from "@/app/(auth)/actions"
import { ouvirAvisos } from "@/lib/avisos/canais"
import { criarToque, tocarSomDeAviso } from "@/lib/avisos/som"
import type { Alcance } from "@/lib/alcance"

type Avisos = {
  /** Conversas com mensagem de cliente não lida, das que a pessoa vê. */
  naoLidasChat: number
  /** Notificações que chegaram desde a última vez que a pessoa abriu o sino. */
  novasNoSino: number
  /** Sobe a cada notificação que chega: o sino aberto usa para reler a lista. */
  chegadasNoSino: number
  /** A pessoa abriu o sino: o número some. */
  zerarSino: () => void
  /** B65-06: a tela do Chat diz qual conversa está aberta; mensagem nela não toca. */
  definirConversaAberta: (conversaId: string | null) => void
}

const SEM_AVISOS: Avisos = { naoLidasChat: 0, novasNoSino: 0, chegadasNoSino: 0, zerarSino: () => {}, definirConversaAberta: () => {} }
const Contexto = createContext<Avisos>(SEM_AVISOS)

/** Várias mudanças seguidas viram uma pergunta só ao servidor. */
export const ESPERA_PARA_RECONTAR_MS = 300

export function useAvisos(): Avisos {
  return useContext(Contexto)
}

/** Junta as chamadas feitas dentro da espera em uma só. */
function comEspera(fn: () => void): { chamar: () => void; cancelar: () => void } {
  let espera: ReturnType<typeof setTimeout> | null = null
  return {
    chamar() {
      if (espera) clearTimeout(espera)
      espera = setTimeout(() => {
        espera = null
        fn()
      }, ESPERA_PARA_RECONTAR_MS)
    },
    cancelar() {
      if (espera) clearTimeout(espera)
    },
  }
}

export function ProvedorDeAvisos({
  workspaceId,
  userId,
  alcance,
  naoLidasIniciais,
  novasNoSinoIniciais = 0,
  somLigado = true,
  children,
}: {
  workspaceId: string
  userId: string
  alcance: Alcance
  naoLidasIniciais: number
  novasNoSinoIniciais?: number
  /** B65-06: a escolha "Som das notificações" do perfil. */
  somLigado?: boolean
  children: React.ReactNode
}) {
  const [naoLidasChat, setNaoLidasChat] = useState(naoLidasIniciais)
  const [novasNoSino, setNovasNoSino] = useState(novasNoSinoIniciais)
  const [chegadasNoSino, setChegadasNoSino] = useState(0)
  // O que o toque consulta na hora, sem reabrir os canais quando muda
  const somAtual = useRef(somLigado)
  useEffect(() => {
    somAtual.current = somLigado
  })
  const conversaAberta = useRef<string | null>(null)

  useEffect(() => {
    if (!workspaceId || !userId) return
    let encerrado = false

    const toque = criarToque(tocarSomDeAviso)
    const tocar = () => {
      if (somAtual.current) toque()
    }

    // O contador do Chat conta conversas, e isso só o servidor sabe. O som da mensagem
    // espera essa conta voltar, para sair junto com o número e não antes dele.
    let somDeMensagemPendente = false
    const tocarSomDeMensagem = () => {
      if (!somDeMensagemPendente || encerrado) return
      somDeMensagemPendente = false
      tocar()
    }
    const recontarChat = comEspera(() => {
      contarNaoLidasDoChat()
        .then((total) => {
          if (!encerrado) setNaoLidasChat(total)
        })
        .catch(() => {})
        // Se a conta falhar, o som sai assim mesmo
        .then(tocarSomDeMensagem)
    })
    const recontarSino = comEspera(() => {
      contarNotificacoesNovas()
        .then((total) => {
          if (!encerrado) setNovasNoSino(total)
        })
        .catch(() => {})
    })
    const recontarTudo = () => {
      recontarChat.chamar()
      recontarSino.chamar()
    }

    const sair = ouvirAvisos({
      workspaceId,
      userId,
      alcance,
      aoMudarConversa: recontarChat.chamar,
      aoReceberMensagem: (mensagem) => {
        // B65-06: toca só para mensagem de cliente, e não para a conversa que está na tela
        if (mensagem?.direction === "recebida" && mensagem.conversation_id !== conversaAberta.current) {
          somDeMensagemPendente = true
        }
        recontarChat.chamar()
      },
      aoReceberNotificacao: () => {
        // O número sobe no mesmo instante do som. A conta do servidor vem logo depois e
        // confirma: sem isso o som saía cerca de um segundo antes do número.
        setNovasNoSino((n) => n + 1)
        tocar()
        setChegadasNoSino((n) => n + 1)
        recontarSino.chamar()
      },
      aoReconectar: recontarTudo,
    })

    // Aba em segundo plano ou notebook hibernando: o navegador pode segurar a conexão
    // sem que ela caia. Ao voltar, pergunta de novo.
    const aoVoltarParaAba = () => {
      if (document.visibilityState === "visible") recontarTudo()
    }
    document.addEventListener("visibilitychange", aoVoltarParaAba)

    return () => {
      encerrado = true
      recontarChat.cancelar()
      recontarSino.cancelar()
      document.removeEventListener("visibilitychange", aoVoltarParaAba)
      sair()
    }
  }, [workspaceId, userId, alcance])

  const zerarSino = useCallback(() => setNovasNoSino(0), [])
  const definirConversaAberta = useCallback((conversaId: string | null) => {
    conversaAberta.current = conversaId
  }, [])
  const avisos = useMemo(
    () => ({ naoLidasChat, novasNoSino, chegadasNoSino, zerarSino, definirConversaAberta }),
    [naoLidasChat, novasNoSino, chegadasNoSino, zerarSino, definirConversaAberta],
  )

  return <Contexto.Provider value={avisos}>{children}</Contexto.Provider>
}
