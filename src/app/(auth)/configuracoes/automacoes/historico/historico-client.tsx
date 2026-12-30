"use client"

// Histórico de execuções das automações (B11-03): o que cada regra fez, quando,
// para quem e se deu certo. O detalhe mostra o caminho bloco a bloco, a partir
// da cópia gravada na execução, então continua legível mesmo se a regra mudou ou
// foi excluída. O detalhe fecha pelo X, além de Esc e de tocar fora (B22-15).
// No celular, o contato vai embaixo do nome da automação e "Quando" quebra em
// data e hora, para o Resultado caber na tela (B22-16). O contato abre o perfil
// dele, sem abrir o detalhe da linha (B22-17). A execução parada num bloco
// "esperar" aparece como "Esperando" e, quando segue, a mesma linha mostra o
// caminho inteiro, com a saída que a espera tomou (B28-02).

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Check, History, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogDescription, DialogPopup, DialogTitle } from "@/components/ui/dialog"
import type { PassoGravado, ResultadoExecucao } from "@/lib/automacoes/execucoes"
import { formatarDataCurta, formatarHoraDoDia } from "@/lib/datas"
import { useFuso } from "@/components/shared/fuso-da-empresa"
import { cn } from "@/lib/utils"
import type { ExecucaoListada, FiltrosDoHistorico } from "../actions"
import { CampoSelecao } from "../components/campo-selecao"
import type { OpcoesEditor } from "../components/catalogo"
import { fraseBloco, fraseDoEvento, oQueEspera, rotuloDaSaidaDaEspera } from "../components/frases-fluxo"

const RESULTADO: Record<ResultadoExecucao, { rotulo: string; classe: string }> = {
  concluida: { rotulo: "Concluída", classe: "bg-sucesso-fundo text-sucesso" },
  falhou: { rotulo: "Falhou", classe: "bg-erro-fundo text-erro" },
  ignorada: { rotulo: "Ignorada", classe: "bg-muted text-muted-foreground" },
  // B28-02: parada num bloco "esperar", e a espera que não seguiu
  esperando: { rotulo: "Esperando", classe: "bg-accent text-accent-foreground" },
  cancelada: { rotulo: "Cancelada", classe: "bg-muted text-muted-foreground" },
}

/** "Esperando: 2 dias, desde 14:03", do bloco "esperar" onde a execução parou. */
function fraseDaEsperaAtual(caminho: PassoGravado[], fuso: string): string | null {
  const ultimo = caminho[caminho.length - 1]
  if (ultimo?.bloco.tipo !== "espera" || ultimo.saida) return null
  const desde = ultimo.desde ? `, desde ${formatarHoraDoDia(ultimo.desde, fuso)}` : ""
  return `Esperando: ${oQueEspera(ultimo.bloco)}${desde}`
}

const quando = (iso: string, fuso: string) => `${formatarDataCurta(iso, fuso)}, ${formatarHoraDoDia(iso, fuso)}`

/** "2 de 3": ações que deram certo sobre as ações percorridas. */
function acoesFeitas(caminho: PassoGravado[]): string {
  const acoes = caminho.filter((p) => p.bloco.tipo === "acao")
  if (acoes.length === 0) return "—"
  return `${acoes.filter((p) => p.ok).length} de ${acoes.length}`
}

/** Nome do contato com link para o perfil; o clique não abre o detalhe da linha. */
function ContatoDaLinha({ contato }: { contato: ExecucaoListada["contato"] }) {
  if (!contato) return <>Sem contato</>
  return (
    <Link
      href={`/contatos/${contato.id}`}
      onClick={(e) => e.stopPropagation()}
      className="underline-offset-2 hover:underline"
    >
      {contato.nome}
    </Link>
  )
}

function SeloResultado({ resultado }: { resultado: ResultadoExecucao }) {
  const { rotulo, classe } = RESULTADO[resultado]
  return <span className={cn("inline-flex rounded-md px-1.5 py-0.5 text-xs font-medium", classe)}>{rotulo}</span>
}

interface HistoricoClientProps {
  execucoes: ExecucaoListada[]
  regras: Array<{ id: string; nome: string }>
  filtros: FiltrosDoHistorico
  opcoes: OpcoesEditor
  /** Erro ao carregar ou filtro do endereço ignorado (B22-19). */
  aviso?: string
}

export function HistoricoClient({ execucoes, regras, filtros, opcoes, aviso }: HistoricoClientProps) {
  const fuso = useFuso()
  const router = useRouter()
  const [aberta, setAberta] = useState<ExecucaoListada | null>(null)

  function filtrar(mudanca: Partial<Record<"regra" | "resultado" | "dias", string>>) {
    const atuais = { regra: filtros.regraId ?? "", resultado: filtros.resultado ?? "", dias: String(filtros.dias) }
    const params = new URLSearchParams()
    for (const [chave, valor] of Object.entries({ ...atuais, ...mudanca })) {
      if (valor && !(chave === "dias" && valor === "30")) params.set(chave, valor)
    }
    router.push(`/configuracoes/automacoes/historico${params.size ? `?${params}` : ""}`)
  }

  return (
    <>
      <Link
        href="/configuracoes/automacoes"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Automações
      </Link>
      <h1 className="text-[26px] font-semibold leading-tight tracking-tight">Histórico das automações</h1>
      <p className="mb-5 text-sm text-muted-foreground">
        O que cada automação fez, para quem e se deu certo. Clique numa linha para ver o caminho.
      </p>

      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <CampoSelecao
          aria-label="Filtrar por automação"
          valor={filtros.regraId ?? ""}
          vazio="Todas as automações"
          itens={regras.map((r) => ({ valor: r.id, rotulo: r.nome }))}
          onMudar={(regra) => filtrar({ regra })}
        />
        <CampoSelecao
          aria-label="Filtrar por resultado"
          valor={filtros.resultado ?? ""}
          vazio="Todos os resultados"
          itens={(Object.keys(RESULTADO) as ResultadoExecucao[]).map((r) => ({ valor: r, rotulo: RESULTADO[r].rotulo }))}
          onMudar={(resultado) => filtrar({ resultado })}
        />
        <CampoSelecao
          aria-label="Período"
          valor={String(filtros.dias)}
          itens={[
            { valor: "30", rotulo: "Últimos 30 dias" },
            { valor: "7", rotulo: "Últimos 7 dias" },
          ]}
          onMudar={(dias) => filtrar({ dias })}
        />
      </div>

      {aviso && (
        <p role="alert" className="mb-4 rounded-lg border border-aviso/40 px-3 py-2 text-sm text-aviso">
          {aviso}
        </p>
      )}

      {execucoes.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-md border border-dashed bg-card/60 px-4 py-12 text-center">
          <History className="size-8 text-muted-foreground/50" />
          {/* Com filtro de automação ou de resultado, o vazio é do filtro (B22-20) */}
          {filtros.regraId || filtros.resultado ? (
            <>
              <p className="font-medium">Nenhuma execução com esses filtros nos últimos {filtros.dias} dias</p>
              <Button variant="outline" size="sm" onClick={() => filtrar({ regra: "", resultado: "" })}>
                Limpar filtros
              </Button>
            </>
          ) : (
            <>
              <p className="font-medium">Nenhuma execução nos últimos {filtros.dias} dias</p>
              <p className="text-sm text-muted-foreground">
                Cada vez que um gatilho dispara uma automação, ela aparece aqui.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto border-t-2 border-t-foreground">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-muted-foreground">
                <th className="px-3 py-3 font-medium sm:px-4">Quando</th>
                <th className="px-3 py-3 font-medium sm:px-4">Automação</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Contato</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Gatilho</th>
                <th className="px-3 py-3 font-medium sm:px-4">Resultado</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Ações</th>
              </tr>
            </thead>
            <tbody>
              {execucoes.map((e) => (
                <tr
                  key={e.id}
                  onClick={() => setAberta(e)}
                  className="cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/30"
                >
                  <td className="px-3 py-3 numero text-muted-foreground sm:px-4">
                    <span className="block whitespace-nowrap sm:inline">{formatarDataCurta(e.quando, fuso)}</span>
                    <span className="hidden sm:inline">, </span>
                    <span className="block whitespace-nowrap sm:inline">{formatarHoraDoDia(e.quando, fuso)}</span>
                  </td>
                  <td className="min-w-0 px-3 py-3 sm:px-4">
                    <button type="button" className="text-left font-medium [overflow-wrap:anywhere] hover:underline">
                      {e.regraNome}
                    </button>
                    {e.regraExcluida && <span className="ml-1.5 text-xs text-muted-foreground">(excluída)</span>}
                    <span className="block text-xs text-muted-foreground md:hidden">
                      <ContatoDaLinha contato={e.contato} />
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">
                    <ContatoDaLinha contato={e.contato} />
                  </td>
                  <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">{fraseDoEvento(e.evento, opcoes)}</td>
                  <td className="px-3 py-3 sm:px-4">
                    <SeloResultado resultado={e.resultado} />
                  </td>
                  <td className="hidden px-4 py-3 numero sm:table-cell">{acoesFeitas(e.caminho)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {execucoes.length >= 300 && (
        <p className="mt-2 text-xs text-muted-foreground">Mostrando as 300 mais recentes. Use os filtros para ver as outras.</p>
      )}

      <Dialog open={aberta !== null} onOpenChange={(open) => !open && setAberta(null)}>
        <DialogPopup className="max-h-[85dvh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogClose
            render={<Button variant="ghost" size="icon-sm" className="absolute top-3 right-3" />}
            aria-label="Fechar"
          >
            <X />
          </DialogClose>
          {aberta && <DetalheDaExecucao execucao={aberta} opcoes={opcoes} />}
        </DialogPopup>
      </Dialog>
    </>
  )
}

function DetalheDaExecucao({ execucao, opcoes }: { execucao: ExecucaoListada; opcoes: OpcoesEditor }) {
  const fuso = useFuso()
  return (
    <>
      <DialogTitle className="flex flex-wrap items-center gap-2 pr-8">
        {execucao.regraNome}
        <SeloResultado resultado={execucao.resultado} />
      </DialogTitle>
      <DialogDescription className="mb-4">
        {quando(execucao.quando, fuso)} · {fraseDoEvento(execucao.evento, opcoes)}
      </DialogDescription>

      <p className="mb-3 text-sm">
        Contato:{" "}
        {execucao.contato ? (
          <Link href={`/contatos/${execucao.contato.id}`} className="font-medium underline-offset-2 hover:underline">
            {execucao.contato.nome}
          </Link>
        ) : (
          <span className="text-muted-foreground">sem contato (ou contato apagado)</span>
        )}
      </p>

      {execucao.motivo && (
        <p
          className={cn(
            "mb-3 rounded-lg px-3 py-2 text-sm",
            // B28-03: a espera que expirou é uma concluída com motivo, e não um erro
            execucao.resultado !== "falhou"
              ? "bg-muted text-muted-foreground"
              : "bg-erro-fundo text-erro"
          )}
        >
          {execucao.motivo}
        </p>
      )}

      {execucao.resultado === "esperando" && fraseDaEsperaAtual(execucao.caminho, fuso) && (
        <p className="mb-3 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
          {fraseDaEsperaAtual(execucao.caminho, fuso)}
        </p>
      )}

      {execucao.caminho.length > 0 && (
        <ol className="flex flex-col gap-1.5">
          {execucao.caminho.map((passo, i) => (
            <PassoDoCaminho key={`${passo.bloco.id}-${i}`} passo={passo} opcoes={opcoes} />
          ))}
        </ol>
      )}
    </>
  )
}

const TIPO_DO_BLOCO = { gatilho: "Gatilho", condicao: "Condição", acao: "Ação", espera: "Esperar", anotacao: "Anotação" } as const

function PassoDoCaminho({ passo, opcoes }: { passo: PassoGravado; opcoes: OpcoesEditor }) {
  const fuso = useFuso()
  const falhou = passo.ok === false
  const { bloco } = passo
  if (bloco.tipo === "espera") {
    // B28-02: a saída que a espera tomou e a hora, ou desde quando espera
    const saida = passo.saida === "tempo" || passo.saida === "recebeu_mensagem" || passo.saida === "atendente_enviou" ? passo.saida : null
    return (
      <li className="rounded-lg border px-3 py-2">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 w-16 shrink-0 text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
            {TIPO_DO_BLOCO.espera}
          </span>
          <span className="flex-1 text-sm">{fraseBloco(bloco, opcoes)}</span>
        </div>
        <p className="mt-1 pl-[4.5rem] text-xs text-muted-foreground">
          {saida
            ? `Saiu por: ${rotuloDaSaidaDaEspera(bloco, saida).toLowerCase()}${passo.em ? `, às ${formatarHoraDoDia(passo.em, fuso)}` : ""}`
            : passo.em
              ? `A espera expirou, às ${formatarHoraDoDia(passo.em, fuso)}`
              : passo.desde
                ? `Esperando desde ${formatarHoraDoDia(passo.desde, fuso)}`
                : "Esperando"}
        </p>
      </li>
    )
  }
  return (
    <li className={cn("rounded-lg border px-3 py-2", falhou && "border-erro/40 bg-erro-fundo")}>
      <div className="flex items-start gap-2">
        <span className="mt-0.5 w-16 shrink-0 text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
          {TIPO_DO_BLOCO[passo.bloco.tipo]}
        </span>
        <span className="flex-1 text-sm">{fraseBloco(passo.bloco, opcoes)}</span>
        {passo.saida && (
          <span
            className={cn(
              "shrink-0 rounded px-1.5 text-xs font-medium",
              passo.saida === "sim" ? "bg-sucesso-fundo text-sucesso" : "bg-erro-fundo text-erro"
            )}
          >
            {passo.saida === "sim" ? "sim" : "não"}
          </span>
        )}
        {passo.bloco.tipo === "acao" &&
          (falhou ? (
            <X className="size-4 shrink-0 text-erro" aria-label="Falhou" />
          ) : (
            <Check className="size-4 shrink-0 text-sucesso" aria-label="Feita" />
          ))}
      </div>
      {passo.motivo && <p className="mt-1 pl-[4.5rem] text-xs text-erro">{passo.motivo}</p>}
      {/* B66-03: o que a ação feita anotou */}
      {passo.nota && <p className="mt-1 pl-[4.5rem] text-xs text-muted-foreground">{passo.nota}</p>}
    </li>
  )
}
