"use client"

// 02/12/2026: o gerente troca o número de WhatsApp do contato. O aviso diz o que
// muda antes de salvar: o número é para onde o CRM manda e por onde reconhece quem
// escreve. A regra (cargo, número repetido) fica na action.

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogClose, DialogDescription, DialogPopup, DialogTitle } from "@/components/ui/dialog"
import { alterarTelefoneContato } from "../../actions"

interface DialogoTrocarNumeroProps {
  contactId: string
  /** O número de hoje, já formatado para leitura. */
  numeroAtual: string
  aberto: boolean
  onAbertoChange: (aberto: boolean) => void
}

export function DialogoTrocarNumero({ contactId, numeroAtual, aberto, onAbertoChange }: DialogoTrocarNumeroProps) {
  const router = useRouter()
  const [numero, setNumero] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  function mudarAberto(valor: boolean) {
    if (!valor) {
      setNumero("")
      setErro(null)
    }
    onAbertoChange(valor)
  }

  async function confirmar() {
    setErro(null)
    setSalvando(true)
    try {
      const r = await alterarTelefoneContato(contactId, numero)
      if (r.erro) {
        setErro(r.erro)
        return
      }
      mudarAberto(false)
      router.refresh()
    } catch {
      setErro("Não foi possível salvar. Tente de novo.")
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={mudarAberto}>
      <DialogPopup>
        <DialogTitle className="mb-1">Trocar o número do contato</DialogTitle>
        <DialogDescription className="mb-4">Número de hoje: {numeroAtual}</DialogDescription>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            void confirmar()
          }}
        >
          <div className="mb-4 flex flex-col gap-1.5">
            <Label htmlFor="novo-numero">Número novo, com DDD</Label>
            <Input
              id="novo-numero"
              type="tel"
              inputMode="tel"
              placeholder="(21) 99999-0000"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              autoFocus
            />
          </div>

          <div data-testid="aviso-trocar-numero" className="mb-4 rounded-md border border-aviso/40 bg-aviso-fundo px-3 py-2 text-sm">
            <p className="mb-1 font-medium">Antes de salvar:</p>
            <ul className="list-disc space-y-0.5 pl-5">
              <li>As próximas mensagens do CRM vão para o número novo.</li>
              <li>O que o cliente mandar do número antigo cria outro contato.</li>
              <li>As conversas e o histórico continuam neste contato.</li>
              <li>Na API oficial, a janela de 24 horas conta para o número novo: até ele escrever, só vai template.</li>
            </ul>
          </div>

          {erro && <p className="mb-4 rounded-md bg-erro-fundo px-3 py-2 text-sm text-erro">{erro}</p>}

          <div className="flex justify-end gap-2">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={salvando || !numero.trim()}>
              {salvando ? "Salvando..." : "Trocar número"}
            </Button>
          </div>
        </form>
      </DialogPopup>
    </Dialog>
  )
}
