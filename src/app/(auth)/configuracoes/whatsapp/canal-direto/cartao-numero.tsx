"use client"

// Cartão de um número conectado (B2-01, protótipo): número, nome de exibição,
// canal, estado e os avisos.
//
// Banido tem aviso próprio, separado de desconectado: são situações diferentes.
// Desconectado reconecta lendo outro código; banido não reconecta — o bloqueio
// é do WhatsApp, e ler o QR de novo não desfaz.

import { AlertTriangle, Ban } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { formatarNumero } from "@/lib/whatsapp"
import { CanalBadge, EstadoBadge, TEXTO_DO_MOTIVO, type EstadoConexao, type MotivoDeTransicao } from "./estado-badge"
import type { SituacaoDaPausa } from "@/lib/whatsapp/gateway/pausa"

export type NumeroConectado = {
  id: string
  canal: "meta" | "gateway"
  phone_number: string | null
  display_name: string | null
  state: EstadoConexao
  state_reason: MotivoDeTransicao | null
  /** B9-03: calculada no servidor; ausente na Meta e no protótipo. */
  pausa?: SituacaoDaPausa
  /** B23-01: número da Meta que continua em uso no WhatsApp Business do celular. */
  em_uso_no_celular?: boolean
  /** B23-02: andamento da importação das conversas antigas, já em texto; decidido no servidor. */
  importacao?: string | null
}

export function CartaoNumero({
  numero,
  acoes,
  desdeQuando,
  aviso,
}: {
  numero: NumeroConectado
  acoes?: React.ReactNode
  /** B9-01: "Desconectado há N dias", já formatado por quem chama. */
  desdeQuando?: string
  /** B9-01: aviso do cartão; quando vem, ocupa o lugar do aviso de motivo. */
  aviso?: React.ReactNode
}) {
  return (
    <div className="rounded-md border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-lg font-semibold truncate">{formatarNumero(numero.phone_number)}</p>
          <p className="text-sm text-muted-foreground mt-0.5 truncate">
            {numero.display_name ?? "Sem nome de exibição"}
          </p>
          {desdeQuando && (
            <p className="text-xs text-muted-foreground mt-1">{desdeQuando}</p>
          )}
          {numero.importacao && (
            <p className="text-xs text-muted-foreground mt-1">{numero.importacao}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <EstadoBadge estado={numero.state} />
          <CanalBadge canal={numero.canal} />
          {numero.em_uso_no_celular && (
            <Badge className="bg-info-fundo text-info border-info/30">Em uso também no celular</Badge>
          )}
        </div>
      </div>

      {numero.state === "banned" && (
        <p className="mt-4 flex gap-2 rounded-lg border border-erro/30 bg-erro-fundo text-erro p-3 text-sm ">
          <Ban className="size-4 shrink-0 mt-0.5 text-erro" aria-hidden />
          <span>
            O WhatsApp bloqueou este número. Ler o código de novo não desfaz o bloqueio: é preciso
            conectar outro número.
          </span>
        </p>
      )}

      {aviso && <div className="mt-4">{aviso}</div>}

      {!aviso && numero.state !== "banned" && numero.state_reason && (
        <p className="mt-4 flex gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
          <AlertTriangle className="size-4 shrink-0 mt-0.5 text-muted-foreground" aria-hidden />
          <span>{TEXTO_DO_MOTIVO[numero.state_reason]}</span>
        </p>
      )}

      {/* B66-02: a conversão ao Meta exige a conta da API Oficial */}
      {numero.canal === "gateway" && (
        <p className="mt-4 text-xs text-muted-foreground">Conversões ao Meta funcionam só em número da API Oficial</p>
      )}

      {acoes && <div className="mt-4">{acoes}</div>}
    </div>
  )
}
