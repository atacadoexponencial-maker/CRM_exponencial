"use client"

import { useState } from "react"
import Link from "next/link"
import { Activity, AlertTriangle, Check, MessageSquare, Settings2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogPopup,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { TIPO_ALERTA_NUMERO_LABEL, type TipoAlertaDeNumero } from "@/lib/alertas"
import type { AlertaDeNumero } from "@/lib/whatsapp/alertas-de-numero"
import { dispensarAlerta, salvarConfigAlertas } from "./actions"
import type { AlertaComConversa, ConfigAlertas, TipoAlerta } from "./actions"

/**
 * B4-03: alerta de número é mais grave que alerta de contato parado — um custa
 * uma venda, o outro custa o canal inteiro. Por isso vermelho e no topo.
 */
const COR_ALERTA_DE_NUMERO: Record<TipoAlertaDeNumero, string> = {
  numero_banido: "text-erro bg-erro-fundo",
  numero_freado: "text-erro bg-erro-fundo",
  numero_desconectado: "text-orange-700 dark:text-orange-300 bg-orange-100 dark:bg-orange-500/15",
  risco_alto: "text-aviso bg-aviso-fundo",
}

function rotuloDoNumero(alerta: AlertaDeNumero): string {
  return alerta.numero ?? alerta.nomeExibicao ?? "Número do canal direto"
}

const selectClass =
  "h-8 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

const TIPOS: Array<{ id: TipoAlerta | ""; label: string }> = [
  { id: "", label: "Todos os tipos" },
  { id: "lead_sem_resposta", label: "Lead sem resposta" },
  { id: "sem_recompra", label: "Cliente sem recompra" },
  { id: "em_risco", label: "Cliente em risco" },
  { id: "inativo", label: "Cliente inativo" },
  { id: "card_parado", label: "Card parado" },
]

/** B48-19: quantos alertas cada grupo mostra antes do "Ver mais". */
const ALERTAS_POR_GRUPO = 5

const COR_TIPO: Record<TipoAlerta, string> = {
  lead_sem_resposta: "text-aviso bg-aviso-fundo",
  sem_recompra: "text-orange-700 dark:text-orange-300 bg-orange-100 dark:bg-orange-500/15",
  em_risco: "text-erro bg-erro-fundo",
  inativo: "text-muted-foreground bg-muted",
  card_parado: "text-aviso bg-aviso-fundo",
}

export function AlertasClient({
  alertasIniciais,
  alertasDeNumero = [],
  configInicial,
  papel,
}: {
  alertasIniciais: AlertaComConversa[]
  alertasDeNumero?: AlertaDeNumero[]
  configInicial: ConfigAlertas
  papel: string
}) {
  const [alertas, setAlertas] = useState<AlertaComConversa[]>(alertasIniciais)
  const [filtroTipo, setFiltroTipo] = useState<TipoAlerta | "">("")
  const [erro, setErro] = useState<string | null>(null)

  const [configAberta, setConfigAberta] = useState(false)
  const [config, setConfig] = useState<ConfigAlertas>(configInicial)
  // QA baixos (06/10): fechar sem salvar volta ao que estava.
  const [configSalva, setConfigSalva] = useState<ConfigAlertas>(configInicial)
  const [salvandoConfig, setSalvandoConfig] = useState(false)
  const [erroConfig, setErroConfig] = useState<string | null>(null)
  const podeVerSaude = papel === "admin" || papel === "gerente"

  const filtrados = filtroTipo ? alertas.filter((a) => a.tipo === filtroTipo) : alertas
  const [gruposAbertos, setGruposAbertos] = useState<TipoAlerta[]>([])
  const grupos = TIPOS.flatMap((t) => {
    const itens = t.id ? filtrados.filter((a) => a.tipo === t.id) : []
    return t.id && itens.length > 0 ? [{ tipo: t.id, label: t.label, itens }] : []
  })

  async function handleDispensar(alerta: AlertaComConversa) {
    const anterior = alertas
    setAlertas((prev) => prev.filter((a) => !(a.cardId === alerta.cardId && a.tipo === alerta.tipo)))
    const resultado = await dispensarAlerta(alerta.cardId, alerta.tipo, alerta.referencia)
    if (resultado.erro) {
      setAlertas(anterior)
      setErro(resultado.erro)
    }
  }

  async function handleSalvarConfig() {
    setSalvandoConfig(true)
    setErroConfig(null)
    const resultado = await salvarConfigAlertas(config)
    setSalvandoConfig(false)
    if (resultado.erro) {
      setErroConfig(resultado.erro)
      return
    }
    setConfigSalva(config)
    setConfigAberta(false)
    window.location.reload()
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight">Central de Alertas</h1>
        <div className="flex items-center gap-2">
          <select
            aria-label="Filtrar por tipo"
            className={selectClass}
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value as TipoAlerta | "")}
          >
            {TIPOS.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
          {papel === "admin" && (
            <Button size="sm" variant="outline" onClick={() => setConfigAberta(true)}>
              <Settings2 className="size-4 mr-1.5" />
              Ajustes
            </Button>
          )}
        </div>
      </div>
      <p className="text-sm text-muted-foreground mb-6">
        Leads e clientes que atingiram o limite de dias sem atividade.
      </p>

      {erro && <p className="text-sm text-erro mb-4">{erro}</p>}

      {/* B4-03: alertas de número. Não têm card, contato nem etapa, e por isso
          não entram na lista abaixo nem no filtro por tipo dela. */}
      {alertasDeNumero.length > 0 && (
        <div className="flex flex-col gap-2 mb-6">
          {alertasDeNumero.map((alerta) => (
            <div key={alerta.id} className="rounded-lg border p-3 flex items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 shrink-0 rounded-full p-1.5",
                  COR_ALERTA_DE_NUMERO[alerta.tipo] ?? "text-erro bg-erro-fundo"
                )}
              >
                <Activity className="size-3.5" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm">{rotuloDoNumero(alerta)}</span>
                  <span
                    className={cn(
                      "text-xs rounded-full px-2 py-0.5",
                      COR_ALERTA_DE_NUMERO[alerta.tipo] ?? "text-erro bg-erro-fundo"
                    )}
                  >
                    {TIPO_ALERTA_NUMERO_LABEL[alerta.tipo] ?? "Alerta do número"}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {alerta.motivo ?? "Sem detalhe informado pelo gateway"}
                  {alerta.mensagensParadas
                    ? ` · ${alerta.mensagensParadas.toLocaleString("pt-BR")} mensagens paradas`
                    : ""}
                </p>
              </div>
              {/* A tela de saúde só abre para Admin e Gerente: o Atendente não vê o atalho. */}
              {alerta.connectionId && podeVerSaude && (
                <Link
                  href={`/configuracoes/whatsapp/${alerta.connectionId}/saude`}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <Activity className="size-3" />
                  Saúde
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {filtrados.length === 0 && alertasDeNumero.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed bg-card/60 py-16 text-muted-foreground">
          <Check className="size-8 opacity-40" />
          <p className="text-sm">Nenhum alerta ativo</p>
        </div>
      ) : (
        // B48-19: um grupo por tipo, com os primeiros e "Ver mais"; eram dezenas soltos
        <div className="flex flex-col gap-6">
          {grupos.map(({ tipo, label, itens }) => {
            const aberto = gruposAbertos.includes(tipo)
            const visiveis = aberto ? itens : itens.slice(0, ALERTAS_POR_GRUPO)
            return (
              <section key={tipo} aria-label={label} className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold">
                  {label} <span className="numero font-normal text-muted-foreground">{itens.length}</span>
                </h2>
          {visiveis.map((alerta) => (
            <div key={`${alerta.cardId}-${alerta.tipo}`} className="rounded-lg border p-3 flex items-start gap-3">
              <span className={cn("mt-0.5 shrink-0 rounded-full p-1.5", COR_TIPO[alerta.tipo])}>
                <AlertTriangle className="size-3.5" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm">{alerta.contatoNome}</span>
                  <span className={cn("text-xs rounded-full px-2 py-0.5", COR_TIPO[alerta.tipo])}>
                    {alerta.tipoLabel}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {alerta.etapaLabel} · {alerta.diasSemAtividade}{" "}
                  {alerta.diasSemAtividade === 1 ? "dia" : "dias"} sem atividade
                  {alerta.atendenteNome ? ` · ${alerta.atendenteNome}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {alerta.conversaId && (
                  <Link
                    href={`/chat?conversa=${alerta.conversaId}`}
                    className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    <MessageSquare className="size-3" />
                    Conversa
                  </Link>
                )}
                {/* B48-18: escrito, não um X que não diz se fecha ou dispensa */}
                <button
                  type="button"
                  onClick={() => handleDispensar(alerta)}
                  className="inline-flex h-7 items-center justify-center rounded-md border px-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  Dispensar
                </button>
              </div>
            </div>
          ))}
                {!aberto && itens.length > ALERTAS_POR_GRUPO && (
                  <button
                    type="button"
                    onClick={() => setGruposAbertos((g) => [...g, tipo])}
                    className="self-start text-xs text-primary hover:underline"
                  >
                    Ver mais {itens.length - ALERTAS_POR_GRUPO}
                  </button>
                )}
              </section>
            )
          })}
        </div>
      )}

      {/* Dialog — Configuração de limiares (Admin) */}
      <Dialog
        open={configAberta}
        onOpenChange={(open) => {
          if (!open) {
            setErroConfig(null)
            setConfig(configSalva)
          }
          setConfigAberta(open)
        }}
      >
        <DialogPopup>
          <DialogTitle className="mb-4">Ajustes dos alertas</DialogTitle>
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Número de dias sem atividade que dispara cada tipo de alerta.
            </p>
            {(
              [
                ["leadSemRespostaDias", "Lead sem resposta (dias)"],
                ["semRecompraDias", "Cliente sem recompra — dias parado em Reposição"],
                ["emRiscoDias", "Cliente em risco — dias parado em Ativos RI"],
                ["inativoDias", "Cliente inativo — dias parado em Inativos"],
              ] as Array<[keyof ConfigAlertas, string]>
            ).map(([campo, label]) => (
              <div key={campo} className="flex items-center justify-between gap-3">
                <Label htmlFor={`config-${campo}`}>{label}</Label>
                <Input
                  id={`config-${campo}`}
                  type="number"
                  min={1}
                  max={365}
                  className="w-24"
                  value={config[campo]}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, [campo]: Number(e.target.value) }))
                  }
                />
              </div>
            ))}
            {erroConfig && <p className="text-sm text-erro">{erroConfig}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button onClick={handleSalvarConfig} disabled={salvandoConfig}>
                Salvar
              </Button>
            </div>
          </div>
        </DialogPopup>
      </Dialog>
    </>
  )
}
