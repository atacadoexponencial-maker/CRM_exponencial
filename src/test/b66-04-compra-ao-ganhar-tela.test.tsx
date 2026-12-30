// B66-04 — a janela "Registrar compra" que abre quando o card do funil de Entrada vai
// para Ganho, pela tela. As ações do servidor ficam mockadas: aqui se confere o que a
// pessoa vê e o que a tela pede ao servidor.

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { CompraRecente, VendaDoGanho } from "@/lib/compra-recente"

const moverCard = vi.fn<(...a: unknown[]) => Promise<void>>(async () => {})
const moverParaGanho = vi.fn<(cardId: string, venda: VendaDoGanho) => Promise<{ erro?: string }>>(async () => ({}))
const compraRecenteDoCard = vi.fn<(cardId: string) => Promise<{ compra: CompraRecente | null; atendenteSugeridoId: string | null; erro?: string }>>(
  async () => ({ compra: null, atendenteSugeridoId: "u-ana" })
)
const refresh = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }))
vi.mock("@/app/(auth)/pipeline/actions", () => ({
  moverCard: (...a: unknown[]) => moverCard(...a),
  moverParaGanho: (cardId: string, venda: VendaDoGanho) => moverParaGanho(cardId, venda),
  compraRecenteDoCard: (cardId: string) => compraRecenteDoCard(cardId),
  buscarDadosPainel: vi.fn(async () => ({ historico: [], notas: [] })),
  atribuirAtendente: vi.fn(async () => {}),
  adicionarNota: vi.fn(async () => {}),
  removerCardDoFunil: vi.fn(async () => ({})),
  buscarContatosParaFunil: vi.fn(async () => []),
  adicionarContatoAoFunil: vi.fn(async () => ({})),
  criarNovoLead: vi.fn(async () => ({})),
  criarCardNaEtapa: vi.fn(async () => ({})),
}))
vi.mock("@/app/(auth)/contatos/lixeira/actions", () => ({ resumoExclusaoPorCard: vi.fn(), excluirContatoPorCard: vi.fn() }))
vi.mock("@/app/(auth)/contatos/actions", () => ({
  adicionarTagContato: vi.fn(),
  listarTagsContato: vi.fn(async () => []),
  removerTagContato: vi.fn(),
  registrarCompra: vi.fn(async () => ({})),
  atendenteSugeridoDaCompra: vi.fn(async () => "u-ana"),
}))

import { FunilEntrada } from "@/app/(auth)/pipeline/components/funil-entrada"
import { FunilRecompra } from "@/app/(auth)/pipeline/components/funil-recompra"
import type { CardCliente, CardLead } from "@/app/(auth)/pipeline/etapas-e-tipos"

const CARD: CardLead = {
  id: "k1", contactId: "c-1", contato: { nome: "Loja Março", telefone: "5511988880001" }, etapa: "negociacao", atendente: null,
  tempoNaEtapa: "Hoje", dataEntradaEtapa: "30/12/2026", tempoNoFunil: "Hoje", etiquetas: [], conversaId: null,
}
const ATENDENTES = [{ id: "u-ana", nome: "Ana" }]
const RECENTE: CompraRecente = { id: "compra-1", valor: 1234.5, data: "2026-12-28", origem: "catalogo" }

/** Solta o card na coluna, como o arrastar. */
function soltarNaColuna(coluna: string, card: { id: string; etapa: string } = CARD) {
  const dados: Record<string, string> = { cardId: card.id, deEtapa: card.etapa }
  fireEvent.drop(screen.getByRole("region", { name: coluna }), { dataTransfer: { getData: (chave: string) => dados[chave] ?? "" } })
}

const abrirFunil = () => render(<FunilEntrada cards={[CARD]} papel="gerente" atendentes={ATENDENTES} />)
const janela = () => screen.findByRole("dialog", { name: "Registrar compra" })

beforeEach(() => {
  moverCard.mockClear()
  moverParaGanho.mockReset().mockResolvedValue({})
  compraRecenteDoCard.mockReset().mockResolvedValue({ compra: null, atendenteSugeridoId: "u-ana" })
  refresh.mockClear()
})

describe("B66-04 — registrar a compra ao mover o card para Ganho", () => {
  it("CA-B66-25: soltar o card em Ganho abre 'Registrar compra' e nada é movido ainda", async () => {
    abrirFunil()
    soltarNaColuna("Ganho")

    const dialogo = await janela()
    expect(dialogo.textContent).toContain("Para mover Loja Março para Ganho, registre a compra desta venda.")
    expect(await within(dialogo).findByLabelText("Valor pago (R$)")).toBeTruthy()
    expect(moverCard).not.toHaveBeenCalled()
    expect(moverParaGanho).not.toHaveBeenCalled()
  })

  it("CA-B66-25: escolher Ganho em 'Mover para etapa...', no painel do card, também abre a janela", async () => {
    abrirFunil()
    fireEvent.click(screen.getByText("Loja Março"))
    fireEvent.click(await screen.findByRole("button", { name: /Mover para etapa/ }))
    fireEvent.click(screen.getByRole("button", { name: "Ganho" }))

    expect(await janela()).toBeTruthy()
    expect(moverCard).not.toHaveBeenCalled()
  })

  it("CA-B66-25: as outras etapas, e o funil de Recompra, movem direto, sem janela", async () => {
    const { unmount } = abrirFunil()
    soltarNaColuna("Perdido")
    await waitFor(() => expect(moverCard).toHaveBeenCalledWith("k1", "perdido"))
    expect(screen.queryByRole("dialog", { name: "Registrar compra" })).toBeNull()
    unmount()

    const cliente: CardCliente = { ...CARD, id: "k2", etapa: "onboarding" } as unknown as CardCliente
    render(<FunilRecompra cards={[cliente]} papel="gerente" atendentes={ATENDENTES} />)
    soltarNaColuna("Reposição", cliente)
    await waitFor(() => expect(moverCard).toHaveBeenCalledWith("k2", "reposicao"))
    expect(screen.queryByRole("dialog", { name: "Registrar compra" })).toBeNull()
  })

  it("CA-B66-26: preencher o valor e salvar pede ao servidor o movimento com a compra, e a janela fecha", async () => {
    abrirFunil()
    soltarNaColuna("Ganho")
    const dialogo = await janela()
    fireEvent.change(await within(dialogo).findByLabelText("Valor pago (R$)"), { target: { value: "500" } })
    fireEvent.click(within(dialogo).getByRole("button", { name: "Salvar e mover para Ganho" }))

    await waitFor(() => expect(moverParaGanho).toHaveBeenCalledTimes(1))
    const [cardId, venda] = moverParaGanho.mock.calls[0]
    expect(cardId).toBe("k1")
    // A data vem preenchida com hoje e o atendente sugerido já vem marcado
    expect(venda).toMatchObject({ compra: { valor: "500", atendenteId: "u-ana" } })
    expect((venda as { compra: { data: string } }).compra.data).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Registrar compra" })).toBeNull())
    expect(refresh).toHaveBeenCalled()
    expect(moverCard).not.toHaveBeenCalled()
  })

  it("CA-B66-27: cancelar fecha a janela e não pede nada ao servidor: o card fica onde estava", async () => {
    abrirFunil()
    soltarNaColuna("Ganho")
    const dialogo = await janela()
    fireEvent.click(await within(dialogo).findByRole("button", { name: "Cancelar" }))

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Registrar compra" })).toBeNull())
    expect(moverParaGanho).not.toHaveBeenCalled()
    expect(moverCard).not.toHaveBeenCalled()
    expect(within(screen.getByRole("region", { name: "Negociação" })).getByText("Loja Março")).toBeTruthy()
  })

  it("CA-B66-29: salvar sem valor mostra que o valor é obrigatório e não pede o movimento", async () => {
    abrirFunil()
    soltarNaColuna("Ganho")
    const dialogo = await janela()
    fireEvent.click(await within(dialogo).findByRole("button", { name: "Salvar e mover para Ganho" }))

    expect(await within(dialogo).findByText("Valor é obrigatório")).toBeTruthy()
    expect(moverParaGanho).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog", { name: "Registrar compra" })).toBeTruthy()
  })

  it("CA-B66-29: a recusa do servidor aparece na janela, que continua aberta", async () => {
    moverParaGanho.mockResolvedValue({ erro: "Valor deve ser maior que zero" })
    abrirFunil()
    soltarNaColuna("Ganho")
    const dialogo = await janela()
    fireEvent.change(await within(dialogo).findByLabelText("Valor pago (R$)"), { target: { value: "10" } })
    fireEvent.click(within(dialogo).getByRole("button", { name: "Salvar e mover para Ganho" }))

    expect(await within(dialogo).findByText("Valor deve ser maior que zero")).toBeTruthy()
    expect(refresh).not.toHaveBeenCalled()
  })

  it("CA-B66-30: com compra recente, a janela mostra o valor e 'É esta venda'; confirmar move sem compra nova", async () => {
    compraRecenteDoCard.mockResolvedValue({ compra: RECENTE, atendenteSugeridoId: "u-ana" })
    abrirFunil()
    soltarNaColuna("Ganho")
    const dialogo = await janela()

    expect(await within(dialogo).findByText(/R\$\s1\.234,50 em 28\/12\/2026/)).toBeTruthy()
    expect(dialogo.textContent).toContain("Catálogo")
    expect(within(dialogo).queryByLabelText("Valor pago (R$)")).toBeNull()
    fireEvent.click(within(dialogo).getByRole("button", { name: "É esta venda" }))

    await waitFor(() => expect(moverParaGanho).toHaveBeenCalledWith("k1", { compraId: "compra-1" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Registrar compra" })).toBeNull())
  })

  it("CA-B66-30: sem conseguir conferir as compras, a janela avisa e não abre o formulário; 'Tentar de novo' confere outra vez", async () => {
    compraRecenteDoCard.mockResolvedValueOnce({ compra: null, atendenteSugeridoId: null, erro: "Não foi possível conferir as compras do contato. Tente de novo." })
    compraRecenteDoCard.mockResolvedValueOnce({ compra: RECENTE, atendenteSugeridoId: "u-ana" })
    abrirFunil()
    soltarNaColuna("Ganho")
    const dialogo = await janela()

    expect((await within(dialogo).findByRole("alert")).textContent).toContain("Não foi possível conferir as compras do contato")
    expect(within(dialogo).queryByLabelText("Valor pago (R$)")).toBeNull()
    fireEvent.click(within(dialogo).getByRole("button", { name: "Tentar de novo" }))

    expect(await within(dialogo).findByRole("button", { name: "É esta venda" })).toBeTruthy()
  })

  it("CA-B66-27: enquanto a compra está sendo salva, não dá para cancelar", async () => {
    let concluir: (r: { erro?: string }) => void = () => {}
    moverParaGanho.mockImplementation(() => new Promise((resolve) => { concluir = resolve }))
    abrirFunil()
    soltarNaColuna("Ganho")
    const dialogo = await janela()
    fireEvent.change(await within(dialogo).findByLabelText("Valor pago (R$)"), { target: { value: "500" } })
    fireEvent.click(within(dialogo).getByRole("button", { name: "Salvar e mover para Ganho" }))

    await waitFor(() => expect(within(dialogo).getByRole("button", { name: "Cancelar" })).toBeDisabled())
    concluir({})
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Registrar compra" })).toBeNull())
  })

  it("CA-B66-31: 'Registrar outra compra' troca para o formulário, e salvar manda a compra nova", async () => {
    compraRecenteDoCard.mockResolvedValue({ compra: RECENTE, atendenteSugeridoId: "u-ana" })
    abrirFunil()
    soltarNaColuna("Ganho")
    const dialogo = await janela()
    fireEvent.click(await within(dialogo).findByRole("button", { name: "Registrar outra compra" }))

    fireEvent.change(await within(dialogo).findByLabelText("Valor pago (R$)"), { target: { value: "800" } })
    fireEvent.click(within(dialogo).getByRole("button", { name: "Salvar e mover para Ganho" }))

    await waitFor(() => expect(moverParaGanho).toHaveBeenCalledTimes(1))
    expect(moverParaGanho.mock.calls[0][1]).toMatchObject({ compra: { valor: "800" } })
  })
})
