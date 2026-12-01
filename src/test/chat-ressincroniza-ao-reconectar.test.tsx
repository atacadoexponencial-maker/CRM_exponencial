// Atraso das mensagens na tela (01/12/2026): a mensagem nova só chega à tela pelo
// aviso em tempo real. Se a conexão cai, o aviso desse intervalo se perde e a
// mensagem só aparecia depois de recarregar. Agora, quando o canal volta ou a
// aba volta a ficar visível, a tela relê a conversa aberta e o topo da caixa.
// Cliente Supabase falso; nenhuma rede.

import { act, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Conversa } from "@/app/(auth)/chat/tipos-conversa"
import type { Mensagem } from "@/app/(auth)/chat/tipos-mensagem"

const estados: Array<(estado: string) => void> = []
const canal = {
  on: vi.fn(() => canal),
  subscribe: vi.fn((aoMudar?: (estado: string) => void) => {
    if (aoMudar) estados.push(aoMudar)
    return canal
  }),
}
const supabaseFalso = {
  channel: vi.fn(() => canal),
  removeChannel: vi.fn(),
  auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: "t" } } })) },
  realtime: { setAuth: vi.fn(async () => {}) },
}

const acoes = vi.hoisted(() => ({
  buscarConversa: vi.fn(),
  buscarMensagens: vi.fn(),
  carregarMaisConversas: vi.fn(),
  marcarComoLidas: vi.fn(),
}))

vi.mock("@/integrations/supabase/client", () => ({ createClient: () => supabaseFalso }))
vi.mock("@/app/(auth)/chat/actions", () => acoes)
vi.mock("@/app/(auth)/chat/components/filtros-caixa", () => ({
  FiltrosCaixa: ({ conversas, onConversaClick }: { conversas: Conversa[]; onConversaClick: (id: string) => void }) => (
    <ul>
      {conversas.map((c) => (
        <li key={c.id}>
          <button onClick={() => onConversaClick(c.id)}>{c.contato.nome}</button>
        </li>
      ))}
    </ul>
  ),
}))
vi.mock("@/app/(auth)/chat/components/painel-conversa", () => ({
  PainelConversa: ({ mensagens }: { mensagens: Mensagem[] }) => (
    <ol aria-label="mensagens">
      {mensagens.map((m) => (
        <li key={m.id}>{m.conteudo}</li>
      ))}
    </ol>
  ),
}))
vi.mock("@/app/(auth)/chat/components/painel-contato", () => ({ PainelContato: () => null }))

import { ChatLayout } from "@/app/(auth)/chat/components/chat-layout"
import { mesclarConversasRecentes, mesclarMensagensDoServidor } from "@/app/(auth)/chat/ressincronizar"

function conversa(id: string, nome: string): Conversa {
  return {
    id,
    contato: { nome, telefone: "5511999990000", contactId: `ct-${id}` },
    ultimaMensagem: { texto: "", horario: "" },
    naoLidas: 0,
    status: "em_atendimento",
    etiquetas: [],
    atribuidaA: null,
    dataPrimeiroContato: "2026-12-01",
    canal: { id: null, nome: null, numero: null, recursos: { templates: false, midia: true, marcar_lida: true } },
  }
}

function mensagem(id: string, conteudo: string): Mensagem {
  return { id, conversaId: "c1", tipo: "texto", direcao: "recebida", conteudo, horario: "10:00" } as Mensagem
}

function renderizar() {
  return render(
    <ChatLayout
      conversas={[conversa("c1", "Ana")]}
      papel="admin"
      alcance="todos"
      userId="user-1"
      nomeUsuario="Usuário"
      workspaceId="ws-1"
      atendentes={[]}
      atendentesTransferir={[]}
      etiquetasDisponiveis={[]}
      mensagensRapidas={[]}
    />
  )
}

describe("mesclas da ressincronização", () => {
  it("a lista do servidor manda, e a mensagem enviada que ainda tem id provisório fica no fim", () => {
    const tela = [mensagem("m1", "oi"), mensagem("local-123", "enviando")]
    const servidor = [mensagem("m1", "oi"), mensagem("m2", "chegou durante a queda")]
    expect(mesclarMensagensDoServidor(servidor, tela).map((m) => m.id)).toEqual(["m1", "m2", "local-123"])
  })

  it("o topo relido vem primeiro, e as conversas antigas já carregadas continuam abaixo", () => {
    const tela = [conversa("c1", "Ana"), conversa("c9", "Antiga")]
    const recentes = [conversa("c2", "Nova"), { ...conversa("c1", "Ana"), naoLidas: 3 }]
    const mescla = mesclarConversasRecentes(tela, recentes)
    expect(mescla.map((c) => c.id)).toEqual(["c2", "c1", "c9"])
    expect(mescla[1].naoLidas).toBe(3)
  })
})

describe("a tela relê quando a conexão volta", () => {
  beforeEach(() => {
    estados.length = 0
    vi.clearAllMocks()
    acoes.marcarComoLidas.mockResolvedValue(undefined)
    acoes.carregarMaisConversas.mockResolvedValue([conversa("c2", "Bruno"), conversa("c1", "Ana")])
  })

  it("a primeira entrada no canal não relê; a volta depois de uma queda relê a caixa e a conversa aberta", async () => {
    acoes.buscarMensagens.mockResolvedValueOnce([mensagem("m1", "oi")])
    renderizar()
    await waitFor(() => expect(estados).toHaveLength(1))

    act(() => screen.getByText("Ana").click())
    await screen.findByText("oi")

    act(() => estados[0]("SUBSCRIBED"))
    expect(acoes.carregarMaisConversas).not.toHaveBeenCalled()

    // Queda e volta: a mensagem que chegou durante a queda aparece sem recarregar
    acoes.buscarMensagens.mockResolvedValueOnce([mensagem("m1", "oi"), mensagem("m2", "chegou durante a queda")])
    act(() => estados[0]("CHANNEL_ERROR"))
    act(() => estados[0]("SUBSCRIBED"))

    expect(await screen.findByText("chegou durante a queda")).toBeInTheDocument()
    expect(await screen.findByText("Bruno")).toBeInTheDocument()
    expect(acoes.buscarMensagens).toHaveBeenLastCalledWith("c1")
  })

  it("a aba que volta a ficar visível relê a caixa", async () => {
    renderizar()
    await waitFor(() => expect(estados).toHaveLength(1))

    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })

    expect(await screen.findByText("Bruno")).toBeInTheDocument()
    expect(acoes.carregarMaisConversas).toHaveBeenCalledTimes(1)
  })
})
