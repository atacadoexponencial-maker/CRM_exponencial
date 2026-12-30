// B66-01 — o perfil do contato mostra que ele veio de anúncio do Meta. As actions são
// mockadas; o que o servidor grava está em b66-01-anuncio-de-origem.integration.test.ts.

import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import type { ContatoPerfil } from "@/app/(auth)/contatos/tipos-contato"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }))
vi.mock("@/app/(auth)/contatos/actions", () => ({
  atualizarDadosContato: vi.fn(),
  adicionarTagContato: vi.fn(),
  removerTagContato: vi.fn(),
  atualizarObservacoesContato: vi.fn(),
}))
vi.mock("@/app/(auth)/contatos/lixeira/actions", () => ({
  resumoExclusaoContato: vi.fn(),
  excluirContato: vi.fn(),
  restaurarContato: vi.fn(),
}))

import { PerfilContato } from "@/app/(auth)/contatos/[id]/components/perfil-contato"

const perfil = (anuncioDeOrigem: ContatoPerfil["anuncioDeOrigem"]): ContatoPerfil => ({
  id: "c-1", nome: "Ana Souza", telefone: "5511999998888", classificacao: "lead", tipo: null, cidade: null,
  atendente: null, created_at: "2026-12-20T10:00:00Z", perfilRfv: null,
  icp: null, tags: [], observacoes: "", conversaId: null, cards: [], compras: [], timeline: [],
  anuncioDeOrigem,
})

const abrir = (anuncio: ContatoPerfil["anuncioDeOrigem"]) =>
  render(<PerfilContato contato={perfil(anuncio)} contactId="c-1" naLixeira={null} papel="admin" atendentes={[]} atendenteSugeridoId={null} camposPersonalizados={[]} />)

describe("B66-01 — anúncio de origem no perfil do contato", () => {
  it("CA-B66-16: should mostrar 'Veio de anúncio do Meta' com o título do anúncio e a data", () => {
    abrir({ titulo: "Atacado de moda feminina", data: "28/12/2026" })

    const linha = screen.getByText(/Veio de anúncio do Meta/)
    expect(linha.textContent).toContain("Atacado de moda feminina")
    expect(linha.textContent).toContain("28/12/2026")
  })

  it("CA-B66-16: should mostrar a origem sem título quando a Meta não mandou o título, e nada quando o contato não veio de anúncio", () => {
    const { unmount } = abrir({ titulo: null, data: "28/12/2026" })
    expect(screen.getByText(/Veio de anúncio do Meta/).textContent).toBe("Veio de anúncio do Meta · 28/12/2026")
    unmount()

    abrir(null)
    expect(screen.queryByText(/Veio de anúncio do Meta/)).toBeNull()
  })
})
