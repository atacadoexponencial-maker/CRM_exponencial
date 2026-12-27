"use client"

// B65-06: a chave "Som das notificações" do Perfil. A escolha é gravada no servidor.

import { useState } from "react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { trocarSomDasNotificacoes } from "./actions"

export function ChaveDoSom({ ligadoInicial }: { ligadoInicial: boolean }) {
  const router = useRouter()
  const [ligado, setLigado] = useState(ligadoInicial)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function alternar() {
    const novo = !ligado
    setErro(null)
    setSalvando(true)
    setLigado(novo)
    const resultado = await trocarSomDasNotificacoes(novo).catch(() => ({ erro: "Não foi possível salvar. Tente novamente." }))
    setSalvando(false)
    if (resultado.erro) {
      setLigado(!novo)
      setErro(resultado.erro)
      return
    }
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span id="som-das-notificacoes" className="text-sm font-medium">Som das notificações</span>
          <span id="som-das-notificacoes-ajuda" className="text-[13px] text-muted-foreground">
            Toca um som curto quando chega mensagem de cliente ou notificação no sino.
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={ligado}
          aria-busy={salvando || undefined}
          aria-labelledby="som-das-notificacoes"
          aria-describedby="som-das-notificacoes-ajuda"
          disabled={salvando}
          onClick={alternar}
          className={cn(
            "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
            ligado ? "bg-primary" : "bg-muted-foreground/30",
            salvando && "cursor-wait opacity-60",
          )}
        >
          <span
            className={cn(
              "inline-block h-4 w-4 transform rounded-full transition-transform",
              // A bolinha usa a cor de texto do trilho: contrasta nos dois temas (B36-02)
              ligado ? "translate-x-[18px] bg-primary-foreground" : "translate-x-0.5 bg-card shadow-sm",
            )}
          />
        </button>
      </div>
      {erro && (
        <p className="rounded-md bg-erro-fundo px-3 py-2 text-sm text-erro" role="alert">
          {erro}
        </p>
      )}
    </div>
  )
}
