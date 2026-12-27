// B65-01 — Contador de conversas não lidas na frente de "Chat", em qualquer tela.
// A conta é do servidor (conferida no teste de integração); aqui se confere o que o menu
// mostra e quando ele pergunta de novo.

import { act, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard", useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }))
vi.mock("@/app/(auth)/perfil/actions", () => ({ realizarLogout: vi.fn(), trocarTema: vi.fn(async () => ({})) }))

const contarNaoLidasDoChat = vi.fn<() => Promise<number>>()
vi.mock("@/app/(auth)/actions", () => ({
  contarNaoLidasDoChat: () => contarNaoLidasDoChat(),
  contarNotificacoesNovas: async () => 0,
  abrirSino: async () => ({ notificacoes: [] }),
  marcarNotificacaoComoLida: async () => ({}),
  marcarTodasComoLidas: async () => ({}),
}))

type Ouvintes = import("@/lib/avisos/canais").OuvintesDeAvisos
let ouvintes: Ouvintes | null = null
const sair = vi.fn()
vi.mock("@/lib/avisos/canais", () => ({
  ouvirAvisos: (o: Ouvintes) => {
    ouvintes = o
    return sair
  },
}))

import { ProvedorDeAvisos } from "@/components/shared/avisos-em-tempo-real"
import { SidebarNav } from "@/components/shared/sidebar-nav"

function abrirDashboard(naoLidas: number, recolhido = false) {
  return render(
    <ProvedorDeAvisos workspaceId="ws-1" userId="ana" alcance="atribuidos_e_sem_dono" naoLidasIniciais={naoLidas}>
      <SidebarNav papel="atendente" nomeUsuario="Ana" email="ana@teste.com" atrasados={0} tema="claro" recolhidoInicial={recolhido} />
    </ProvedorDeAvisos>,
  )
}

/** O item "Chat" do menu do computador (o do celular fica fechado). */
const itemChat = () => screen.getAllByRole("link", { name: /^Chat/ })[0]
const contador = () => itemChat().querySelector("[data-badge]")

beforeEach(() => {
  ouvintes = null
  contarNaoLidasDoChat.mockReset()
  sair.mockReset()
})

describe("B65-01 — contador de não lidas na frente de Chat", () => {
  it("CA-B65-01: o menu mostra quantas conversas estão não lidas", () => {
    abrirDashboard(3)
    expect(contador()).toHaveTextContent("3")
    expect(ouvintes).toMatchObject({ workspaceId: "ws-1", userId: "ana", alcance: "atribuidos_e_sem_dono" })
  })

  it("CA-B65-02: sem conversa não lida, não aparece número nem ponto", () => {
    abrirDashboard(0)
    expect(contador()).toBeNull()
    expect(itemChat()).toHaveTextContent(/^Chat$/)
  })

  it("CA-B65-03: acima de nove, o contador mostra 9+", () => {
    abrirDashboard(12)
    expect(contador()).toHaveTextContent("9+")
  })

  it("CA-B65-04: o contador sobe na hora, fora da tela do Chat", async () => {
    abrirDashboard(1)
    expect(contador()).toHaveTextContent("1")
    contarNaoLidasDoChat.mockResolvedValue(2)
    act(() => ouvintes!.aoReceberMensagem({ conversation_id: "c-2", direction: "inbound" }))
    await waitFor(() => expect(contador()).toHaveTextContent("2"))
    expect(contarNaoLidasDoChat).toHaveBeenCalledTimes(1)
  })

  it("CA-B65-05: mensagem na mesma conversa não soma de novo", async () => {
    abrirDashboard(1)
    // O servidor conta conversas: a mesma conversa com mais uma mensagem continua valendo 1
    contarNaoLidasDoChat.mockResolvedValue(1)
    act(() => ouvintes!.aoReceberMensagem({ conversation_id: "c-1", direction: "inbound" }))
    await waitFor(() => expect(contarNaoLidasDoChat).toHaveBeenCalledTimes(1))
    expect(contador()).toHaveTextContent("1")
  })

  it("CA-B65-06: o contador desce quando a conversa é aberta", async () => {
    abrirDashboard(2)
    contarNaoLidasDoChat.mockResolvedValue(1)
    // Abrir a conversa zera as não lidas dela: a conversa muda e o menu pergunta de novo
    act(() => ouvintes!.aoMudarConversa())
    await waitFor(() => expect(contador()).toHaveTextContent("1"))
  })

  it("CA-B65-10: com o menu recolhido, aparece o ponto", () => {
    abrirDashboard(2, true)
    const ponto = contador()
    expect(ponto).not.toBeNull()
    expect(ponto).toHaveTextContent("")
    expect(ponto).toHaveAttribute("data-badge", "2")
  })

  it("várias mudanças seguidas viram uma pergunta só ao servidor", async () => {
    abrirDashboard(1)
    contarNaoLidasDoChat.mockResolvedValue(4)
    act(() => {
      ouvintes!.aoMudarConversa()
      ouvintes!.aoReceberMensagem({ conversation_id: "c-3", direction: "inbound" })
      ouvintes!.aoMudarConversa()
    })
    await waitFor(() => expect(contador()).toHaveTextContent("4"))
    expect(contarNaoLidasDoChat).toHaveBeenCalledTimes(1)
  })

  it("depois de a conexão voltar, o menu pergunta de novo", async () => {
    abrirDashboard(1)
    contarNaoLidasDoChat.mockResolvedValue(3)
    act(() => ouvintes!.aoReconectar())
    await waitFor(() => expect(contador()).toHaveTextContent("3"))
  })

  it("ao sair da área logada, a escuta é encerrada", () => {
    const { unmount } = abrirDashboard(1)
    unmount()
    expect(sair).toHaveBeenCalledTimes(1)
  })
})
