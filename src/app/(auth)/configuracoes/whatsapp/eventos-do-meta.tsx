"use client"

// B66-02: liga e desliga os eventos do Meta no número da API Oficial. A regra (quem
// pode, o que a Meta respondeu) fica nas actions; aqui é só o botão e o estado.

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Ajuda } from "@/components/shared/ajuda"
import { desligarEventosDoMeta, ligarEventosDoMeta } from "./actions"

export function EventosDoMeta({ conexaoId, ligados }: { conexaoId: string; ligados: boolean }) {
  const router = useRouter()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function alternar() {
    setErro(null)
    setEnviando(true)
    const resultado = ligados ? await desligarEventosDoMeta(conexaoId) : await ligarEventosDoMeta(conexaoId)
    setEnviando(false)
    if (resultado.erro) {
      setErro(resultado.erro)
      return
    }
    router.refresh()
  }

  return (
    <div className="mt-4 border-t border-border pt-3">
      <p className="flex items-center gap-1 text-sm">
        <span>
          Eventos do Meta: <strong>{ligados ? "ligados" : "desligados"}</strong>
        </span>
        <Ajuda termo="Eventos do Meta">
          Com os eventos ligados, as automações com a ação &quot;Enviar conversão ao Meta&quot; avisam o Meta quando uma
          venda fecha, para os anúncios de clique para o WhatsApp buscarem mais compradores.
        </Ajuda>
      </p>
      {erro && <p className="mt-2 text-xs text-erro">{erro}</p>}
      <Button className="mt-2" variant="outline" size="sm" disabled={enviando} onClick={alternar}>
        {enviando ? "Aguarde..." : ligados ? "Desligar eventos do Meta" : "Ligar eventos do Meta"}
      </Button>
    </div>
  )
}
