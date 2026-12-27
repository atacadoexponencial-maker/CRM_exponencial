"use client"

// B65-01: o que o menu mostra e que muda na hora, em qualquer tela.
// A conta é sempre do servidor: a tela só pergunta de novo quando algo muda.

import { createContext, useContext, useEffect, useRef, useState } from "react"
import { contarNaoLidasDoChat } from "@/app/(auth)/actions"
import { ouvirAvisos } from "@/lib/avisos/canais"
import type { Alcance } from "@/lib/alcance"

type Avisos = {
  /** Conversas com mensagem de cliente não lida, das que a pessoa vê. */
  naoLidasChat: number
}

const SEM_AVISOS: Avisos = { naoLidasChat: 0 }
const Contexto = createContext<Avisos>(SEM_AVISOS)

/** Várias mudanças seguidas viram uma pergunta só ao servidor. */
export const ESPERA_PARA_RECONTAR_MS = 300

export function useAvisos(): Avisos {
  return useContext(Contexto)
}

export function ProvedorDeAvisos({
  workspaceId,
  userId,
  alcance,
  naoLidasIniciais,
  children,
}: {
  workspaceId: string
  userId: string
  alcance: Alcance
  naoLidasIniciais: number
  children: React.ReactNode
}) {
  const [naoLidasChat, setNaoLidasChat] = useState(naoLidasIniciais)
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!workspaceId || !userId) return
    let encerrado = false

    const recontar = () => {
      if (espera.current) clearTimeout(espera.current)
      espera.current = setTimeout(() => {
        espera.current = null
        contarNaoLidasDoChat()
          .then((total) => {
            if (!encerrado) setNaoLidasChat(total)
          })
          .catch(() => {})
      }, ESPERA_PARA_RECONTAR_MS)
    }

    const sair = ouvirAvisos({
      workspaceId,
      userId,
      alcance,
      aoMudarConversa: recontar,
      aoReceberMensagem: recontar,
      aoReconectar: recontar,
    })

    // Aba em segundo plano ou notebook hibernando: o navegador pode segurar a conexão
    // sem que ela caia. Ao voltar, pergunta de novo.
    const aoVoltarParaAba = () => {
      if (document.visibilityState === "visible") recontar()
    }
    document.addEventListener("visibilitychange", aoVoltarParaAba)

    return () => {
      encerrado = true
      if (espera.current) clearTimeout(espera.current)
      document.removeEventListener("visibilitychange", aoVoltarParaAba)
      sair()
    }
  }, [workspaceId, userId, alcance])

  return <Contexto.Provider value={{ naoLidasChat }}>{children}</Contexto.Provider>
}
