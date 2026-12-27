"use client"

// B65-02: o sino. Mostra quantas notificações são novas e, ao abrir, a lista da pessoa.
// Tudo o que ele mostra vem do servidor; aqui só se desenha e se pede.

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Popover } from "@base-ui/react/popover"
import { AlarmClock, Bell, ShoppingBag, WifiOff, type LucideIcon } from "lucide-react"
import { abrirSino, marcarNotificacaoComoLida, marcarTodasComoLidas } from "@/app/(auth)/actions"
import { haQuantoTempo, type Notificacao, type TipoDeNotificacao } from "@/lib/notificacoes/tipos"
import { cn } from "@/lib/utils"
import { useAvisos } from "./avisos-em-tempo-real"

const ICONE_DO_TIPO: Record<TipoDeNotificacao, LucideIcon> = {
  pedido_novo: ShoppingBag,
  numero_desconectado: WifiOff,
  numero_banido: WifiOff,
  lembrete_vencido: AlarmClock,
}

export function SinoDeNotificacoes({ className }: { className?: string }) {
  const router = useRouter()
  const { novasNoSino, chegadasNoSino, zerarSino } = useAvisos()
  const [aberto, setAberto] = useState(false)
  const [notificacoes, setNotificacoes] = useState<Notificacao[] | null>(null)
  const [erro, setErro] = useState("")

  // Com o sino aberto, a lista é relida ao abrir e a cada notificação que chega
  useEffect(() => {
    if (!aberto) return
    let encerrado = false
    abrirSino()
      .then((resposta) => {
        if (encerrado) return
        setNotificacoes(resposta.notificacoes)
        zerarSino()
      })
      .catch(() => {
        if (!encerrado) setErro("Não foi possível carregar as notificações.")
      })
    return () => {
      encerrado = true
    }
  }, [aberto, chegadasNoSino, zerarSino])

  function aoMudarAbertura(proximo: boolean) {
    setAberto(proximo)
    if (proximo) {
      setErro("")
      zerarSino()
    }
  }

  function abrirNotificacao(notificacao: Notificacao) {
    setNotificacoes((lista) => lista?.map((n) => (n.id === notificacao.id ? { ...n, lida: true } : n)) ?? lista)
    if (!notificacao.lida) marcarNotificacaoComoLida(notificacao.id).catch(() => {})
    setAberto(false)
    router.push(notificacao.link)
  }

  async function marcarTodas() {
    setErro("")
    const anterior = notificacoes
    setNotificacoes((lista) => lista?.map((n) => ({ ...n, lida: true })) ?? lista)
    const resposta = await marcarTodasComoLidas().catch(() => ({ erro: "Não foi possível marcar as notificações como lidas." }))
    if (resposta.erro) {
      setNotificacoes(anterior)
      setErro(resposta.erro)
    }
  }

  const temNaoLida = (notificacoes ?? []).some((n) => !n.lida)
  const rotulo = novasNoSino > 0 ? `Notificações: ${novasNoSino} ${novasNoSino === 1 ? "nova" : "novas"}` : "Notificações"

  return (
    <Popover.Root open={aberto} onOpenChange={aoMudarAbertura}>
      <Popover.Trigger
        aria-label={rotulo}
        title="Notificações"
        className={cn(
          "relative flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors",
          className,
        )}
      >
        <Bell className="size-4" />
        {novasNoSino > 0 && (
          <span
            data-novas={novasNoSino}
            className="numero absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-aviso px-1 text-[10px] font-semibold text-background"
          >
            {novasNoSino > 9 ? "9+" : novasNoSino}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={8} className="z-50">
          <Popover.Popup
            aria-label="Notificações"
            className="flex max-h-[min(70vh,32rem)] w-[min(22rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-lg outline-none"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-3 py-2.5">
              <Popover.Title className="text-sm font-semibold">Notificações</Popover.Title>
              <button
                type="button"
                onClick={marcarTodas}
                disabled={!temNaoLida}
                className="text-xs font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
              >
                Marcar todas como lidas
              </button>
            </div>
            {erro && <p role="alert" className="shrink-0 px-3 py-2 text-xs text-destructive">{erro}</p>}
            {notificacoes === null ? (
              !erro && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Carregando…</p>
            ) : notificacoes.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nenhuma notificação por aqui.</p>
            ) : (
              <ul aria-label="Lista de notificações" className="flex-1 overflow-y-auto">
                {notificacoes.map((notificacao) => {
                  const Icone = ICONE_DO_TIPO[notificacao.tipo]
                  return (
                    <li key={notificacao.id} className="border-b border-border last:border-b-0">
                      <button
                        type="button"
                        onClick={() => abrirNotificacao(notificacao)}
                        data-lida={notificacao.lida ? "sim" : "nao"}
                        className={cn(
                          "flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-muted",
                          !notificacao.lida && "bg-aviso-fundo/40",
                        )}
                      >
                        <Icone className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className={cn("text-sm", !notificacao.lida && "font-semibold")}>{notificacao.titulo}</span>
                          {notificacao.detalhe && <span className="text-xs text-muted-foreground break-words">{notificacao.detalhe}</span>}
                          <span className="text-[11px] text-muted-foreground">{haQuantoTempo(notificacao.criadaEm)}</span>
                        </span>
                        {!notificacao.lida && (
                          <span aria-label="Não lida" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-aviso" />
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
