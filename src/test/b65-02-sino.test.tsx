// B65-02 — O sino de notificações: número de novas, lista, destaque de não lida,
// "Marcar todas como lidas" e chegada na hora. O que o banco guarda e quem pode ler é
// conferido no teste de integração.

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Notificacao } from "@/lib/notificacoes/tipos"

const push = vi.fn()
vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard", useRouter: () => ({ push, refresh: vi.fn() }) }))
vi.mock("@/app/(auth)/perfil/actions", () => ({ realizarLogout: vi.fn(), trocarTema: vi.fn(async () => ({})) }))

const acoes = {
  contarNaoLidasDoChat: vi.fn(async () => 0),
  contarNotificacoesNovas: vi.fn(async () => 0),
  abrirSino: vi.fn(async (): Promise<{ notificacoes: Notificacao[] }> => ({ notificacoes: [] })),
  marcarNotificacaoComoLida: vi.fn(async (_id: string): Promise<{ erro?: string }> => ({})),
  marcarTodasComoLidas: vi.fn(async (): Promise<{ erro?: string }> => ({})),
}
vi.mock("@/app/(auth)/actions", () => ({
  contarNaoLidasDoChat: () => acoes.contarNaoLidasDoChat(),
  contarNotificacoesNovas: () => acoes.contarNotificacoesNovas(),
  abrirSino: () => acoes.abrirSino(),
  marcarNotificacaoComoLida: (id: string) => acoes.marcarNotificacaoComoLida(id),
  marcarTodasComoLidas: () => acoes.marcarTodasComoLidas(),
}))

type Ouvintes = import("@/lib/avisos/canais").OuvintesDeAvisos
let ouvintes: Ouvintes | null = null
vi.mock("@/lib/avisos/canais", () => ({
  ouvirAvisos: (o: Ouvintes) => {
    ouvintes = o
    return () => {}
  },
}))

import { ProvedorDeAvisos } from "@/components/shared/avisos-em-tempo-real"
import { SidebarNav } from "@/components/shared/sidebar-nav"
import { SinoDeNotificacoes } from "@/components/shared/sino-de-notificacoes"

const agora = Date.now()
const notificacao = (n: number, extra: Partial<Notificacao> = {}): Notificacao => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  tipo: "pedido_novo",
  titulo: "Novo pedido",
  detalhe: `Pedido nº ${n} · Cliente ${n} · R$ ${n}0,00`,
  link: `/catalogo/pedidos?pedido=${n}`,
  criadaEm: new Date(agora - n * 60_000).toISOString(),
  lida: false,
  ...extra,
})

function abrirTela(novas: number) {
  return render(
    <ProvedorDeAvisos workspaceId="ws-1" userId="ana" alcance="atribuidos" naoLidasIniciais={0} novasNoSinoIniciais={novas}>
      <SinoDeNotificacoes />
    </ProvedorDeAvisos>,
  )
}

const sino = () => screen.getByRole("button", { name: /^Notificações/ })
const numeroDoSino = () => sino().querySelector("[data-novas]")
const linhas = () => within(screen.getByRole("list", { name: "Lista de notificações" })).getAllByRole("button")

beforeEach(() => {
  ouvintes = null
  push.mockReset()
  for (const acao of Object.values(acoes)) acao.mockClear()
  acoes.abrirSino.mockResolvedValue({ notificacoes: [] })
  acoes.contarNotificacoesNovas.mockResolvedValue(0)
  acoes.marcarNotificacaoComoLida.mockResolvedValue({})
  acoes.marcarTodasComoLidas.mockResolvedValue({})
})

describe("B65-02 — sino de notificações", () => {
  it.each(["admin", "gerente", "atendente"] as const)("o sino aparece no menu do %s", (papel) => {
    render(<SidebarNav papel={papel} nomeUsuario="Ana" email="ana@teste.com" atrasados={0} tema="claro" />)
    expect(screen.getAllByRole("button", { name: /^Notificações/ }).length).toBeGreaterThan(0)
  })

  it("CA-B65-11: o sino aparece para todos os cargos, no alto do menu", () => {
    for (const papel of ["admin", "gerente", "atendente"] as const) {
      const { unmount, container } = render(
        <SidebarNav papel={papel} nomeUsuario="Ana" email="ana@teste.com" atrasados={0} tema="claro" />,
      )
      // No menu do computador, o sino vem antes da lista de telas
      const menuDoComputador = container.querySelector("aside")!
      const doMenu = within(menuDoComputador).getByRole("button", { name: /^Notificações/ })
      const telas = within(menuDoComputador).getByRole("navigation", { name: "Menu principal" })
      expect(doMenu.compareDocumentPosition(telas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      unmount()
    }
  })

  it("CA-B65-11: com o menu recolhido, o sino continua lá", () => {
    const { container } = render(
      <SidebarNav papel="atendente" nomeUsuario="Ana" email="ana@teste.com" atrasados={0} tema="claro" recolhidoInicial />,
    )
    expect(within(container.querySelector("aside")!).getByRole("button", { name: /^Notificações/ })).toBeInTheDocument()
  })

  it("CA-B65-12: o sino mostra quantas notificações são novas", () => {
    abrirTela(2)
    expect(numeroDoSino()).toHaveTextContent("2")
    expect(sino()).toHaveAccessibleName("Notificações: 2 novas")
  })

  it("CA-B65-12: sem novas, o sino não mostra número; acima de nove, mostra 9+", () => {
    const { unmount } = abrirTela(0)
    expect(numeroDoSino()).toBeNull()
    unmount()
    abrirTela(14)
    expect(numeroDoSino()).toHaveTextContent("9+")
  })

  it("CA-B65-13: abrir o sino mostra a lista e zera o contador", async () => {
    acoes.abrirSino.mockResolvedValue({ notificacoes: [notificacao(1), notificacao(2), notificacao(3, { lida: true })] })
    abrirTela(2)
    fireEvent.click(sino())
    await waitFor(() => expect(linhas()).toHaveLength(3))
    // As duas novas em destaque, no alto; a antiga, já lida, sem destaque
    expect(linhas().map((l) => l.getAttribute("data-lida"))).toEqual(["nao", "nao", "sim"])
    expect(numeroDoSino()).toBeNull()
    expect(acoes.abrirSino).toHaveBeenCalledTimes(1)
  })

  it("CA-B65-14: clicar na notificação leva ao item e tira o destaque", async () => {
    acoes.abrirSino.mockResolvedValue({ notificacoes: [notificacao(42)] })
    abrirTela(1)
    fireEvent.click(sino())
    await waitFor(() => expect(linhas()).toHaveLength(1))
    fireEvent.click(linhas()[0])
    expect(push).toHaveBeenCalledWith("/catalogo/pedidos?pedido=42")
    expect(acoes.marcarNotificacaoComoLida).toHaveBeenCalledWith(notificacao(42).id)
    // Ao abrir de novo, o servidor já entrega a linha como lida
    acoes.abrirSino.mockResolvedValue({ notificacoes: [notificacao(42, { lida: true })] })
    fireEvent.click(sino())
    await waitFor(() => expect(linhas()[0]).toHaveAttribute("data-lida", "sim"))
  })

  it("CA-B65-15: Marcar todas como lidas tira o destaque de todas", async () => {
    acoes.abrirSino.mockResolvedValue({ notificacoes: [notificacao(1), notificacao(2), notificacao(3)] })
    abrirTela(3)
    fireEvent.click(sino())
    await waitFor(() => expect(linhas()).toHaveLength(3))
    fireEvent.click(screen.getByRole("button", { name: "Marcar todas como lidas" }))
    expect(acoes.marcarTodasComoLidas).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(linhas().every((l) => l.getAttribute("data-lida") === "sim")).toBe(true))
    expect(screen.getByRole("button", { name: "Marcar todas como lidas" })).toBeDisabled()
  })

  it("se o servidor recusar o marcar todas, o destaque volta e a tela avisa", async () => {
    acoes.abrirSino.mockResolvedValue({ notificacoes: [notificacao(1)] })
    acoes.marcarTodasComoLidas.mockResolvedValue({ erro: "Não foi possível marcar as notificações como lidas." })
    abrirTela(1)
    fireEvent.click(sino())
    await waitFor(() => expect(linhas()).toHaveLength(1))
    fireEvent.click(screen.getByRole("button", { name: "Marcar todas como lidas" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível marcar as notificações como lidas.")
    expect(linhas()[0]).toHaveAttribute("data-lida", "nao")
  })

  it("CA-B65-16: sem notificação, a lista diz que está vazia", async () => {
    abrirTela(0)
    fireEvent.click(sino())
    expect(await screen.findByText("Nenhuma notificação por aqui.")).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: "Lista de notificações" })).toBeNull()
  })

  it("CA-B65-17: a notificação chega na hora", async () => {
    abrirTela(0)
    expect(numeroDoSino()).toBeNull()
    acoes.contarNotificacoesNovas.mockResolvedValue(1)
    act(() => ouvintes!.aoReceberNotificacao())
    await waitFor(() => expect(numeroDoSino()).toHaveTextContent("1"))
  })

  it("CA-B65-17: com a lista aberta, a notificação que chega aparece no alto", async () => {
    acoes.abrirSino.mockResolvedValue({ notificacoes: [notificacao(5)] })
    abrirTela(1)
    fireEvent.click(sino())
    await waitFor(() => expect(linhas()).toHaveLength(1))
    acoes.abrirSino.mockResolvedValue({ notificacoes: [notificacao(1, { titulo: "Número desconectado", tipo: "numero_desconectado" }), notificacao(5)] })
    act(() => ouvintes!.aoReceberNotificacao())
    await waitFor(() => expect(linhas()).toHaveLength(2))
    expect(linhas()[0]).toHaveTextContent("Número desconectado")
  })

  it("CA-B65-18: a lista mostra o que o servidor entrega, da mais nova para a mais antiga", async () => {
    const trinta = Array.from({ length: 30 }, (_, i) => notificacao(i + 1))
    acoes.abrirSino.mockResolvedValue({ notificacoes: trinta })
    abrirTela(30)
    fireEvent.click(sino())
    await waitFor(() => expect(linhas()).toHaveLength(30))
    expect(linhas()[0]).toHaveTextContent("Pedido nº 1 ")
    expect(linhas()[29]).toHaveTextContent("Pedido nº 30 ")
  })

  it("cada linha mostra o título, o detalhe e há quanto tempo chegou", async () => {
    acoes.abrirSino.mockResolvedValue({ notificacoes: [notificacao(5)] })
    abrirTela(1)
    fireEvent.click(sino())
    await waitFor(() => expect(linhas()).toHaveLength(1))
    expect(linhas()[0]).toHaveTextContent("Novo pedido")
    expect(linhas()[0]).toHaveTextContent("Pedido nº 5 · Cliente 5 · R$ 50,00")
    expect(linhas()[0]).toHaveTextContent("há 5 min")
  })

  it("Esc fecha a lista", async () => {
    abrirTela(0)
    fireEvent.click(sino())
    expect(await screen.findByText("Nenhuma notificação por aqui.")).toBeInTheDocument()
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" })
    await waitFor(() => expect(screen.queryByText("Nenhuma notificação por aqui.")).toBeNull())
  })
})
