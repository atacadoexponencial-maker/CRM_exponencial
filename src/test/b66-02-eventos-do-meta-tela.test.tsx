// B66-02 — o que a tela de WhatsApp mostra dos eventos do Meta. As actions são mockadas;
// a regra está em b66-02-eventos-do-meta.integration.test.ts.

import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const ligar = vi.fn()
const desligar = vi.fn()
const refresh = vi.fn()

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }))
vi.mock("@/app/(auth)/configuracoes/whatsapp/actions", () => ({
  ligarEventosDoMeta: (...a: unknown[]) => ligar(...a),
  desligarEventosDoMeta: (...a: unknown[]) => desligar(...a),
}))

import { EventosDoMeta } from "@/app/(auth)/configuracoes/whatsapp/eventos-do-meta"
import { CartaoNumero } from "@/app/(auth)/configuracoes/whatsapp/canal-direto/cartao-numero"

beforeEach(() => {
  ligar.mockReset()
  desligar.mockReset()
  refresh.mockReset()
})

const FRASE_DO_QR_CODE = "Conversões ao Meta funcionam só em número da API Oficial"

describe("B66-02 — eventos do Meta na tela de WhatsApp", () => {
  it("CA-B66-17: should mostrar 'desligados' com o botão de ligar e, depois de ligar, 'ligados' com o de desligar", async () => {
    ligar.mockResolvedValue({})
    const { rerender } = render(<EventosDoMeta conexaoId="cx-1" ligados={false} />)
    expect(screen.getByText("desligados")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Ligar eventos do Meta" }))

    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(ligar).toHaveBeenCalledWith("cx-1")

    // A página recarrega com o estado que o servidor gravou
    rerender(<EventosDoMeta conexaoId="cx-1" ligados />)
    expect(screen.getByText("ligados")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Desligar eventos do Meta" })).toBeTruthy()
  })

  it("CA-B66-18: should mostrar a mensagem do servidor e continuar 'desligados' quando ligar falha", async () => {
    ligar.mockResolvedValue({ erro: "A conexão deste número não tem permissão para eventos. Reconecte o número" })
    render(<EventosDoMeta conexaoId="cx-1" ligados={false} />)

    fireEvent.click(screen.getByRole("button", { name: "Ligar eventos do Meta" }))

    expect(await screen.findByText("A conexão deste número não tem permissão para eventos. Reconecte o número")).toBeTruthy()
    expect(screen.getByText("desligados")).toBeTruthy()
    expect(refresh).not.toHaveBeenCalled()
  })

  it("CA-B66-20: should mostrar no cartão do número do QR Code a frase da API Oficial, sem botão de eventos", () => {
    render(
      <CartaoNumero numero={{ id: "cx-2", canal: "gateway", phone_number: "5511999990000", display_name: "Loja", state: "connected", state_reason: null }} />
    )

    expect(screen.getByText(FRASE_DO_QR_CODE)).toBeTruthy()
    expect(screen.queryByRole("button", { name: /eventos do Meta/i })).toBeNull()
  })

  it("CA-B66-20: should deixar o cartão do número da API Oficial sem a frase do QR Code", () => {
    render(
      <CartaoNumero numero={{ id: "cx-3", canal: "meta", phone_number: "5511999990001", display_name: "Loja", state: "connected", state_reason: null }} />
    )

    expect(screen.queryByText(FRASE_DO_QR_CODE)).toBeNull()
  })
})
