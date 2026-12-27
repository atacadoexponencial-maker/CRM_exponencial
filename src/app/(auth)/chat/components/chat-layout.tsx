"use client"

import { useState, useTransition, useEffect, useRef } from "react"
import { Loader2, PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { createClient } from "@/integrations/supabase/client"
import { formatarHoraDoDia } from "@/lib/datas"
import { useFuso } from "@/components/shared/fuso-da-empresa"
import { useAvisos } from "@/components/shared/avisos-em-tempo-real"
import { FiltrosCaixa } from "./filtros-caixa"
import { PainelConversa } from "./painel-conversa"
import { PainelContato } from "./painel-contato"
import { COOKIE_CAIXA_RECOLHIDA, gravarPreferencia } from "@/lib/preferencias-layout"
import { buscarConversa, buscarMensagens, carregarMaisConversas, marcarComoLidas } from "../actions"
import type { Conversa } from "../tipos-conversa"
import type { Alcance } from "@/lib/alcance"
import { aplicarAtualizacaoDaConversa, type LinhaDaConversa } from "../conversa-atualizada"
import type { Mensagem } from "../tipos-mensagem"
import { aplicarMensagemRecebida, aplicarStatus, confirmarEnvio } from "../mensagens-locais"
import { mesclarConversasRecentes, mesclarMensagensDoServidor } from "../ressincronizar"

/** Cursor da primeira página da caixa: toda conversa tem atividade antes disto. */
const TOPO_DA_CAIXA = "9999-12-31T23:59:59.999Z"

interface ChatLayoutProps {
  conversas: Conversa[]
  /** A primeira página veio cheia: há mais para carregar ao rolar. */
  temMaisConversas?: boolean
  papel: string
  /** B63: o que a pessoa vê; escolhe os canais do tempo real. */
  alcance: Alcance
  /** B21-01: o atendente ouve a mensagem nova no tópico dele, `usuario:<id>`. */
  userId: string
  nomeUsuario: string
  workspaceId: string
  atendentes: Array<{ id: string; nome: string }>
  atendentesTransferir: Array<{ id: string; nome: string }>
  etiquetasDisponiveis: Array<{ id: string; nome: string; cor: string }>
  mensagensRapidas: Array<{ id: string; titulo: string; conteudo: string }>
  conversaInicialId?: string | null
  /** Preferência gravada em cookie: a caixa de entrada começa recolhida. */
  caixaRecolhidaInicial?: boolean
}

export function ChatLayout({ conversas, temMaisConversas = false, papel, alcance, userId, nomeUsuario, workspaceId, atendentes, atendentesTransferir, etiquetasDisponiveis, mensagensRapidas, conversaInicialId, caixaRecolhidaInicial = false }: ChatLayoutProps) {
  const fuso = useFuso()
  // Os canais do tempo real vivem enquanto a empresa e o alcance não mudam; o fuso que
  // eles usam é sempre o atual, sem reabrir os canais quando o Admin troca o fuso.
  const fusoAtual = useRef(fuso)
  useEffect(() => {
    fusoAtual.current = fuso
  })
  const [conversasState, setConversasState] = useState<Conversa[]>(conversas)
  const [temMais, setTemMais] = useState(temMaisConversas)
  const [carregandoMais, setCarregandoMais] = useState(false)
  const [conversaAtivaId, setConversaAtivaId] = useState<string | null>(null)
  // B65-06: o toque de mensagem nova não toca para a conversa que está aberta aqui
  const { definirConversaAberta } = useAvisos()
  useEffect(() => {
    definirConversaAberta(conversaAtivaId)
    return () => definirConversaAberta(null)
  }, [conversaAtivaId, definirConversaAberta])
  const [mensagensLocais, setMensagensLocais] = useState<Record<string, Mensagem[]>>({})
  // B26-01: status que chegou antes de a mensagem enviada trocar o id provisório
  // pelo real. Guarda poucos: o UPDATE vem da empresa toda, e o que não está na
  // tela não precisa ficar aqui.
  const statusGuardados = useRef<Map<string, NonNullable<Mensagem["status"]>>>(new Map())
  const [erroConversaId, setErroConversaId] = useState<string | null>(null)
  const [abertas, setAbertas] = useState<Set<string>>(new Set())
  // B13-02: contatos que foram para a lixeira enquanto a caixa estava aberta.
  const [contatosExcluidos, setContatosExcluidos] = useState<Set<string>>(new Set())
  const [caixaRecolhida, setCaixaRecolhida] = useState(caixaRecolhidaInicial)
  // Ajuste do preview da B36 (22/10): a ficha do cliente fica entre a lista e a conversa
  // e só abre ao clicar no nome do contato; no celular, cobre a tela.
  const [fichaAberta, setFichaAberta] = useState(false)
  const [isPending, startTransition] = useTransition()

  // Aviso em tempo real perdido enquanto a conexão estava fora: relê a conversa
  // aberta e o topo da caixa. Fica numa ref para os canais, abertos uma vez só,
  // chamarem sempre a versão com a conversa aberta agora.
  const ressincronizar = useRef<() => void>(() => {})
  useEffect(() => {
    ressincronizar.current = () => {
      const ativa = conversaAtivaId
      carregarMaisConversas(TOPO_DA_CAIXA)
        .then((recentes) => setConversasState((prev) => mesclarConversasRecentes(prev, recentes)))
        .catch(() => {})
      // As outras conversas já carregadas são relidas quando forem abertas de novo
      setMensagensLocais((prev) => (ativa && prev[ativa] !== undefined ? { [ativa]: prev[ativa] } : {}))
      if (!ativa) return
      buscarMensagens(ativa)
        .then((msgs) =>
          setMensagensLocais((prev) => {
            const tela = prev[ativa]
            if (tela === undefined) return prev
            return { ...prev, [ativa]: mesclarMensagensDoServidor(msgs, tela) }
          })
        )
        .catch(() => {})
    }
  })

  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      // B19-04: canal privado. O Realtime só deixa entrar quem é desta empresa.
      .channel(`workspace:${workspaceId}`, { config: { private: true } })
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversations",
          filter: `workspace_id=eq.${workspaceId}`,
        },
        (payload) => {
          const row = payload.new as LinhaDaConversa
          setConversasState((prev) => aplicarAtualizacaoDaConversa(prev, row, fusoAtual.current))
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "conversations",
          filter: `workspace_id=eq.${workspaceId}`,
        },
        (payload) => {
          // A primeira mensagem de um número cria a conversa, e a criação não
          // passa pelo UPDATE acima. Os dados da lista vêm do servidor, que
          // aplica as mesmas regras da carga da página.
          const { id } = payload.new as { id: string }
          buscarConversa(id)
            .then((nova) => {
              if (!nova) return
              setConversasState((prev) =>
                prev.some((c) => c.id === nova.id) ? prev : [nova, ...prev]
              )
            })
            .catch(() => {})
        }
      )
      .on(
        "broadcast",
        { event: "contato_excluido" },
        (payload) => {
          const { contact_id } = payload.payload as { contact_id: string }
          setContatosExcluidos((prev) => new Set(prev).add(contact_id))
        }
      )
      .on(
        "broadcast",
        { event: "contato_restaurado" },
        (payload) => {
          const { contact_id } = payload.payload as { contact_id: string }
          setContatosExcluidos((prev) => {
            if (!prev.has(contact_id)) return prev
            const proximo = new Set(prev)
            proximo.delete(contact_id)
            return proximo
          })
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `workspace_id=eq.${workspaceId}`,
        },
        (payload) => {
          const row = payload.new as { id: string; status: string; conversation_id: string }
          const status = row.status as NonNullable<Mensagem["status"]>
          setMensagensLocais((prev) => {
            const lista = prev[row.conversation_id]
            if (!lista) return prev
            const aplicado = aplicarStatus(lista, row.id, status)
            if (!aplicado.achou) {
              const guardados = statusGuardados.current
              guardados.set(row.id, status)
              if (guardados.size > 50) guardados.delete(guardados.keys().next().value!)
              return prev
            }
            return { ...prev, [row.conversation_id]: aplicado.lista }
          })
        }
      )

    // B21-01: a mensagem nova leva o texto, então chega por um tópico só de quem
    // pode lê-la — a gestão ouve a empresa toda; o atendente, só o que é dele.
    const aoReceberMensagem = (payload: { payload: unknown }) => {
      const row = payload.payload as {
        id: string
        conversation_id: string
        workspace_id: string
        type: string
        direction: string
        content: string
        created_at: string
        status: string | null
        sent_from_phone?: boolean
        media_mime_type?: string | null
        media_filename?: string | null
        media_thumbnail_url?: string | null
        media_caption?: string | null
      }
      const novaMensagem: Mensagem = {
        id: row.id,
        conversaId: row.conversation_id,
        tipo: row.type as Mensagem["tipo"],
        direcao: row.direction as Mensagem["direcao"],
        conteudo: row.content,
        // Mesma formatação das mensagens carregadas pela página.
        horario: formatarHoraDoDia(row.created_at, fusoAtual.current),
        status: row.status as Mensagem["status"] | undefined,
        ...(row.sent_from_phone ? { enviadaPeloCelular: true } : {}),
        ...(row.media_mime_type ? { tipoDoArquivo: row.media_mime_type } : {}),
        ...(row.media_filename ? { nomeDoArquivo: row.media_filename } : {}),
        ...(row.media_thumbnail_url ? { miniatura: row.media_thumbnail_url } : {}),
        ...(row.media_caption?.trim() ? { legenda: row.media_caption } : {}),
      }
      setMensagensLocais((prev) => {
        const lista = prev[row.conversation_id]
        if (lista === undefined) return prev
        const proxima = aplicarMensagemRecebida(lista, novaMensagem)
        return proxima === lista ? prev : { ...prev, [row.conversation_id]: proxima }
      })
    }
    const canalMensagens = supabase
      .channel(
        alcance === "todos" ? `workspace:${workspaceId}:gestao` : `usuario:${userId}`,
        { config: { private: true } }
      )
      .on("broadcast", { event: "nova_mensagem" }, aoReceberMensagem)
    // B45-03/B63: quem vê a fila aberta ouve também as conversas sem responsável
    const canalSemResponsavel = alcance === "atribuidos_e_sem_dono"
      ? supabase
          .channel(`workspace:${workspaceId}:sem-responsavel`, { config: { private: true } })
          .on("broadcast", { event: "nova_mensagem" }, aoReceberMensagem)
      : null

    // O canal precisa entrar com a credencial do usuário. Sem ela, entra como
    // anônimo: o RLS esconde todo `postgres_changes` de conversas e mensagens,
    // e o canal privado recusa a entrada (B19-04). A sessão lida
    // dos cookies não é repassada ao tempo real sozinha; renovações do token,
    // sim, pelo próprio cliente.
    let encerrado = false
    // O canal volta sozinho depois de uma queda, mas o que chegou durante ela não
    // é reenviado. A primeira entrada não relê: a página acabou de carregar.
    let jaEntrou = false
    const aoMudarEstado = (estado: string) => {
      if (estado !== "SUBSCRIBED") return
      if (jaEntrou) ressincronizar.current()
      jaEntrou = true
    }
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) await supabase.realtime.setAuth(session.access_token)
      if (!encerrado) {
        channel.subscribe()
        canalMensagens.subscribe(aoMudarEstado)
        canalSemResponsavel?.subscribe()
      }
    })

    // Aba em segundo plano ou notebook hibernando: o navegador pode segurar a
    // conexão sem que ela chegue a cair. Ao voltar, relê.
    const aoVoltarParaAba = () => {
      if (document.visibilityState === "visible") ressincronizar.current()
    }
    document.addEventListener("visibilitychange", aoVoltarParaAba)

    return () => {
      encerrado = true
      document.removeEventListener("visibilitychange", aoVoltarParaAba)
      supabase.removeChannel(channel)
      supabase.removeChannel(canalMensagens)
      if (canalSemResponsavel) supabase.removeChannel(canalSemResponsavel)
    }
  }, [workspaceId, alcance, userId])

  useEffect(() => {
    if (!conversaInicialId) return
    const existe = conversas.find((c) => c.id === conversaInicialId)
    if (existe) handleConversaClick(conversaInicialId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversaInicialId])

  const excluida = (c: Conversa) => c.contato.contactId !== null && contatosExcluidos.has(c.contato.contactId)

  const conversasComLeitura = conversasState
    .filter((c) => !excluida(c))
    .map((c) => (abertas.has(c.id) ? { ...c, naoLidas: 0 } : c))

  const ativaFoiExcluida = conversaAtivaId !== null &&
    conversasState.some((c) => c.id === conversaAtivaId && excluida(c))

  const conversaAtiva = conversaAtivaId
    ? conversasComLeitura.find((c) => c.id === conversaAtivaId) ?? null
    : null

  function handleConversaClick(id: string) {
    setConversaAtivaId(id)
    // A ficha é de um contato só: trocar de conversa a fecha.
    if (id !== conversaAtivaId) setFichaAberta(false)
    setAbertas((prev) => new Set(prev).add(id))
    setErroConversaId(null)
    marcarComoLidas(id).catch(() => {})

    if (mensagensLocais[id] !== undefined) return

    startTransition(async () => {
      try {
        const msgs = await buscarMensagens(id)
        setMensagensLocais((prev) => {
          if (prev[id] !== undefined) return prev
          return { ...prev, [id]: msgs }
        })
      } catch {
        setErroConversaId(id)
      }
    })
  }

  // B10-04: página seguinte da caixa. O cursor é a atividade mais antiga já
  // carregada; ids repetidos (conversa que subiu ao vivo) são ignorados.
  async function handleCarregarMais() {
    if (carregandoMais || !temMais) return
    const maisAntiga = conversasState.reduce<string | null>(
      (min, c) => (c.atividadeEm && (min === null || c.atividadeEm < min) ? c.atividadeEm : min),
      null
    )
    if (!maisAntiga) return
    setCarregandoMais(true)
    try {
      const pagina = await carregarMaisConversas(maisAntiga)
      setConversasState((prev) => {
        const ids = new Set(prev.map((c) => c.id))
        return [...prev, ...pagina.filter((c) => !ids.has(c.id))]
      })
      if (pagina.length < 50) setTemMais(false)
    } catch {
      // Mantém o que já tem; rolar de novo tenta outra vez.
    } finally {
      setCarregandoMais(false)
    }
  }

  function handleMensagemEnviada(msg: Mensagem) {
    setMensagensLocais((prev) => ({
      ...prev,
      [msg.conversaId]: [...(prev[msg.conversaId] ?? []), msg],
    }))
  }

  function handleMensagemConfirmada(
    conversaId: string,
    idProvisorio: string,
    mensagemId: string,
    statusGravado?: Mensagem["status"]
  ) {
    // O aviso que chegou antes da troca é mais novo que o status da gravação
    const guardado = statusGuardados.current.get(mensagemId) ?? statusGravado
    statusGuardados.current.delete(mensagemId)
    setMensagensLocais((prev) => {
      const lista = prev[conversaId]
      if (!lista) return prev
      return { ...prev, [conversaId]: confirmarEnvio(lista, idProvisorio, mensagemId, guardado) }
    })
  }

  function handleConversaAtualizada(id: string, updates: Partial<Conversa>) {
    setConversasState((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    )
  }

  function alternarCaixa() {
    const proximo = !caixaRecolhida
    setCaixaRecolhida(proximo)
    gravarPreferencia(COOKIE_CAIXA_RECOLHIDA, proximo)
  }

  const totalNaoLidas = conversasComLeitura.reduce((soma, c) => soma + c.naoLidas, 0)

  const carregando = isPending && conversaAtivaId !== null && mensagensLocais[conversaAtivaId] === undefined

  return (
    <div className="flex flex-1 overflow-hidden h-[calc(100dvh-57px)] lg:h-dvh">
      {/* QA M23 (06/10): no celular, uma coluna por vez: lista, depois a conversa aberta,
          com "voltar" no cabeçalho dela; a ficha do contato vira uma gaveta por cima. */}
      {caixaRecolhida ? (
        <aside className="hidden md:flex w-12 shrink-0 border-r bg-card flex-col items-center gap-2 py-2">
          <button
            type="button"
            onClick={alternarCaixa}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Expandir caixa de entrada"
            title="Expandir caixa de entrada"
          >
            <PanelLeftOpen className="size-4" />
          </button>
          {totalNaoLidas > 0 && (
            <span
              className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground"
              title={`${totalNaoLidas} mensagens não lidas`}
            >
              {totalNaoLidas > 99 ? "99+" : totalNaoLidas}
            </span>
          )}
        </aside>
      ) : (
      <aside
        data-testid="lista-de-conversas"
        className={`${conversaAtivaId ? "hidden md:flex" : "flex"} w-full md:w-80 shrink-0 border-r bg-card flex-col overflow-hidden`}
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-5 pb-3">
          <h1 className="text-[22px] font-semibold leading-tight tracking-tight">Chat</h1>
          <button
            type="button"
            onClick={alternarCaixa}
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Recolher caixa de entrada"
            title="Recolher caixa de entrada"
          >
            <PanelLeftClose className="size-4" />
          </button>
        </div>
        <FiltrosCaixa
          conversas={conversasComLeitura}
          conversaAtivaId={conversaAtivaId}
          onConversaClick={handleConversaClick}
          papel={papel}
          nomeUsuario={nomeUsuario}
          etiquetasDisponiveis={etiquetasDisponiveis}
          temMais={temMais}
          carregandoMais={carregandoMais}
          onFimDaLista={handleCarregarMais}
        />
      </aside>
      )}


      {/* Ficha do cliente entre a lista e a conversa; abre pelo nome do contato. */}
      {fichaAberta && conversaAtiva && !ativaFoiExcluida && (
        <div className="fixed inset-0 z-40 flex bg-background md:static md:z-auto md:inset-auto">
          <PainelContato
            key={conversaAtiva.id}
            conversa={conversaAtiva}
            conversaId={conversaAtiva.id}
            onFechar={() => setFichaAberta(false)}
            onConversaAtualizada={handleConversaAtualizada}
            podeEditar
          />
        </div>
      )}

      <main data-testid="area-da-conversa" className={`${conversaAtivaId ? "flex" : "hidden md:flex"} flex-1 overflow-hidden`}>
        {ativaFoiExcluida ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
            Este contato foi excluído
          </div>
        ) : conversaAtiva && carregando ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm gap-2">
            <Loader2 className="size-4 animate-spin" />
            Carregando mensagens...
          </div>
        ) : conversaAtiva && erroConversaId === conversaAtiva.id ? (
          <div className="flex-1 flex items-center justify-center text-sm text-erro">
            Erro ao carregar mensagens
          </div>
        ) : conversaAtiva ? (
          <PainelConversa
            key={conversaAtiva.id}
            conversa={conversaAtiva}
            mensagens={mensagensLocais[conversaAtiva.id] ?? []}
            onMensagemEnviada={handleMensagemEnviada}
            onMensagemConfirmada={(idProvisorio, mensagemId, status) =>
              handleMensagemConfirmada(conversaAtiva.id, idProvisorio, mensagemId, status)
            }
            podeAtribuir={papel !== "atendente"}
            atendentes={atendentes}
            atendentesTransferir={atendentesTransferir}
            onConversaAtualizada={handleConversaAtualizada}
            nomeUsuario={nomeUsuario}
            etiquetasDisponiveis={etiquetasDisponiveis}
            mensagensRapidas={mensagensRapidas}
            onAbrirFicha={() => setFichaAberta(true)}
            onVoltar={() => setConversaAtivaId(null)}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
            Selecione uma conversa para começar
          </div>
        )}
      </main>
    </div>
  )
}
