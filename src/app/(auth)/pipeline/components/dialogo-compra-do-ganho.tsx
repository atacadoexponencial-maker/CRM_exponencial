"use client"

// B66-04: a janela que abre quando o card do funil de Entrada vai para Ganho. O card só
// muda de etapa depois de a pessoa registrar a compra, ou confirmar que a compra recente
// do contato (pedido do catálogo fechado, ou lançada à mão) é a desta venda. Cancelar
// deixa o card onde estava. Quem decide e grava é o servidor (`moverParaGanho`).

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogPopup, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { ROTULO_ORIGEM_COMPRA, type CompraEntrada, type OrigemCompra } from "@/lib/compras"
import type { CompraRecente } from "@/lib/compra-recente"
import { FUSO_DA_OPERACAO, diaNoFuso } from "@/lib/datas"
import { FormularioCompra } from "../../contatos/[id]/components/formulario-compra"
import { compraRecenteDoCard, moverParaGanho } from "../actions"

interface DialogoCompraDoGanhoProps {
  /** O card que está indo para Ganho; null fecha a janela. */
  card: { id: string; nome: string } | null
  atendentes?: Array<{ id: string; nome: string }>
  /** O card foi para Ganho, com a compra garantida. */
  onGanho: () => void
  /** A pessoa desistiu: o card fica onde estava. */
  onCancelar: () => void
}

const reais = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
const diaPorExtenso = (dia: string) => dia.split("-").reverse().join("/")
const hoje = () => diaNoFuso(new Date(), FUSO_DA_OPERACAO)

type Estado =
  | { fase: "carregando" }
  | { fase: "erro"; mensagem: string }
  | { fase: "recente"; compra: CompraRecente; atendenteSugeridoId: string | null }
  | { fase: "nova"; atendenteSugeridoId: string | null; haRecente: boolean }

export function DialogoCompraDoGanho({ card, atendentes = [], onGanho, onCancelar }: DialogoCompraDoGanhoProps) {
  // Enquanto o servidor grava, Esc e o clique fora não fecham: a venda está sendo concluída
  const ocupado = useRef(false)
  return (
    <Dialog open={card !== null} onOpenChange={(aberto) => !aberto && !ocupado.current && onCancelar()}>
      <DialogPopup>
        <DialogTitle className="mb-1">Registrar compra</DialogTitle>
        <DialogDescription className="mb-4 text-sm text-muted-foreground">
          Para mover {card?.nome ?? "o card"} para Ganho, registre a compra desta venda.
        </DialogDescription>
        {/* Montado a cada card: começa conferindo as compras dele */}
        {card && <CompraDoGanho key={card.id} cardId={card.id} atendentes={atendentes} onGanho={onGanho} onCancelar={onCancelar} onOcupado={(o) => { ocupado.current = o }} />}
      </DialogPopup>
    </Dialog>
  )
}

function CompraDoGanho({ cardId, atendentes, onGanho, onCancelar, onOcupado }: { cardId: string; atendentes: Array<{ id: string; nome: string }>; onGanho: () => void; onCancelar: () => void; onOcupado: (ocupado: boolean) => void }) {
  const [estado, setEstado] = useState<Estado>({ fase: "carregando" })
  const [erro, setErro] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState(false)

  // Cada tentativa de conferir as compras; "Tentar de novo" soma uma
  const [tentativa, setTentativa] = useState(0)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let valendo = true
    compraRecenteDoCard(cardId)
      .then((r) => {
        if (!valendo) return
        // Sem conseguir conferir, não abre o formulário: a venda poderia entrar em dobro
        if (r.erro) return setEstado({ fase: "erro", mensagem: r.erro })
        setEstado(
          r.compra
            ? { fase: "recente", compra: r.compra, atendenteSugeridoId: r.atendenteSugeridoId }
            : { fase: "nova", atendenteSugeridoId: r.atendenteSugeridoId, haRecente: false }
        )
      })
      .catch(() => {
        if (valendo) setEstado({ fase: "erro", mensagem: "Não foi possível conferir as compras do contato. Tente de novo." })
      })
    return () => {
      valendo = false
    }
  }, [cardId, tentativa])

  async function confirmarRecente(compraId: string) {
    setConfirmando(true)
    onOcupado(true)
    setErro(null)
    const resultado = await moverParaGanho(cardId, { compraId }).catch(() => ({ erro: "Não foi possível mover o card para Ganho. Tente de novo." }))
    setConfirmando(false)
    onOcupado(false)
    if (resultado.erro) setErro(resultado.erro)
    else onGanho()
  }

  async function registrarNova(compra: CompraEntrada): Promise<{ erro?: string }> {
    setEnviando(true)
    onOcupado(true)
    const resultado = await moverParaGanho(cardId, { compra }).catch(() => ({ erro: "Não foi possível mover o card para Ganho. Tente de novo." }))
    setEnviando(false)
    onOcupado(false)
    if (!resultado.erro) onGanho()
    return resultado
  }

  const cancelar = (
    <Button type="button" variant="outline" onClick={onCancelar} disabled={confirmando || enviando}>
      Cancelar
    </Button>
  )

  return (
    <>
        {erro && estado.fase === "recente" && (
          <p role="alert" className="mb-3 rounded-md bg-erro-fundo px-3 py-2 text-sm text-erro">{erro}</p>
        )}

        {estado.fase === "erro" && (
          <div className="flex flex-col gap-4">
            <p role="alert" className="rounded-md bg-erro-fundo px-3 py-2 text-sm text-erro">{estado.mensagem}</p>
            <div className="flex justify-end gap-2">
              {cancelar}
              <Button type="button" onClick={() => { setEstado({ fase: "carregando" }); setTentativa((n) => n + 1) }}>
                Tentar de novo
              </Button>
            </div>
          </div>
        )}

        {estado.fase === "carregando" && <p className="text-sm text-muted-foreground">Conferindo as compras do contato...</p>}

        {estado.fase === "recente" && (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-border px-3 py-2 text-sm">
              <p>Este contato já tem uma compra recente:</p>
              <p className="mt-1 font-medium">
                {reais(estado.compra.valor)} em {diaPorExtenso(estado.compra.data)}
                <span className="font-normal text-muted-foreground">
                  {" "}· {ROTULO_ORIGEM_COMPRA[estado.compra.origem as OrigemCompra] ?? estado.compra.origem}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {cancelar}
              <Button
                type="button"
                variant="outline"
                disabled={confirmando}
                onClick={() => { setErro(null); setEstado({ fase: "nova", atendenteSugeridoId: estado.atendenteSugeridoId, haRecente: true }) }}
              >
                Registrar outra compra
              </Button>
              <Button type="button" disabled={confirmando} onClick={() => confirmarRecente(estado.compra.id)}>
                {confirmando ? "Movendo..." : "É esta venda"}
              </Button>
            </div>
          </div>
        )}

        {estado.fase === "nova" && (
          <FormularioCompra
            atendentes={atendentes}
            atendenteSugeridoId={estado.atendenteSugeridoId}
            dataInicial={hoje()}
            onEnviar={registrarNova}
            cancelar={cancelar}
            rotuloSalvar="Salvar e mover para Ganho"
          />
        )}
    </>
  )
}
