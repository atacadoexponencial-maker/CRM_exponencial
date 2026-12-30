"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogTrigger,
  DialogPopup,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog"
import { registrarCompra } from "../../actions"
import type { CompraEntrada } from "@/lib/compras"
import { FormularioCompra } from "./formulario-compra"

interface RegistrarCompraDialogProps {
  contactId: string
  /** B30-01: usuários ativos da empresa para o seletor de atendente. */
  atendentes?: Array<{ id: string; nome: string }>
  /** B30-01: quem vem marcado ao abrir (atendente do contato, senão quem registra). */
  atendenteSugeridoId?: string | null
  /** Painel do card no Pipeline: o botão segue o estilo dos outros botões do painel. */
  classeDoGatilho?: string
  /** Avisa quem abriu que a compra foi gravada (o painel do card mostra a confirmação). */
  onRegistrada?: () => void
  /** Avisa que o diálogo abriu (o painel do card tira a confirmação da compra anterior). */
  onAbrir?: () => void
}

export function RegistrarCompraDialog({ contactId, atendentes = [], atendenteSugeridoId = null, classeDoGatilho, onRegistrada, onAbrir }: RegistrarCompraDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  async function enviar(entrada: CompraEntrada) {
    // Manda o texto cru dos campos: a validação de verdade é no servidor, com o mesmo esquema.
    const resultado = await registrarCompra(contactId, entrada)
    if (resultado.erro) return resultado
    setOpen(false)
    onRegistrada?.()
    router.refresh()
    return {}
  }

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen)
    if (isOpen) onAbrir?.()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={classeDoGatilho ? <button type="button" className={classeDoGatilho} /> : <Button size="sm" variant="outline" />}>
        <ShoppingBag className="size-3.5" />
        Registrar compra
      </DialogTrigger>
      <DialogPopup>
        <DialogTitle className="mb-4">Registrar compra</DialogTitle>

        {/* Montado a cada abertura: a sugestão de atendente pode chegar depois (painel do card) */}
        {open && (
          <FormularioCompra
            atendentes={atendentes}
            atendenteSugeridoId={atendenteSugeridoId}
            onEnviar={enviar}
            cancelar={<DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>}
          />
        )}
      </DialogPopup>
    </Dialog>
  )
}
