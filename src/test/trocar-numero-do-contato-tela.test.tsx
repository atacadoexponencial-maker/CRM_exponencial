// 02/12/2026: o gerente troca o número do contato pelo perfil, com aviso antes de
// salvar; o atendente não vê o botão. A action é mockada: aqui se confere a tela.

import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ContatoPerfil } from "@/app/(auth)/contatos/tipos-contato"

const alterar = vi.fn<(...a: unknown[]) => Promise<{ erro?: string; telefone?: string }>>(async () => ({ telefone: "5521988887777" }))
const refresh = vi.fn()

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }))
vi.mock("@/app/(auth)/contatos/actions", () => ({
  atualizarDadosContato: vi.fn(async () => ({})),
  alterarTelefoneContato: (...a: unknown[]) => alterar(...a),
  adicionarTagContato: vi.fn(async () => ({})),
  removerTagContato: vi.fn(async () => ({})),
  atualizarObservacoesContato: vi.fn(async () => ({})),
}))
vi.mock("@/app/(auth)/contatos/lixeira/actions", () => ({
  resumoExclusaoContato: vi.fn(),
  excluirContato: vi.fn(),
  restaurarContato: vi.fn(),
}))

import { PerfilContato } from "@/app/(auth)/contatos/[id]/components/perfil-contato"

const PERFIL: ContatoPerfil = {
  id: "c-1", nome: "5511999998888", telefone: "5511999998888", classificacao: "lead", tipo: null, cidade: null,
  uf: null, atendente: null, created_at: "2026-10-20T00:00:00Z", icp: null, fotoUrl: null, tags: [],
  observacoes: "", conversaId: null, cards: [], compras: [], timeline: [],
}

beforeEach(() => {
  alterar.mockClear()
  refresh.mockClear()
})

describe("trocar o número do contato", () => {
  it("o atendente não vê o botão", () => {
    render(<PerfilContato contato={PERFIL} papel="atendente" />)
    expect(screen.queryByRole("button", { name: "Trocar número" })).toBeNull()
  })

  it("o gerente vê o aviso antes de salvar e a troca vai para a action", async () => {
    render(<PerfilContato contato={PERFIL} papel="gerente" />)
    fireEvent.click(screen.getByRole("button", { name: "Trocar número" }))

    const aviso = await screen.findByTestId("aviso-trocar-numero")
    expect(aviso.textContent).toContain("As próximas mensagens do CRM vão para o número novo.")
    expect(aviso.textContent).toContain("O que o cliente mandar do número antigo cria outro contato.")

    fireEvent.change(screen.getByLabelText("Número novo, com DDD"), { target: { value: "(21) 98888-7777" } })
    // o último "Trocar número" é o do diálogo (o primeiro é o da linha WhatsApp)
    fireEvent.click(screen.getAllByRole("button", { name: "Trocar número" }).at(-1)!)

    await waitFor(() => expect(alterar).toHaveBeenCalledWith("c-1", "(21) 98888-7777"))
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })

  it("o erro da action aparece e o diálogo fica aberto", async () => {
    alterar.mockResolvedValueOnce({ erro: "Esse número já é de outro contato desta empresa." })
    render(<PerfilContato contato={PERFIL} papel="admin" />)
    fireEvent.click(screen.getByRole("button", { name: "Trocar número" }))
    fireEvent.change(await screen.findByLabelText("Número novo, com DDD"), { target: { value: "21988887777" } })
    fireEvent.click(screen.getAllByRole("button", { name: "Trocar número" }).at(-1)!)

    expect(await screen.findByText("Esse número já é de outro contato desta empresa.")).toBeTruthy()
    expect(refresh).not.toHaveBeenCalled()
  })
})
