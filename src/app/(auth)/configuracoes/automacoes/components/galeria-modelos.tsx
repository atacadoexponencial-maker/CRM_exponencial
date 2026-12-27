"use client"

// B59-02: os modelos de automação, em cartões, na galeria aberta pelo botão "Modelos"
// e, com a lista vazia, por "Conferir modelos".

import { ArrowRight, CircleDollarSign, Clock, Hourglass, type LucideIcon, Megaphone, MessageCircleQuestionMark, Split, Tags, Workflow } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogDescription, DialogPopup, DialogTitle } from "@/components/ui/dialog"
import { MODELOS, type ModeloDeAutomacao } from "@/lib/automacoes/modelos"
import { cn } from "@/lib/utils"
import { ACOES, GATILHOS } from "./catalogo"

/** Ícone e cor de cada modelo no cartão. As cores são as do tema (info, sucesso, aviso, erro e neutro). */
const VISUAL_DO_MODELO: Record<string, { icone: LucideIcon; cor: string }> = {
  "publico-para-campanha": { icone: Megaphone, cor: "bg-info-fundo text-info" },
  "mover-lead-que-pediu-preco": { icone: CircleDollarSign, cor: "bg-sucesso-fundo text-sucesso" },
  "tag-por-interesse": { icone: Tags, cor: "bg-aviso-fundo text-aviso" },
  "follow-up-sem-resposta": { icone: MessageCircleQuestionMark, cor: "bg-erro-fundo text-erro" },
  "boas-vindas-por-horario": { icone: Clock, cor: "bg-accent text-accent-foreground" },
}
const VISUAL_PADRAO = { icone: Workflow, cor: "bg-accent text-accent-foreground" }

interface PassoDoModelo {
  id: string
  rotulo: string
  icone: LucideIcon
}

/**
 * O caminho do modelo, do gatilho em diante, nível por nível. Blocos lado a lado (as
 * saídas de uma condição ou de uma espera) ficam no mesmo nível. Anotações não entram.
 */
function niveisDoModelo(modelo: ModeloDeAutomacao): PassoDoModelo[][] {
  const porId = new Map(modelo.fluxo.blocos.map((b) => [b.id, b]))
  let nivel = modelo.fluxo.blocos.filter((b) => b.tipo === "gatilho").map((b) => b.id)
  const vistos = new Set<string>()
  const niveis: PassoDoModelo[][] = []
  while (nivel.length > 0) {
    nivel.forEach((id) => vistos.add(id))
    niveis.push(
      nivel.map((id) => {
        const b = porId.get(id)!
        if (b.tipo === "gatilho") return { id, rotulo: GATILHOS[b.gatilho].rotulo, icone: GATILHOS[b.gatilho].icone }
        if (b.tipo === "acao") return { id, rotulo: ACOES[b.acao].rotulo, icone: ACOES[b.acao].icone }
        return b.tipo === "espera" ? { id, rotulo: "Esperar", icone: Hourglass } : { id, rotulo: "Condição", icone: Split }
      })
    )
    nivel = modelo.fluxo.ligacoes.filter((l) => nivel.includes(l.de) && !vistos.has(l.para)).map((l) => l.para)
  }
  return niveis
}

/**
 * Prévia do caminho do modelo em uma linha: "Mensagem recebida do cliente → Condição →
 * Mover card para etapa". Blocos lado a lado vão separados por " / ".
 */
export function passosDoModelo(modelo: ModeloDeAutomacao): string {
  return niveisDoModelo(modelo)
    .map((nivel) => nivel.map((p) => p.rotulo).join(" / "))
    .join(" → ")
}

function CartoesDeModelos({ onUsar, className }: { onUsar: (modeloId: string) => void; className?: string }) {
  return (
    <ul className={cn("grid gap-2 sm:grid-cols-2", className)}>
      {MODELOS.map((modelo) => {
        const { icone: Icone, cor } = VISUAL_DO_MODELO[modelo.id] ?? VISUAL_PADRAO
        const niveis = niveisDoModelo(modelo)
        return (
          <li key={modelo.id} className="flex flex-col gap-2 rounded-lg border bg-card p-3 text-left">
            <div className="flex items-center gap-2.5">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", cor)} aria-hidden="true">
                <Icone className="size-5" />
              </span>
              <p className="text-sm font-medium">{modelo.titulo}</p>
            </div>
            <p className="flex-1 text-xs text-muted-foreground">{modelo.descricao}</p>
            {/* O leitor de tela ouve o caminho em uma frase; as etiquetas são só para os olhos. */}
            <p className="sr-only">{passosDoModelo(modelo)}</p>
            <div className="flex flex-wrap items-center gap-1 border-t border-dashed pt-2" aria-hidden="true">
              {niveis.map((nivel, i) => (
                <span key={nivel[0].id} className="inline-flex items-center gap-1">
                  {i > 0 && <ArrowRight className="size-3 text-muted-foreground/70" />}
                  {nivel.map((passo, j) => (
                    <span key={passo.id} className="inline-flex items-center gap-1">
                      {j > 0 && <span className="text-[10px] text-muted-foreground/70">ou</span>}
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted py-0.5 pr-2 pl-1.5 text-[11px] whitespace-nowrap text-muted-foreground">
                        <passo.icone className="size-3" />
                        {passo.rotulo}
                      </span>
                    </span>
                  ))}
                </span>
              ))}
            </div>
            <Button size="sm" variant="outline" className="self-start" aria-label={`Usar modelo: ${modelo.titulo}`} onClick={() => onUsar(modelo.id)}>
              Usar modelo
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

export function GaleriaModelos({
  aberta,
  onFechar,
  onUsar,
}: {
  aberta: boolean
  onFechar: () => void
  onUsar: (modeloId: string) => void
}) {
  return (
    <Dialog open={aberta} onOpenChange={(open) => !open && onFechar()}>
      <DialogPopup className="max-h-[85dvh] max-w-md overflow-y-auto sm:max-w-2xl">
        <DialogTitle>Modelos de automação</DialogTitle>
        <DialogDescription className="mb-4">
          O modelo abre como automação nova e desligada, com anotações explicando cada parte e o que mudar. Nada é salvo até você clicar em Salvar.
        </DialogDescription>
        <CartoesDeModelos onUsar={onUsar} />
      </DialogPopup>
    </Dialog>
  )
}
