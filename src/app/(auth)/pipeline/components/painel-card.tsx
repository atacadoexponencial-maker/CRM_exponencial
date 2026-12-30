"use client"

import { useState, useEffect } from "react"
import { X, MessageSquare, ChevronDown, Phone, Clock, Tag, FileText, History, Trash2, UserRound, CalendarPlus } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { ETAPAS_ENTRADA, ETAPAS_RECOMPRA, type CardLead, type CardCliente, type CardDoFunil, type EtapaDoFunil, type HistoricoEtapa, type NotaInterna } from "../etapas-e-tipos"
import { buscarDadosPainel, moverCard, atribuirAtendente, adicionarNota, removerCardDoFunil } from "../actions"
import { Button } from "@/components/ui/button"
import { MenuMaisAcoes } from "@/components/shared/menu-mais-acoes"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { DialogoExcluirContato } from "../../contatos/components/dialogo-excluir-contato"
import { resumoExclusaoPorCard, excluirContatoPorCard, type ResumoExclusao } from "../../contatos/lixeira/actions"
import { TagsDoContato } from "./tags-do-contato"
import { DialogoAgendarTarefa } from "./dialogo-agendar-tarefa"
import { DialogoCompraDoGanho } from "./dialogo-compra-do-ganho"
import { RegistrarCompraDialog } from "../../contatos/[id]/components/registrar-compra-dialog"
import { atendenteSugeridoDaCompra } from "../../contatos/actions"
import { formatarNumero } from "@/lib/whatsapp"

interface PainelCardProps {
  card: CardLead | CardCliente | CardDoFunil | null
  onFechar: () => void
  funil?: "entrada" | "recompra"
  onMover?: () => void
  papel?: string
  atendentes?: { id: string; nome: string }[]
  /** B41-01: no funil da empresa, o nome e as etapas dele. */
  funilDaEmpresa?: { nome: string; etapas: EtapaDoFunil[] }
}

export function PainelCard({ card, onFechar, funil = "entrada", onMover, papel, atendentes, funilDaEmpresa }: PainelCardProps) {
  const [novaNota, setNovaNota] = useState("")
  const [etapaDropdownAberto, setEtapaDropdownAberto] = useState(false)
  const [atribuirDropdownAberto, setAtribuirDropdownAberto] = useState(false)
  const [reatribuirDropdownAberto, setReatribuirDropdownAberto] = useState(false)
  const [movendo, setMovendo] = useState(false)
  const [atribuindo, setAtribuindo] = useState(false)
  const [salvandoNota, setSalvandoNota] = useState(false)
  const [resumoExclusao, setResumoExclusao] = useState<ResumoExclusao | null>(null)
  const [preparandoExclusao, setPreparandoExclusao] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)
  const [tirandoDoFunil, setTirandoDoFunil] = useState(false)
  const [confirmarTirar, setConfirmarTirar] = useState(false)
  // B60: agendar tarefa da Agenda já presa a este lead
  const [agendarAberto, setAgendarAberto] = useState(false)
  const [tarefaAgendada, setTarefaAgendada] = useState(false)
  // Registrar compra (pedido do cliente) pelo painel, o mesmo da ficha do contato
  const [compraRegistrada, setCompraRegistrada] = useState(false)
  // undefined: ainda carregando; o botão só aparece com a sugestão já pronta
  const [atendenteDaCompra, setAtendenteDaCompra] = useState<string | null | undefined>(undefined)
  const [painelData, setPainelData] = useState<{ historico: HistoricoEtapa[]; notas: NotaInterna[] }>({ historico: [], notas: [] })
  // Montado com key={card.id} nos funis — cada card abre uma instância nova,
  // então o estado começa como "carregando" e não precisa de reset em effect.
  const [carregando, setCarregando] = useState(true)
  // B48-19: mover pela lista deixa o painel aberto; a etapa nova fica aqui até o
  // funil recarregar o card (o card que o funil passou é o de quando o painel abriu).
  const [etapaMovida, setEtapaMovida] = useState<string | null>(null)
  // B66-04: no funil de Entrada, ir para Ganho abre antes o registro da compra
  const [ganhoPendente, setGanhoPendente] = useState(false)
  const router = useRouter()
  const cardId = card?.id

  useEffect(() => {
    if (!cardId) return
    buscarDadosPainel(cardId)
      .then((data) => setPainelData(data))
      .catch(() => {})
      .finally(() => setCarregando(false))
  }, [cardId])

  const contactIdDaCompra = papel && papel !== "atendente" ? card?.contactId : null
  useEffect(() => {
    if (!contactIdDaCompra) return
    atendenteSugeridoDaCompra(contactIdDaCompra)
      .then(setAtendenteDaCompra)
      .catch(() => setAtendenteDaCompra(null))
  }, [contactIdDaCompra])

  if (!card) return null

  const semAtendente = card.atendente === null
  const etapas: Array<{ id: string; label: string }> = funilDaEmpresa ? funilDaEmpresa.etapas : funil === "recompra" ? ETAPAS_RECOMPRA : ETAPAS_ENTRADA
  const etapaAtual = etapaMovida ?? card.etapa
  const etapaLabel = etapas.find((e) => e.id === etapaAtual)?.label ?? etapaAtual
  const funilLabel = funilDaEmpresa ? funilDaEmpresa.nome : funil === "recompra" ? "Recompra" : "Entrada"

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-20"
        onClick={onFechar}
      />

      {/* Painel */}
      <div className="fixed right-0 top-0 bottom-0 z-30 w-96 bg-card border-l border-border flex flex-col shadow-xl">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <h2 className="text-sm font-semibold truncate">{card.contato.nome}</h2>
          <span className="flex items-center gap-1">
          {/* B48-16: excluir fica no "⋯" do cabeçalho, longe do Abrir conversa */}
          {!funilDaEmpresa && (
            <MenuMaisAcoes rotulo="Mais ações do card">
              <DropdownMenuItem
                variant="destructive"
                disabled={preparandoExclusao}
                onClick={() => {
                  setErroExclusao(null)
                  setPreparandoExclusao(true)
                  resumoExclusaoPorCard(card.id)
                    .then((r) => {
                      if ("erro" in r) setErroExclusao(r.erro)
                      else setResumoExclusao(r.resumo)
                    })
                    .catch(() => setErroExclusao("Não foi possível excluir. Tente de novo."))
                    .finally(() => setPreparandoExclusao(false))
                }}
              >
                <Trash2 className="size-3.5" aria-hidden />
                {preparandoExclusao ? "Carregando..." : "Excluir"}
              </DropdownMenuItem>
            </MenuMaisAcoes>
          )}
          <button
            onClick={onFechar}
            aria-label="Fechar painel"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="size-4" />
          </button>
          </span>
        </div>

        {/* Conteúdo com scroll */}
        <div className="flex-1 overflow-y-auto">
          {/* Info do contato */}
          <div className="px-4 py-4 border-b border-border space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="size-3.5 shrink-0" />
              <span>{formatarNumero(card.contato.telefone)}</span>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <Clock className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="text-muted-foreground">Funil:</span>
              <span className="font-medium">{funilLabel}</span>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Etapa:</span>
              <span className="font-medium">{etapaLabel}</span>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <Clock className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="text-muted-foreground">Tempo na etapa:</span>
              <span>{etapaMovida ? "agora" : card.tempoNaEtapa}</span>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Entrada na etapa:</span>
              <span>{etapaMovida ? "hoje" : card.dataEntradaEtapa}</span>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Tempo no funil:</span>
              <span>{card.tempoNoFunil}</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center text-[10px] font-medium text-muted-foreground shrink-0">
                {semAtendente ? "?" : card.atendente![0].toUpperCase()}
              </div>
              <span className={cn(
                "text-sm",
                semAtendente ? "text-aviso font-medium" : "text-muted-foreground"
              )}>
                {semAtendente ? "Sem atendente" : card.atendente}
              </span>
            </div>

            {semAtendente && papel !== "atendente" && (
              <div className="relative">
                <button
                  onClick={() => setAtribuirDropdownAberto((v) => !v)}
                  className="w-full h-8 flex items-center justify-between px-3 text-sm rounded-lg border border-input hover:bg-muted transition-colors"
                >
                  <span className="text-muted-foreground">Atribuir atendente...</span>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </button>

                {atribuirDropdownAberto && (
                  <div className="absolute left-0 right-0 top-9 z-10 bg-card border border-border rounded-lg shadow-md py-1 text-sm">
                    {(atendentes ?? []).length === 0 ? (
                      <p className="px-3 py-1.5 text-muted-foreground/60">Nenhum atendente disponível</p>
                    ) : (
                      (atendentes ?? []).map((a) => (
                        <button
                          key={a.id}
                          disabled={atribuindo}
                          onClick={() => {
                            setAtribuindo(true)
                            atribuirAtendente(card.id, a.id)
                              .then(() => { setAtribuirDropdownAberto(false); onMover?.() })
                              .catch(() => { setAtribuirDropdownAberto(false) })
                              .finally(() => setAtribuindo(false))
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {a.nome}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {!semAtendente && papel !== "atendente" && (
              <div className="relative">
                <button
                  onClick={() => setReatribuirDropdownAberto((v) => !v)}
                  className="w-full h-8 flex items-center justify-between px-3 text-sm rounded-lg border border-input hover:bg-muted transition-colors"
                >
                  <span className="text-muted-foreground">Reatribuir atendente...</span>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </button>

                {reatribuirDropdownAberto && (
                  <div className="absolute left-0 right-0 top-9 z-10 bg-card border border-border rounded-lg shadow-md py-1 text-sm">
                    {(atendentes ?? []).filter((a) => a.nome !== card.atendente).length === 0 ? (
                      <p className="px-3 py-1.5 text-muted-foreground/60">Nenhum atendente disponível</p>
                    ) : (
                      (atendentes ?? []).filter((a) => a.nome !== card.atendente).map((a) => (
                        <button
                          key={a.id}
                          disabled={atribuindo}
                          onClick={() => {
                            setAtribuindo(true)
                            atribuirAtendente(card.id, a.id)
                              .then(() => { setReatribuirDropdownAberto(false); onMover?.() })
                              .catch(() => { setReatribuirDropdownAberto(false) })
                              .finally(() => setAtribuindo(false))
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {a.nome}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {card.etiquetas.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Tag className="size-3.5 text-muted-foreground shrink-0" />
                {card.etiquetas.map((e) => (
                  <span
                    key={e.id}
                    className="inline-flex items-center px-1.5 py-px rounded text-[10px] font-medium"
                    style={{ backgroundColor: e.cor + "20", color: e.cor }}
                  >
                    {e.nome}
                  </span>
                ))}
              </div>
            )}

            {card.contactId && <TagsDoContato contactId={card.contactId} />}
          </div>

          <DialogoCompraDoGanho
            card={ganhoPendente ? { id: card.id, nome: card.contato.nome } : null}
            atendentes={atendentes}
            onGanho={async () => {
              setGanhoPendente(false)
              setEtapaMovida("ganho")
              onMover?.()
              setPainelData(await buscarDadosPainel(card.id))
            }}
            onCancelar={() => setGanhoPendente(false)}
          />

          {/* Mudar etapa */}
          <div className="px-4 py-3 border-b border-border">
            <div className="relative">
              <button
                onClick={() => setEtapaDropdownAberto((v) => !v)}
                className="w-full h-8 flex items-center justify-between px-3 text-sm rounded-lg border border-input hover:bg-muted transition-colors"
              >
                <span className="text-muted-foreground">Mover para etapa...</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </button>

              {etapaDropdownAberto && (
                <div className="absolute left-0 right-0 top-9 z-10 bg-card border border-border rounded-lg shadow-md py-1 text-sm">
                  {etapas.filter((e) => e.id !== etapaAtual).map((e) => (
                    <button
                      key={e.id}
                      disabled={movendo}
                      onClick={() => {
                        if (e.id === "ganho" && funil === "entrada" && !funilDaEmpresa && card.contactId) {
                          setEtapaDropdownAberto(false)
                          setGanhoPendente(true)
                          return
                        }
                        setMovendo(true)
                        moverCard(card.id, e.id)
                          .then(async () => {
                            setEtapaDropdownAberto(false)
                            setEtapaMovida(e.id)
                            onMover?.()
                            setPainelData(await buscarDadosPainel(card.id))
                          })
                          .catch(() => {})
                          .finally(() => setMovendo(false))
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {e.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Botões de ação */}
          <div className="px-4 py-3 border-b border-border flex flex-col gap-2">
            <button
              disabled={!card.conversaId}
              onClick={() => { if (card.conversaId) router.push(`/chat?conversa=${card.conversaId}`) }}
              className={cn(
                "w-full h-8 flex items-center justify-center gap-2 text-sm rounded-lg border border-input transition-colors",
                card.conversaId
                  ? "hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                  : "opacity-50 cursor-not-allowed text-muted-foreground"
              )}
            >
              <MessageSquare className="size-3.5" />
              Abrir conversa
            </button>
            {card.contactId && (
              <Link
                href={`/contatos/${card.contactId}`}
                className="w-full h-8 flex items-center justify-center gap-2 text-sm rounded-lg border border-input transition-colors hover:bg-muted text-muted-foreground hover:text-foreground"
              >
                <UserRound className="size-3.5" />
                Abrir ficha completa
              </Link>
            )}
            {card.contactId && (
              <>
                <button
                  onClick={() => { setTarefaAgendada(false); setAgendarAberto(true) }}
                  className="w-full h-8 flex items-center justify-center gap-2 text-sm rounded-lg border border-input transition-colors hover:bg-muted text-muted-foreground hover:text-foreground"
                >
                  <CalendarPlus className="size-3.5" />
                  Agendar tarefa
                </button>
                {tarefaAgendada && (
                  <p role="status" className="text-xs text-sucesso">
                    Tarefa agendada. Ela aparece na sua <Link href="/agenda" className="underline">Agenda</Link>.
                  </p>
                )}
                <DialogoAgendarTarefa
                  aberto={agendarAberto}
                  onAbertoChange={setAgendarAberto}
                  contactId={card.contactId}
                  nome={card.contato.nome}
                  onAgendada={() => setTarefaAgendada(true)}
                />
                {/* Como na ficha do contato: só Admin e Gerente registram compra (o servidor confere) */}
                {papel && papel !== "atendente" && atendenteDaCompra !== undefined && (
                  <>
                    <RegistrarCompraDialog
                      contactId={card.contactId}
                      atendentes={atendentes}
                      atendenteSugeridoId={atendenteDaCompra}
                      classeDoGatilho="w-full h-8 flex items-center justify-center gap-2 text-sm rounded-lg border border-input transition-colors hover:bg-muted text-muted-foreground hover:text-foreground"
                      onRegistrada={() => setCompraRegistrada(true)}
                      onAbrir={() => setCompraRegistrada(false)}
                    />
                    {compraRegistrada && (
                      <p role="status" className="text-xs text-sucesso">
                        Compra registrada. Ela aparece na <Link href={`/contatos/${card.contactId}`} className="underline">ficha do contato</Link>.
                      </p>
                    )}
                  </>
                )}
              </>
            )}
          </div>

          {funilDaEmpresa ? (
            papel !== "atendente" && (
              <div className="px-4 py-3 border-b border-border space-y-2">
                {!confirmarTirar ? (
                  <Button variant="destructive" size="sm" onClick={() => { setErroExclusao(null); setConfirmarTirar(true) }}>
                    <Trash2 className="size-3.5" aria-hidden />
                    Tirar do funil
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">O card sai só deste funil. O contato e os outros cards dele continuam.</p>
                    <div className="flex gap-2">
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={tirandoDoFunil}
                        onClick={() => {
                          setTirandoDoFunil(true)
                          removerCardDoFunil(card.id)
                            .then((r) => {
                              if (r.erro) { setErroExclusao(r.erro); return }
                              onFechar()
                              onMover?.()
                            })
                            .catch(() => setErroExclusao("Não foi possível tirar o card do funil. Tente de novo."))
                            .finally(() => setTirandoDoFunil(false))
                        }}
                      >
                        {tirandoDoFunil ? "Tirando..." : "Confirmar"}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmarTirar(false)}>Cancelar</Button>
                    </div>
                  </div>
                )}
                {erroExclusao && <p className="text-xs text-destructive">{erroExclusao}</p>}
              </div>
            )
          ) : (
            erroExclusao && !resumoExclusao && (
              <p className="px-4 py-3 border-b border-border text-xs text-destructive">{erroExclusao}</p>
            )
          )}

          {resumoExclusao && (
            <DialogoExcluirContato
              aberto
              onAbertoChange={(aberto) => { if (!aberto) { setResumoExclusao(null); setErroExclusao(null) } }}
              nome={resumoExclusao.nome}
              telefone={resumoExclusao.telefone}
              funis={resumoExclusao.funis}
              nomesDosFunis={resumoExclusao.nomesDosFunis}
              funilDeOrigem={funil}
              conversas={resumoExclusao.conversas}
              mensagens={resumoExclusao.mensagens}
              erro={erroExclusao}
              excluindo={excluindo}
              onConfirmar={() => {
                setExcluindo(true)
                setErroExclusao(null)
                excluirContatoPorCard(card.id)
                  .then((r) => {
                    if ("erro" in r) { setErroExclusao(r.erro); return }
                    setResumoExclusao(null)
                    onFechar()
                    onMover?.()
                  })
                  .catch(() => setErroExclusao("Não foi possível excluir. Tente de novo."))
                  .finally(() => setExcluindo(false))
              }}
            />
          )}

          {/* Histórico de etapas */}
          <div className="px-4 py-4 border-b border-border">
            <div className="flex items-center gap-1.5 mb-3">
              <History className="size-3.5 text-muted-foreground" />
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Histórico</span>
            </div>
            {carregando ? (
              <p className="text-xs text-muted-foreground/60">Carregando...</p>
            ) : painelData.historico.length === 0 ? (
              <p className="text-xs text-muted-foreground/60">Ainda sem movimentação: o card está na etapa em que foi criado.</p>
            ) : (
              <div className="space-y-2">
                {painelData.historico.map((h, i) => (
                  <div key={i} className="text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 min-w-0 font-medium text-foreground">
                        {h.deEtapa ? (
                          <>
                            <span className="truncate">{h.deEtapa}</span>
                            <span className="text-muted-foreground shrink-0">→</span>
                            <span className="truncate">{h.etapa}</span>
                          </>
                        ) : (
                          <span className="truncate">{h.etapa}</span>
                        )}
                      </div>
                      <span className="text-muted-foreground shrink-0">{h.data}</span>
                    </div>
                    {h.responsavel && (
                      <span className="text-muted-foreground/60">{h.responsavel}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notas internas */}
          <div className="px-4 py-4">
            <div className="flex items-center gap-1.5 mb-3">
              <FileText className="size-3.5 text-muted-foreground" />
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notas</span>
            </div>

            {carregando ? (
              <p className="text-xs text-muted-foreground/60 mb-3">Carregando...</p>
            ) : painelData.notas.length === 0 ? (
              <p className="text-xs text-muted-foreground/60 mb-3">Nenhuma nota ainda.</p>
            ) : (
              <div className="space-y-3 mb-4">
                {painelData.notas.map((nota) => (
                  <div key={nota.id} className="bg-muted/40 rounded-lg p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">{nota.autor}</span>
                      <span className="text-[10px] text-muted-foreground">{nota.data}</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{nota.texto}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Campo de nova nota */}
            <div className="space-y-2">
              <textarea
                value={novaNota}
                onChange={(e) => setNovaNota(e.target.value)}
                placeholder="Adicionar nota interna..."
                rows={3}
                className="w-full text-sm rounded-lg border border-input bg-transparent px-3 py-2 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 placeholder:text-muted-foreground resize-none"
              />
              <button
                disabled={novaNota.trim() === "" || salvandoNota}
                onClick={() => {
                  setSalvandoNota(true)
                  adicionarNota(card.id, novaNota)
                    .then(() => {
                      setNovaNota("")
                      return buscarDadosPainel(card.id)
                    })
                    .then((data) => setPainelData(data))
                    .catch(() => {})
                    .finally(() => setSalvandoNota(false))
                }}
                className="w-full h-8 text-sm rounded-lg bg-primary text-primary-foreground font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors"
              >
                {salvandoNota ? "Salvando..." : "Adicionar nota"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
