"use client"

import { useState, useRef, useEffect, KeyboardEvent } from "react"
import {
  Search, Paperclip, Mic, Zap, StickyNote, Send, X, MoreVertical, Phone, Reply, ChevronUp, ChevronDown, Check, ArrowLeft, UserRound,
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu"
import { BalaoMensagem } from "./balao-mensagem"
import { enviarMensagem, enviarImagem, enviarDocumento, enviarVideo, enviarAudio, atribuirConversa, transferirConversa, resolverConversa, reabrirConversa, aplicarEtiqueta, removerEtiqueta } from "../actions"
import type { Conversa } from "../tipos-conversa"
import type { Mensagem, StatusMensagem } from "../tipos-mensagem"
import { formatarHoraDoDia } from "@/lib/datas"
import { useFuso } from "@/components/shared/fuso-da-empresa"
import { useFecharComEsc } from "@/hooks/use-fechar-com-esc"

async function converterParaMp3(blob: Blob): Promise<Blob> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { Mp3Encoder } = (await import("@breezystack/lamejs")) as any

  const arrayBuffer = await blob.arrayBuffer()
  const audioCtx = new AudioContext()
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer)
  audioCtx.close()

  const sampleRate = audioBuffer.sampleRate
  const encoder = new Mp3Encoder(1, sampleRate, 64)

  const BLOCK = 1152
  const raw = audioBuffer.getChannelData(0)
  const pcm = new Int16Array(raw.length)
  for (let i = 0; i < raw.length; i++) {
    pcm[i] = Math.max(-32768, Math.min(32767, Math.round(raw[i] * 32767)))
  }

  const parts: ArrayBuffer[] = []
  for (let i = 0; i < pcm.length; i += BLOCK) {
    const encoded: Int8Array = encoder.encodeBuffer(pcm.subarray(i, i + BLOCK))
    if (encoded.length > 0) parts.push(new Uint8Array(encoded).buffer as ArrayBuffer)
  }
  const flushed: Int8Array = encoder.flush()
  if (flushed.length > 0) parts.push(new Uint8Array(flushed).buffer as ArrayBuffer)

  return new Blob(parts, { type: "audio/mpeg" })
}

/**
 * Teto de um anexo pelo chat. É o limite da requisição no Vercel (4,5 MB), não
 * o do WhatsApp — que aceita mais. Acima disso o arquivo nem chega ao servidor,
 * e o envio direto para o Storage ainda não existe. O aviso diz isso.
 */
const LIMITE_ANEXO_BYTES = 4 * 1024 * 1024

function tamanhoLegivel(bytes: number): string {
  const mb = bytes / (1024 * 1024)
  return mb >= 1 ? `${mb.toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function motivoArquivoGrande(arquivo: File): string {
  return `Arquivo de ${tamanhoLegivel(arquivo.size)}: pelo CRM dá para enviar até 4 MB por vez, limite do servidor de hospedagem (o WhatsApp aceitaria mais). Reduza o arquivo ou envie pelo celular por enquanto.`
}

/** O servidor não respondeu à chamada: em geral é anexo acima do limite ou queda de conexão. */
const MOTIVO_SEM_RESPOSTA =
  "Não enviada: o servidor não respondeu. Se for um anexo, confira se tem até 4 MB; se não, tente de novo em instantes."

const STATUS_LABEL: Record<string, string> = {
  em_espera: "Em espera",
  em_atendimento: "Em atendimento",
  resolvida: "Resolvida",
}

const STATUS_CLASS: Record<string, string> = {
  em_espera: "bg-aviso-fundo text-aviso border-aviso/30",
  em_atendimento: "bg-sucesso-fundo text-sucesso border-sucesso/30",
  resolvida: "bg-muted text-muted-foreground border-border",
}

const ACOES_POR_STATUS: Record<string, string[]> = {
  em_espera: ["Atribuir"],
  em_atendimento: ["Transferir", "Resolver"],
  resolvida: ["Reabrir"],
}

function horaAtual(fuso: string): string {
  // Mesmo fuso do resto do chat: o balão otimista não pode marcar uma hora e a
  // mensagem confirmada pelo servidor marcar outra.
  return formatarHoraDoDia(new Date().toISOString(), fuso)
}

interface PainelConversaProps {
  conversa: Conversa
  mensagens: Mensagem[]
  onMensagemEnviada: (msg: Mensagem) => void
  /**
   * O servidor gravou a mensagem: troca o id provisório pelo real (B26-01) e dá o
   * status com que ela foi gravada. Até aqui ela fica sem ícone (B26-02).
   */
  onMensagemConfirmada: (idProvisorio: string, mensagemId: string, status?: StatusMensagem) => void
  podeAtribuir: boolean
  atendentes: Array<{ id: string; nome: string }>
  atendentesTransferir: Array<{ id: string; nome: string }>
  onConversaAtualizada: (id: string, updates: Partial<Conversa>) => void
  nomeUsuario: string
  etiquetasDisponiveis: Array<{ id: string; nome: string; cor: string }>
  mensagensRapidas: Array<{ id: string; titulo: string; conteudo: string }>
  /** Abre a ficha do contato, que a tela do chat mostra entre a lista e a conversa. */
  onAbrirFicha: () => void
  /** QA M23: no celular, volta para a lista de conversas. */
  onVoltar?: () => void
}

export function PainelConversa({ conversa, mensagens, onMensagemEnviada, onMensagemConfirmada, podeAtribuir, atendentes, atendentesTransferir, onConversaAtualizada, nomeUsuario, etiquetasDisponiveis, mensagensRapidas, onAbrirFicha, onVoltar }: PainelConversaProps) {
  const fuso = useFuso()
  /**
   * B7-02: por que a mídia não está disponível neste canal, se for o caso.
   * `null` significa disponível. Vem pronto do servidor, via `conversa.canal`.
   */
  const semMidia = conversa.canal.recursos.midia
    ? null
    : `O número desta conversa (${conversa.canal.nome ?? "canal não identificado"}) não envia mídia.`

  const [buscaAberta, setBuscaAberta] = useState(false)
  const [termoBusca, setTermoBusca] = useState("")
  const [modoNota, setModoNota] = useState(false)
  const [texto, setTexto] = useState("")
  const [seletorMRAberto, setSeletorMRAberto] = useState(false)
  const [termoBuscaMR, setTermoBuscaMR] = useState("")
  // B48-04: Esc fecha o seletor de mensagens rápidas
  useFecharComEsc(() => {
    setSeletorMRAberto(false)
    setTermoBuscaMR("")
  }, seletorMRAberto)
  const [enviando, setEnviando] = useState(false)
  const [enviandoImagem, setEnviandoImagem] = useState(false)
  const [enviandoDocumento, setEnviandoDocumento] = useState(false)
  const [enviandoVideo, setEnviandoVideo] = useState(false)
  const [gravando, setGravando] = useState(false)
  const [duracaoGravacao, setDuracaoGravacao] = useState(0)
  const [enviandoAudio, setEnviandoAudio] = useState(false)
  const [mensagensFalhadas, setMensagensFalhadas] = useState<Map<string, string | undefined>>(new Map())
  const [erroEnvio, setErroEnvio] = useState<string | null>(null)

  /** O motivo vem do servidor, já em português; sem ele, fica só o ícone. */
  function falhou(tempId: string, motivo?: string) {
    setMensagensFalhadas((prev) => new Map(prev).set(tempId, motivo))
    if (motivo) setErroEnvio(motivo)
  }
  const [replyPara, setReplyPara] = useState<Mensagem | null>(null)
  const [indiceAtual, setIndiceAtual] = useState(0)
  const [pendingLabelId, setPendingLabelId] = useState<string | null>(null)
  const [anexoAberto, setAnexoAberto] = useState(false)
  const resultsRef = useRef<(HTMLDivElement | null)[]>([])
  const mensagensRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const anexoRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const nomeExibido = conversa.contato.nome ?? conversa.contato.telefone

  // O componente é montado com key={conversa.id} no ChatLayout, então o estado
  // local já é zerado a cada troca de conversa — sem necessidade de resets em effect.
  useEffect(() => {
    if (mensagensRef.current) {
      mensagensRef.current.scrollTop = mensagensRef.current.scrollHeight
    }
  }, [mensagens])

  useEffect(() => {
    resultsRef.current[indiceAtual]?.scrollIntoView({ block: "center", behavior: "smooth" })
  }, [indiceAtual])

  useEffect(() => {
    if (!anexoAberto) return
    function fechar(e: MouseEvent) {
      if (anexoRef.current && !anexoRef.current.contains(e.target as Node)) {
        setAnexoAberto(false)
      }
    }
    document.addEventListener("mousedown", fechar)
    return () => document.removeEventListener("mousedown", fechar)
  }, [anexoAberto])

  async function enviar() {
    const conteudo = texto.trim()
    if (!conteudo || enviando) return
    const tempId = `local-${Date.now()}`
    const nova: Mensagem = {
      id: tempId,
      conversaId: conversa.id,
      tipo: modoNota ? "nota_interna" : "texto",
      direcao: "enviada",
      conteudo,
      horario: horaAtual(fuso),
      ...(replyPara && !modoNota ? { replyDe: { id: replyPara.id, texto: replyPara.conteudo } } : {}),
    }
    onMensagemEnviada(nova)
    setTexto("")
    setReplyPara(null)
    inputRef.current?.focus()

    if (modoNota) return

    setEnviando(true)
    setErroEnvio(null)
    try {
      const { erro, mensagemId, status } = await enviarMensagem(conversa.id, conteudo)
      if (erro) {
        falhou(tempId, erro)
        setTexto(conteudo)
      } else if (mensagemId) {
        onMensagemConfirmada(tempId, mensagemId, status)
      }
    } catch {
      falhou(tempId, MOTIVO_SEM_RESPOSTA)
      setTexto(conteudo)
    } finally {
      setEnviando(false)
    }
  }

  async function handleAnexarImagem(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = ""
    if (!arquivo) return

    if (arquivo.size > LIMITE_ANEXO_BYTES) {
      setErroEnvio(motivoArquivoGrande(arquivo))
      return
    }

    const blobUrl = URL.createObjectURL(arquivo)
    const tempId = `local-img-${Date.now()}`
    const nova: Mensagem = {
      id: tempId,
      conversaId: conversa.id,
      tipo: "imagem",
      direcao: "enviada",
      conteudo: blobUrl,
      horario: horaAtual(fuso),
    }
    onMensagemEnviada(nova)

    setEnviandoImagem(true)
    const formData = new FormData()
    formData.append("arquivo", arquivo)
    try {
      const { erro, mensagemId, status } = await enviarImagem(conversa.id, formData)
      if (erro) falhou(tempId, erro)
      else if (mensagemId) onMensagemConfirmada(tempId, mensagemId, status)
    } catch {
      falhou(tempId, MOTIVO_SEM_RESPOSTA)
    } finally {
      setEnviandoImagem(false)
    }
  }

  async function handleAnexarDocumento(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = ""
    if (!arquivo) return

    if (arquivo.size > LIMITE_ANEXO_BYTES) {
      setErroEnvio(motivoArquivoGrande(arquivo))
      return
    }

    const tempId = `local-doc-${Date.now()}`
    const nova: Mensagem = {
      id: tempId,
      conversaId: conversa.id,
      tipo: "documento",
      direcao: "enviada",
      conteudo: arquivo.name,
      nomeDoArquivo: arquivo.name,
      horario: horaAtual(fuso),
    }
    onMensagemEnviada(nova)

    setEnviandoDocumento(true)
    const formData = new FormData()
    formData.append("arquivo", arquivo)
    try {
      const { erro, mensagemId, status } = await enviarDocumento(conversa.id, formData)
      if (erro) falhou(tempId, erro)
      else if (mensagemId) onMensagemConfirmada(tempId, mensagemId, status)
    } catch {
      falhou(tempId, MOTIVO_SEM_RESPOSTA)
    } finally {
      setEnviandoDocumento(false)
    }
  }

  async function handleAnexarVideo(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = ""
    if (!arquivo) return

    if (arquivo.size > LIMITE_ANEXO_BYTES) {
      setErroEnvio(motivoArquivoGrande(arquivo))
      return
    }

    const blobUrl = URL.createObjectURL(arquivo)
    const tempId = `local-vid-${Date.now()}`
    const nova: Mensagem = {
      id: tempId,
      conversaId: conversa.id,
      tipo: "video",
      direcao: "enviada",
      conteudo: blobUrl,
      horario: horaAtual(fuso),
    }
    onMensagemEnviada(nova)

    setEnviandoVideo(true)
    const formData = new FormData()
    formData.append("arquivo", arquivo)
    try {
      const { erro, mensagemId, status } = await enviarVideo(conversa.id, formData)
      if (erro) falhou(tempId, erro)
      else if (mensagemId) onMensagemConfirmada(tempId, mensagemId, status)
    } catch {
      falhou(tempId, MOTIVO_SEM_RESPOSTA)
    } finally {
      setEnviandoVideo(false)
    }
  }

  async function handleIniciarGravacao() {
    if (gravando || enviandoAudio) return
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      alert("Permissão de microfone negada.")
      return
    }
    audioChunksRef.current = []
    const mr = new MediaRecorder(stream)
    mediaRecorderRef.current = mr
    mr.addEventListener("dataavailable", (e) => {
      if (e.data.size > 0) audioChunksRef.current.push(e.data)
    })
    mr.start()
    setGravando(true)
    setDuracaoGravacao(0)
    timerRef.current = setInterval(() => setDuracaoGravacao((d) => d + 1), 1000)
  }

  function handleCancelarGravacao() {
    const mr = mediaRecorderRef.current
    if (!mr) return
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    mr.addEventListener("stop", () => {
      mr.stream.getTracks().forEach((t) => t.stop())
      mediaRecorderRef.current = null
      audioChunksRef.current = []
    }, { once: true })
    if (mr.state !== "inactive") mr.stop()
    setGravando(false)
    setDuracaoGravacao(0)
  }

  function handlePararGravacao() {
    const mr = mediaRecorderRef.current
    if (!mr || mr.state === "inactive") return
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    mr.addEventListener("stop", async () => {
      const blob = new Blob(audioChunksRef.current, { type: mr.mimeType || "audio/webm" })
      mr.stream.getTracks().forEach((t) => t.stop())
      mediaRecorderRef.current = null

      setEnviandoAudio(true)

      let mp3Blob: Blob
      try {
        mp3Blob = await converterParaMp3(blob)
      } catch {
        // fallback: tenta enviar no formato original (pode falhar na API)
        mp3Blob = blob
      }

      const blobUrl = URL.createObjectURL(mp3Blob)
      const tempId = `local-aud-${Date.now()}`
      const nova: Mensagem = {
        id: tempId,
        conversaId: conversa.id,
        tipo: "audio",
        direcao: "enviada",
        conteudo: blobUrl,
        horario: horaAtual(fuso),
      }
      onMensagemEnviada(nova)

      const formData = new FormData()
      formData.append("arquivo", mp3Blob, "audio.mp3")
      try {
        const { erro, mensagemId, status } = await enviarAudio(conversa.id, formData)
        if (erro) falhou(tempId, erro)
        else if (mensagemId) onMensagemConfirmada(tempId, mensagemId, status)
      } catch {
        falhou(tempId, MOTIVO_SEM_RESPOSTA)
      } finally {
        setEnviandoAudio(false)
      }
    }, { once: true })
    mr.stop()
    setGravando(false)
    setDuracaoGravacao(0)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      enviar()
    }
  }

  const mensagensExibidas = mensagens.map((m) =>
    mensagensFalhadas.has(m.id)
      ? { ...m, status: "falhou" as const, motivoFalha: mensagensFalhadas.get(m.id) }
      : m
  )

  const mensagensFiltradas = termoBusca.trim()
    ? mensagensExibidas.filter((m) =>
        m.tipo === "texto" || m.tipo === "nota_interna"
          ? m.conteudo.toLowerCase().includes(termoBusca.toLowerCase())
          : // A legenda da mídia também é texto do contato (02/12/2026)
            (m.legenda?.toLowerCase().includes(termoBusca.toLowerCase()) ?? false)
      )
    : mensagensExibidas

  return (
    <div className="flex flex-1 overflow-hidden relative">
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-4 py-3 border-b bg-background shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {onVoltar && (
              <button
                type="button"
                onClick={onVoltar}
                className="md:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                aria-label="Voltar para a lista de conversas"
              >
                <ArrowLeft className="size-4" />
              </button>
            )}
            <button
              onClick={onAbrirFicha}
              // No celular o nome ficava com largura zero: o telefone, o responsável e o canal
              // não encolhiam, e não dava para tocar no nome para abrir a ficha.
              className="font-semibold text-sm hover:underline truncate text-left min-w-24 md:min-w-0"
            >
              {nomeExibido}
            </button>
            {/* B48-17: o nome abre o painel ao lado, sem sair da conversa; o ícone vai
                à ficha completa (SUP-B48-16). */}
            {conversa.contato.contactId && (
              <Link
                href={`/contatos/${conversa.contato.contactId}`}
                aria-label={`Abrir ficha completa de ${nomeExibido}`}
                title="Abrir ficha completa"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <UserRound className="size-4" />
              </Link>
            )}
            {conversa.contato.nome && (
              <span className="text-xs text-muted-foreground shrink-0 hidden md:flex items-center gap-1">
                <Phone className="size-3" />
                {conversa.contato.telefone}
              </span>
            )}
            {conversa.atribuidaA && (
              <span className="text-xs text-muted-foreground shrink-0 hidden md:inline">
                · {conversa.atribuidaA === nomeUsuario ? "Você" : conversa.atribuidaA}
              </span>
            )}

            {/* B7-02: por qual canal e por qual número esta conversa acontece.
                Muda o que é possível fazer e muda o remetente que o cliente vê. */}
            {conversa.canal.nome && (
              <span
                className="text-xs px-2 py-0.5 rounded-full border border-border text-muted-foreground min-w-0 truncate md:shrink-0"
                title={
                  conversa.canal.numero
                    ? `Esta conversa acontece pelo ${conversa.canal.nome}, no número ${conversa.canal.numero}`
                    : `Esta conversa acontece pelo ${conversa.canal.nome}`
                }
              >
                {conversa.canal.nome}
                {conversa.canal.numero ? ` · ${conversa.canal.numero}` : ""}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={cn(
                "text-xs px-2 py-0.5 rounded-full border font-medium",
                STATUS_CLASS[conversa.status]
              )}
            >
              {STATUS_LABEL[conversa.status]}
            </span>

            <button
              onClick={() => { setBuscaAberta((v) => !v); setTermoBusca(""); setIndiceAtual(0) }}
              className="h-7 w-7 flex items-center justify-center rounded-md hover:bg-muted transition-colors"
            >
              <Search className="size-4" />
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger className="h-7 w-7 flex items-center justify-center rounded-md hover:bg-muted transition-colors">
                <MoreVertical className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>Etiquetas</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    {/* B48-15: etiqueta e tag são coisas diferentes; a frase diz qual é qual */}
                    <p className="max-w-56 px-2 py-1.5 text-xs text-muted-foreground">
                      Etiquetas marcam esta conversa, para filtrar a caixa de entrada. As tags ficam no contato.
                    </p>
                    {etiquetasDisponiveis.length === 0 ? (
                      <DropdownMenuItem disabled>Nenhuma etiqueta disponível</DropdownMenuItem>
                    ) : (
                      etiquetasDisponiveis.map((etiqueta) => {
                        const aplicada = conversa.etiquetas.some((e) => e.id === etiqueta.id)
                        return (
                          <DropdownMenuItem
                            key={etiqueta.id}
                            disabled={pendingLabelId === etiqueta.id}
                            onClick={async () => {
                              if (pendingLabelId) return
                              setPendingLabelId(etiqueta.id)
                              if (aplicada) {
                                const resultado = await removerEtiqueta(conversa.id, etiqueta.id)
                                if (!resultado.erro) {
                                  onConversaAtualizada(conversa.id, {
                                    etiquetas: conversa.etiquetas.filter((e) => e.id !== etiqueta.id),
                                  })
                                }
                              } else {
                                const resultado = await aplicarEtiqueta(conversa.id, etiqueta.id)
                                if (!resultado.erro) {
                                  onConversaAtualizada(conversa.id, {
                                    etiquetas: [...conversa.etiquetas, etiqueta],
                                  })
                                }
                              }
                              setPendingLabelId(null)
                            }}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0 mr-2"
                              style={{ backgroundColor: etiqueta.cor }}
                            />
                            {etiqueta.nome}
                            {aplicada && <Check className="ml-auto size-3.5" />}
                          </DropdownMenuItem>
                        )
                      })
                    )}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
                {(ACOES_POR_STATUS[conversa.status] ?? []).map((acao) => {
                  if (acao === "Atribuir" && podeAtribuir) {
                    return (
                      <DropdownMenuSub key="atribuir">
                        <DropdownMenuSubTrigger>Atribuir</DropdownMenuSubTrigger>
                        <DropdownMenuSubContent>
                          {atendentes.length === 0 ? (
                            <DropdownMenuItem disabled>Nenhum atendente</DropdownMenuItem>
                          ) : (
                            atendentes.map((a) => (
                              <DropdownMenuItem
                                key={a.id}
                                onClick={async () => {
                                  try {
                                    const { nomeAtribuido } = await atribuirConversa(conversa.id, a.id)
                                    onConversaAtualizada(conversa.id, {
                                      atribuidaA: nomeAtribuido,
                                      status: "em_atendimento",
                                    })
                                  } catch (err) {
                                    alert(err instanceof Error ? err.message : "Erro ao atribuir conversa")
                                  }
                                }}
                              >
                                {a.nome}
                              </DropdownMenuItem>
                            ))
                          )}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                    )
                  }
                  if (acao === "Transferir") {
                    return (
                      <DropdownMenuSub key="transferir">
                        <DropdownMenuSubTrigger>Transferir</DropdownMenuSubTrigger>
                        <DropdownMenuSubContent>
                          {atendentesTransferir.length === 0 ? (
                            <DropdownMenuItem disabled>Nenhum atendente</DropdownMenuItem>
                          ) : (
                            atendentesTransferir.map((a) => (
                              <DropdownMenuItem
                                key={a.id}
                                onClick={async () => {
                                  try {
                                    const { nomeAtribuido } = await transferirConversa(conversa.id, a.id)
                                    onConversaAtualizada(conversa.id, { atribuidaA: nomeAtribuido })
                                  } catch (err) {
                                    alert(err instanceof Error ? err.message : "Erro ao transferir conversa")
                                  }
                                }}
                              >
                                {a.nome}
                              </DropdownMenuItem>
                            ))
                          )}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                    )
                  }
                  if (acao === "Resolver") {
                    return (
                      <DropdownMenuItem
                        key="resolver"
                        onClick={async () => {
                          try {
                            await resolverConversa(conversa.id)
                            onConversaAtualizada(conversa.id, { status: "resolvida" })
                          } catch (err) {
                            alert(err instanceof Error ? err.message : "Erro ao resolver conversa")
                          }
                        }}
                      >
                        Resolver
                      </DropdownMenuItem>
                    )
                  }
                  if (acao === "Reabrir") {
                    return (
                      <DropdownMenuItem
                        key="reabrir"
                        onClick={async () => {
                          try {
                            const { novoStatus } = await reabrirConversa(conversa.id)
                            onConversaAtualizada(conversa.id, { status: novoStatus })
                          } catch (err) {
                            alert(err instanceof Error ? err.message : "Erro ao reabrir conversa")
                          }
                        }}
                      >
                        Reabrir
                      </DropdownMenuItem>
                    )
                  }
                  return <DropdownMenuItem key={acao}>{acao}</DropdownMenuItem>
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Barra de busca interna */}
        {buscaAberta && (
          <div className="flex items-center gap-2 px-4 py-2 border-b bg-muted/30 shrink-0">
            <Search className="size-3.5 text-muted-foreground shrink-0" />
            <input
              autoFocus
              type="text"
              placeholder="Buscar na conversa..."
              value={termoBusca}
              onChange={(e) => { setTermoBusca(e.target.value); setIndiceAtual(0) }}
              className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
            />
            {termoBusca && (
              <>
                <span className="text-xs text-muted-foreground shrink-0">
                  {mensagensFiltradas.length === 0
                    ? "0 resultados"
                    : `${indiceAtual + 1} de ${mensagensFiltradas.length}`}
                </span>
                <button
                  onClick={() => setIndiceAtual((i) => (i - 1 + mensagensFiltradas.length) % mensagensFiltradas.length)}
                  disabled={mensagensFiltradas.length <= 1}
                  className="h-5 w-5 flex items-center justify-center rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="Resultado anterior"
                >
                  <ChevronUp className="size-3.5" />
                </button>
                <button
                  onClick={() => setIndiceAtual((i) => (i + 1) % mensagensFiltradas.length)}
                  disabled={mensagensFiltradas.length <= 1}
                  className="h-5 w-5 flex items-center justify-center rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="Próximo resultado"
                >
                  <ChevronDown className="size-3.5" />
                </button>
              </>
            )}
            <button onClick={() => { setBuscaAberta(false); setTermoBusca(""); setIndiceAtual(0) }}>
              <X className="size-3.5 text-muted-foreground hover:text-foreground" />
            </button>
          </div>
        )}

        {/* Área de mensagens */}
        <div ref={mensagensRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-0.5">
          {mensagensExibidas.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              Nenhuma mensagem ainda
            </div>
          ) : (
            termoBusca.trim()
              ? mensagensFiltradas.map((msg, i) => (
                  <div key={msg.id} ref={(el) => { resultsRef.current[i] = el }}>
                    <BalaoMensagem mensagem={msg} termoBusca={termoBusca} onResponder={setReplyPara} />
                  </div>
                ))
              : mensagensExibidas.map((msg) => (
                  <BalaoMensagem key={msg.id} mensagem={msg} termoBusca={termoBusca} onResponder={setReplyPara} />
                ))
          )}
        </div>

        {/* Seletor de mensagens rápidas */}
        {seletorMRAberto && (() => {
          const termo = termoBuscaMR.toLowerCase()
          const filtradas = mensagensRapidas.filter(
            (mr) =>
              mr.titulo.toLowerCase().includes(termo) ||
              mr.conteudo.toLowerCase().includes(termo)
          )
          return (
            <div className="border-t bg-background shrink-0">
              <div className="flex items-center gap-2 px-3 py-2 border-b">
                <Search className="size-3.5 text-muted-foreground shrink-0" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Buscar mensagem rápida..."
                  value={termoBuscaMR}
                  onChange={(e) => setTermoBuscaMR(e.target.value)}
                  className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
                />
                <button onClick={() => { setSeletorMRAberto(false); setTermoBuscaMR("") }}>
                  <X className="size-3.5 text-muted-foreground hover:text-foreground" />
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto">
                {filtradas.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-muted-foreground">Nenhuma mensagem encontrada</p>
                ) : (
                  filtradas.map((mr) => (
                    <button
                      key={mr.id}
                      onClick={() => {
                        setTexto(mr.conteudo)
                        setSeletorMRAberto(false)
                        setTermoBuscaMR("")
                        setTimeout(() => inputRef.current?.focus(), 0)
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-muted/50 transition-colors flex flex-col gap-0.5 border-b last:border-0"
                    >
                      {/* B48-13: o nome inteiro em cima, o texto numa linha embaixo */}
                      <span className="font-mono text-xs text-muted-foreground break-words">{mr.titulo}</span>
                      <span className="w-full text-xs text-foreground truncate">{mr.conteudo}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )
        })()}

        {/* Barra de input */}
        <div
          className={cn(
            "border-t px-3 py-2 shrink-0 transition-colors",
            modoNota && "bg-aviso-fundo"
          )}
        >
          {erroEnvio && (
            <div
              role="alert"
              className="flex items-start gap-2 mb-1.5 rounded-lg border border-erro/30 bg-erro-fundo text-erro px-2.5 py-1.5 text-xs"
            >
              <span className="flex-1">{erroEnvio}</span>
              <button
                onClick={() => setErroEnvio(null)}
                className="shrink-0 hover:text-foreground transition-colors"
                aria-label="Fechar aviso"
              >
                <X className="size-3" />
              </button>
            </div>
          )}
          {replyPara && (
            <div className="flex items-center gap-2 mb-1.5 px-1 py-1 rounded-lg bg-muted/50 border-l-2 border-primary text-xs text-muted-foreground">
              <Reply className="size-3 shrink-0 text-primary" />
              <span className="truncate flex-1">{replyPara.conteudo}</span>
              <button
                onClick={() => { setReplyPara(null); inputRef.current?.focus() }}
                className="shrink-0 hover:text-foreground transition-colors"
              >
                <X className="size-3" />
              </button>
            </div>
          )}
          {modoNota && (
            <div className="text-xs text-aviso font-medium mb-1.5 flex items-center gap-1">
              <StickyNote className="size-3" />
              Nota interna — não enviada ao cliente
            </div>
          )}
          {semMidia && (
            <p className="mb-2 rounded-md border border-aviso/30 bg-aviso-fundo text-aviso px-3 py-2 text-xs text-aviso">
              {semMidia} Envie como texto ou responda por outro número.
            </p>
          )}
          <div className="flex items-end gap-2">
            <div className="flex gap-1 shrink-0 pb-1">
              <div ref={anexoRef} className="relative">
                <button
                  // B7-02: o motivo vem do backend, junto do canal. A tela não
                  // decide o que o canal faz — e não há `if (canal === ...)` aqui.
                  title={semMidia ?? "Anexar arquivo"}
                  aria-label="Anexar arquivo"
                  onClick={() => !semMidia && setAnexoAberto((v) => !v)}
                  disabled={!!semMidia || enviandoImagem || enviandoDocumento || enviandoVideo}
                  className={cn(
                    "h-7 w-7 flex items-center justify-center rounded-md transition-colors",
                    anexoAberto
                      ? "bg-primary/10 text-primary"
                      : semMidia || enviandoImagem || enviandoDocumento || enviandoVideo
                      ? "text-muted-foreground opacity-40 cursor-not-allowed"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  <Paperclip className="size-4" />
                </button>
                {anexoAberto && (
                  <div className="absolute bottom-full left-0 mb-1 z-50 min-w-32 rounded-lg bg-popover shadow-md ring-1 ring-foreground/10 p-1 text-popover-foreground">
                    <label className="flex w-full cursor-pointer items-center rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground transition-colors">
                      Imagem
                      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { setAnexoAberto(false); handleAnexarImagem(e) }} />
                    </label>
                    <label className="flex w-full cursor-pointer items-center rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground transition-colors">
                      Documento
                      <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.odt,.ods,.odp" className="sr-only" onChange={(e) => { setAnexoAberto(false); handleAnexarDocumento(e) }} />
                    </label>
                    <label className="flex w-full cursor-pointer items-center rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground transition-colors">
                      Vídeo
                      <input type="file" accept="video/mp4,video/3gpp" className="sr-only" onChange={(e) => { setAnexoAberto(false); handleAnexarVideo(e) }} />
                    </label>
                  </div>
                )}
              </div>
              <button
                title="Mensagens rápidas"
                aria-label="Mensagens rápidas"
                onClick={() => { setSeletorMRAberto((v) => !v); setTermoBuscaMR("") }}
                className={cn(
                  "h-7 w-7 flex items-center justify-center rounded-md transition-colors",
                  seletorMRAberto
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <Zap className="size-4" />
              </button>
              <button
                title={modoNota ? "Cancelar nota interna" : "Adicionar nota interna"}
                aria-label="Nota interna"
                aria-pressed={modoNota}
                onClick={() => setModoNota((v) => !v)}
                className={cn(
                  "h-7 w-7 flex items-center justify-center rounded-md transition-colors",
                  modoNota
                    ? "bg-aviso-fundo text-aviso"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <StickyNote className="size-4" />
              </button>
            </div>

            <textarea
              ref={inputRef}
              rows={1}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={modoNota ? "Escreva uma nota interna..." : "Digite uma mensagem..."}
              className={cn(
                "flex-1 resize-none text-sm rounded-lg border px-3 py-1.5 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 placeholder:text-muted-foreground max-h-32 leading-relaxed",
                modoNota
                  ? "bg-aviso-fundo border-aviso/30"
                  : "bg-transparent border-input"
              )}
              style={{ fieldSizing: "content" } as React.CSSProperties}
            />

            <div className="flex items-center gap-1 shrink-0 pb-1">
              {gravando && (
                <>
                  <span className="inline-block h-2 w-2 rounded-full bg-destructive animate-pulse shrink-0" />
                  <span className="text-xs tabular-nums text-destructive font-medium">
                    {String(Math.floor(duracaoGravacao / 60)).padStart(2, "0")}:{String(duracaoGravacao % 60).padStart(2, "0")}
                  </span>
                  <button
                    title="Cancelar gravação"
                    onClick={handleCancelarGravacao}
                    className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted transition-colors"
                  >
                    <X className="size-4" />
                  </button>
                </>
              )}
              <button
                // B48-15: o ícone do microfone diz o que faz, na dica e para leitor de tela
                title={gravando ? "Enviar áudio" : "Gravar áudio"}
                aria-label={gravando ? "Enviar áudio" : "Gravar áudio"}
                onClick={gravando ? handlePararGravacao : handleIniciarGravacao}
                disabled={enviandoAudio}
                className={cn(
                  "h-7 w-7 flex items-center justify-center rounded-md transition-colors",
                  gravando
                    ? "bg-destructive text-destructive-foreground"
                    : enviandoAudio
                    ? "text-muted-foreground opacity-40 cursor-not-allowed"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <Mic className="size-4" />
              </button>
              <button
                onClick={enviar}
                disabled={!texto.trim() || enviando}
                className="h-7 w-7 flex items-center justify-center rounded-md bg-primary text-primary-foreground transition-opacity disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary/90"
              >
                <Send className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
