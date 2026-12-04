// B64-03 — Central de ajuda pública, com layout próprio, fora do CRM.

import { fireEvent, render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  usePathname: () => "/pipeline",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND")
  },
}))
vi.mock("@/app/(auth)/perfil/actions", () => ({ realizarLogout: vi.fn(), trocarTema: vi.fn(async () => ({})) }))

import LayoutDaCentralDeAjuda from "@/app/ajuda/layout"
import CentralDeAjudaPage from "@/app/ajuda/page"
import ArtigoDeAjudaPage from "@/app/ajuda/[artigo]/page"
import { SidebarNav } from "@/components/shared/sidebar-nav"

function conferirMoldura() {
  const cabecalho = screen.getByRole("banner")
  expect(cabecalho.querySelector("img[alt='crmatacado exp']")).not.toBeNull()
  const inicio = within(cabecalho).getByRole("link", { name: /Central de ajuda/ })
  expect(inicio).toHaveAttribute("href", "/ajuda")
  expect(inicio).toHaveTextContent("Central de ajuda")
  expect(within(cabecalho).getByRole("link", { name: "Ir para o CRM" })).toHaveAttribute("href", "/dashboard")

  const rodape = screen.getByRole("contentinfo")
  expect(within(rodape).getByRole("link", { name: "Política de privacidade" })).toHaveAttribute("href", "/politica-de-privacidade")
  expect(within(rodape).getByRole("link", { name: "Termos de serviço" })).toHaveAttribute("href", "/termos-de-servico")

  // Nada do CRM em volta: sem o menu principal, sem o menu do usuário.
  expect(screen.queryByRole("navigation", { name: "Menu principal" })).not.toBeInTheDocument()
  expect(screen.queryByLabelText("Menu do usuário")).not.toBeInTheDocument()
  for (const item of ["Dashboard", "Pipeline", "Chat", "Contatos"]) {
    expect(screen.queryByRole("link", { name: item })).not.toBeInTheDocument()
  }
  // Sempre clara, como as outras páginas públicas.
  expect(cabecalho.closest("[data-tema='claro']")).not.toBeNull()
}

describe("B64-03 — Central de ajuda pública", () => {
  it("CA-B64-20: should mostrar o cabeçalho e o rodapé próprios, sem o menu do CRM, na página inicial", () => {
    render(
      <LayoutDaCentralDeAjuda>
        <CentralDeAjudaPage />
      </LayoutDaCentralDeAjuda>
    )
    conferirMoldura()
    // O conteúdo da central está dentro da moldura.
    expect(within(screen.getByRole("main")).getByRole("heading", { level: 1, name: "Central de ajuda" })).toBeInTheDocument()
    expect(within(screen.getByRole("main")).getByRole("searchbox", { name: "Buscar na ajuda" })).toBeInTheDocument()
  })

  it("CA-B64-20: should mostrar o mesmo cabeçalho e rodapé dentro de um artigo", async () => {
    render(<LayoutDaCentralDeAjuda>{await ArtigoDeAjudaPage({ params: Promise.resolve({ artigo: "responder-conversa" }) })}</LayoutDaCentralDeAjuda>)
    conferirMoldura()
    expect(within(screen.getByRole("main")).getByRole("heading", { level: 1, name: "Como responder uma conversa" })).toBeInTheDocument()
  })

  it("CA-B64-21: should abrir a central em outra aba pelo item do menu do CRM, sem tirar o usuário da tela em que está", () => {
    const { container } = render(<SidebarNav papel="atendente" nomeUsuario="Ana Mendes" email="ana@exemplo.com" atrasados={0} />)
    const menu = within(container.querySelector("aside") as HTMLElement)
    const item = menu.getByRole("link", { name: "Central de ajuda" })
    expect(item).toHaveAttribute("href", "/ajuda")
    expect(item).toHaveAttribute("target", "_blank")
    // A tela atual do CRM continua sendo a marcada no menu; a central não vira "página atual".
    expect(item).not.toHaveAttribute("aria-current")
    expect(menu.getByRole("link", { name: "Pipeline" })).toHaveAttribute("aria-current", "page")
    // Os outros itens do menu continuam abrindo na mesma aba.
    expect(menu.getByRole("link", { name: "Chat" })).not.toHaveAttribute("target")

    // No menu do celular, o mesmo.
    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }))
    for (const link of screen.getAllByRole("link", { name: "Central de ajuda" })) expect(link).toHaveAttribute("target", "_blank")
  })
})
