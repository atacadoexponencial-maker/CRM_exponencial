// B65-06 — Som das notificações: quando toca, quando não toca e a chave do Perfil.
// O toque de verdade (o que sai da caixa de som) é o critério manual CA-B65-43.

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useEffect } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const refresh = vi.fn()
vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard", useRouter: () => ({ push: vi.fn(), refresh }) }))

const trocarSomDasNotificacoes = vi.fn<(ligado: boolean) => Promise<{ erro?: string }>>()
vi.mock("@/app/(auth)/perfil/actions", () => ({
  realizarLogout: vi.fn(),
  trocarTema: vi.fn(async () => ({})),
  trocarSomDasNotificacoes: (ligado: boolean) => trocarSomDasNotificacoes(ligado),
}))

const contarNaoLidasDoChat = vi.fn<() => Promise<number>>()
vi.mock("@/app/(auth)/actions", () => ({
  contarNaoLidasDoChat: () => contarNaoLidasDoChat(),
  contarNotificacoesNovas: async () => 1,
  abrirSino: async () => ({ notificacoes: [] }),
  marcarNotificacaoComoLida: async () => ({}),
  marcarTodasComoLidas: async () => ({}),
}))

type Ouvintes = import("@/lib/avisos/canais").OuvintesDeAvisos
let ouvintes: Ouvintes | null = null
vi.mock("@/lib/avisos/canais", () => ({
  ouvirAvisos: (o: Ouvintes) => {
    ouvintes = o
    return () => {}
  },
}))

// O intervalo entre toques é o de verdade; só a caixa de som é falsa
const tocarSomDeAviso = vi.fn()
vi.mock("@/lib/avisos/som", async (original) => ({
  ...(await original<typeof import("@/lib/avisos/som")>()),
  tocarSomDeAviso: () => tocarSomDeAviso(),
}))

import { ProvedorDeAvisos, useAvisos } from "@/components/shared/avisos-em-tempo-real"
import { SidebarNav } from "@/components/shared/sidebar-nav"
import { ChaveDoSom } from "@/app/(auth)/perfil/chave-do-som"
import { criarToque, INTERVALO_ENTRE_TOQUES_MS } from "@/lib/avisos/som"

/** Faz o papel da tela do Chat: diz ao menu qual conversa está aberta. */
function ConversaAberta({ id }: { id: string | null }) {
  const { definirConversaAberta } = useAvisos()
  useEffect(() => definirConversaAberta(id), [id, definirConversaAberta])
  return null
}

function abrirCrm({ somLigado = true, conversaAberta = null as string | null, naoLidas = 0 } = {}) {
  return render(
    <ProvedorDeAvisos workspaceId="ws-1" userId="ana" alcance="atribuidos_e_sem_dono" naoLidasIniciais={naoLidas} somLigado={somLigado}>
      <SidebarNav papel="atendente" nomeUsuario="Ana" email="ana@teste.com" atrasados={0} tema="claro" recolhidoInicial={false} />
      <ConversaAberta id={conversaAberta} />
    </ProvedorDeAvisos>,
  )
}
const chegaMensagem = (conversa: string, direction = "recebida") =>
  act(() => ouvintes!.aoReceberMensagem({ conversation_id: conversa, direction }))
const contadorDoChat = () => screen.getAllByRole("link", { name: /^Chat/ })[0].querySelector("[data-badge]")

let relogio = 0
beforeEach(() => {
  ouvintes = null
  relogio = 1_000_000
  vi.spyOn(Date, "now").mockImplementation(() => relogio)
  tocarSomDeAviso.mockReset()
  contarNaoLidasDoChat.mockReset().mockResolvedValue(0)
  trocarSomDasNotificacoes.mockReset().mockResolvedValue({})
  refresh.mockReset()
})
afterEach(() => vi.restoreAllMocks())

/** Espera a conta do Chat voltar do servidor: é nessa hora que o som da mensagem sai. */
async function contaDoChatVoltou(vezes = 1) {
  await waitFor(() => expect(contarNaoLidasDoChat).toHaveBeenCalledTimes(vezes))
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe("B65-06 — quando o som toca", () => {
  it("CA-B65-35: toca quando chega mensagem de cliente, fora da tela do Chat", async () => {
    abrirCrm()
    expect(tocarSomDeAviso).not.toHaveBeenCalled()
    chegaMensagem("c-1")
    await contaDoChatVoltou()
    expect(tocarSomDeAviso).toHaveBeenCalledTimes(1)
  })

  it("o som da mensagem sai junto com o contador do Chat, e não antes", async () => {
    abrirCrm()
    let responder: (total: number) => void = () => {}
    contarNaoLidasDoChat.mockReturnValue(new Promise<number>((resolve) => (responder = resolve)))
    chegaMensagem("c-1")
    await waitFor(() => expect(contarNaoLidasDoChat).toHaveBeenCalledTimes(1))
    // O servidor ainda não respondeu: nem número, nem som
    expect(contadorDoChat()).toBeNull()
    expect(tocarSomDeAviso).not.toHaveBeenCalled()
    await act(async () => responder(1))
    expect(contadorDoChat()).toHaveTextContent("1")
    expect(tocarSomDeAviso).toHaveBeenCalledTimes(1)
  })

  it("se a conta do Chat falhar, o som da mensagem sai assim mesmo", async () => {
    abrirCrm()
    contarNaoLidasDoChat.mockRejectedValue(new Error("sem rede"))
    chegaMensagem("c-1")
    await contaDoChatVoltou()
    expect(tocarSomDeAviso).toHaveBeenCalledTimes(1)
  })

  it("CA-B65-36: toca quando chega notificação no sino", () => {
    abrirCrm()
    act(() => ouvintes!.aoReceberNotificacao())
    expect(tocarSomDeAviso).toHaveBeenCalledTimes(1)
  })

  it("o número do sino sobe no mesmo instante do som, sem esperar o servidor", () => {
    abrirCrm()
    const sino = () => screen.getAllByRole("button", { name: /^Notificações/ })[0]
    expect(sino()).toHaveAccessibleName("Notificações")
    act(() => ouvintes!.aoReceberNotificacao())
    // Nenhuma espera: som e número já estão aí
    expect(tocarSomDeAviso).toHaveBeenCalledTimes(1)
    expect(sino()).toHaveAccessibleName("Notificações: 1 nova")
  })

  it("CA-B65-37: não toca para a conversa que está aberta", async () => {
    abrirCrm({ conversaAberta: "c-1" })
    chegaMensagem("c-1")
    await contaDoChatVoltou(1)
    expect(tocarSomDeAviso).not.toHaveBeenCalled()
    // Outra conversa, com a primeira ainda aberta, toca
    chegaMensagem("c-2")
    await contaDoChatVoltou(2)
    expect(tocarSomDeAviso).toHaveBeenCalledTimes(1)
  })

  it("CA-B65-38: não toca para mensagem enviada pelo CRM ou pelo celular da empresa", async () => {
    abrirCrm()
    chegaMensagem("c-1", "enviada")
    await contaDoChatVoltou(1)
    relogio += 10_000
    chegaMensagem("c-1", "outbound")
    await contaDoChatVoltou(2)
    expect(tocarSomDeAviso).not.toHaveBeenCalled()
  })

  it("CA-B65-40: cinco mensagens em menos de 3 segundos tocam uma vez só", async () => {
    abrirCrm()
    // Uma a uma, cada qual com a sua conta de volta do servidor
    for (let i = 0; i < 5; i++) {
      chegaMensagem(`c-${i}`)
      await contaDoChatVoltou(i + 1)
      relogio += 500
    }
    expect(tocarSomDeAviso).toHaveBeenCalledTimes(1)
    // Passado o intervalo, a próxima toca de novo
    relogio += INTERVALO_ENTRE_TOQUES_MS
    chegaMensagem("c-9")
    await contaDoChatVoltou(6)
    expect(tocarSomDeAviso).toHaveBeenCalledTimes(2)
  })

  it("mensagem e notificação juntas também tocam uma vez só", async () => {
    abrirCrm()
    chegaMensagem("c-1")
    act(() => ouvintes!.aoReceberNotificacao())
    await contaDoChatVoltou()
    expect(tocarSomDeAviso).toHaveBeenCalledTimes(1)
  })

  it("CA-B65-42: com o som desligado não toca, e o contador do Chat sobe normalmente", async () => {
    abrirCrm({ somLigado: false })
    contarNaoLidasDoChat.mockResolvedValue(1)
    chegaMensagem("c-1")
    act(() => ouvintes!.aoReceberNotificacao())
    await waitFor(() => expect(contadorDoChat()).toHaveTextContent("1"))
    await contaDoChatVoltou()
    expect(tocarSomDeAviso).not.toHaveBeenCalled()
  })

  it("a escolha do Perfil passa a valer sem reabrir os canais", async () => {
    const tela = abrirCrm({ somLigado: true })
    const canais = ouvintes
    tela.rerender(
      <ProvedorDeAvisos workspaceId="ws-1" userId="ana" alcance="atribuidos_e_sem_dono" naoLidasIniciais={0} somLigado={false}>
        <SidebarNav papel="atendente" nomeUsuario="Ana" email="ana@teste.com" atrasados={0} tema="claro" recolhidoInicial={false} />
      </ProvedorDeAvisos>,
    )
    expect(ouvintes).toBe(canais)
    chegaMensagem("c-1")
    await contaDoChatVoltou()
    expect(tocarSomDeAviso).not.toHaveBeenCalled()
  })

  it("o intervalo entre toques conta a partir do último toque", () => {
    const tocar = vi.fn()
    let agora = 0
    const toque = criarToque(tocar, () => agora)
    toque()
    agora = INTERVALO_ENTRE_TOQUES_MS - 1
    toque()
    expect(tocar).toHaveBeenCalledTimes(1)
    agora = INTERVALO_ENTRE_TOQUES_MS
    toque()
    expect(tocar).toHaveBeenCalledTimes(2)
  })
})

describe("B65-06 — a chave do Perfil", () => {
  const chave = () => screen.getByRole("switch", { name: "Som das notificações" })

  it("CA-B65-41: o Perfil mostra \"Som das notificações\", ligada para quem nunca mexeu", () => {
    render(<ChaveDoSom ligadoInicial={true} />)
    expect(screen.getByText("Som das notificações")).toBeInTheDocument()
    expect(chave()).toHaveAttribute("aria-checked", "true")
  })

  it("CA-B65-42: quem desligou vê a chave desligada ao entrar de novo", () => {
    render(<ChaveDoSom ligadoInicial={false} />)
    expect(chave()).toHaveAttribute("aria-checked", "false")
  })

  it("desligar grava no servidor e atualiza o menu", async () => {
    render(<ChaveDoSom ligadoInicial={true} />)
    fireEvent.click(chave())
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(trocarSomDasNotificacoes).toHaveBeenCalledWith(false)
    expect(chave()).toHaveAttribute("aria-checked", "false")
  })

  it("se não der para salvar, a chave volta e a tela avisa", async () => {
    trocarSomDasNotificacoes.mockResolvedValue({ erro: "Não foi possível salvar. Tente novamente." })
    render(<ChaveDoSom ligadoInicial={true} />)
    fireEvent.click(chave())
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível salvar. Tente novamente.")
    expect(chave()).toHaveAttribute("aria-checked", "true")
    expect(refresh).not.toHaveBeenCalled()
  })
})
