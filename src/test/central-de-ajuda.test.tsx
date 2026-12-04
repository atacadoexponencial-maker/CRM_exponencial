// B64-01 — Central de ajuda: link no menu, página inicial com busca e página do artigo.
// (B64-03: a central é pública e fica em src/app/ajuda; os testes do layout público estão em central-de-ajuda-publica.test.tsx.)

import { fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const estado = vi.hoisted(() => ({ pathname: "/pipeline" }))

vi.mock("next/navigation", () => ({
  usePathname: () => estado.pathname,
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND")
  },
}))
vi.mock("@/app/(auth)/perfil/actions", () => ({ realizarLogout: vi.fn(), trocarTema: vi.fn(async () => ({})) }))

import { SidebarNav } from "@/components/shared/sidebar-nav"
import { COOKIE_MENU_RECOLHIDO } from "@/lib/preferencias-layout"
import CentralDeAjudaPage from "@/app/ajuda/page"
import ArtigoDeAjudaPage from "@/app/ajuda/[artigo]/page"
import ArtigoNaoEncontrado from "@/app/ajuda/[artigo]/not-found"
import { ARTIGOS_DE_AJUDA, TEMAS_DE_AJUDA } from "@/lib/ajuda/conteudo"

const TEMAS_DA_SPEC: Record<string, string[]> = {
  "Primeiros passos": ["Conhecendo o CRM: o que é cada item do menu", "Seu perfil: nome, senha e tema claro ou escuro"],
  "Conectar o WhatsApp": [
    "Os dois tipos de conexão: API Oficial e Canal direto",
    "Como conectar o número pela API Oficial da Meta",
    "Como conectar o número pelo Canal direto (QR Code)",
    "Desconectar, reconectar ou remover um número",
  ],
  "Atendimento no WhatsApp (Chat)": [
    "Como responder uma conversa",
    "Como enviar foto, áudio e arquivo",
    "Como usar mensagens rápidas",
    "Como usar etiquetas",
  ],
  "Leads no funil (Pipeline)": [
    "Entendendo o funil e as etapas",
    "Como mover um lead de etapa",
    "Como agendar um lembrete para um lead",
  ],
  Contatos: ["Como encontrar um contato", "Como cadastrar e editar um contato"],
  "Rotina: Agenda, Alertas e Dashboard": ["Como usar a Agenda", "Como usar a Central de Alertas", "Como ler o Dashboard"],
  "Campanhas e automações": ["Como criar uma campanha", "Como criar uma automação"],
  "Equipe e ajustes": ["Como adicionar usuários e escolher o papel", "Como criar etiquetas e mensagens rápidas"],
}

function menu(papel: "admin" | "gerente" | "atendente", recolhido = false) {
  return render(
    <SidebarNav papel={papel} nomeUsuario="Ana Mendes" email="ana@exemplo.com" atrasados={0} recolhidoInicial={recolhido} />
  )
}

/** O menu fixo do computador (o do celular só existe com o menu aberto). */
function menuFixo(container: HTMLElement) {
  return within(container.querySelector("aside") as HTMLElement)
}

async function abrirArtigo(slug: string) {
  return render(await ArtigoDeAjudaPage({ params: Promise.resolve({ artigo: slug }) }))
}

const titulosNaTela = () => screen.queryAllByRole("link").map((l) => l.textContent)

beforeEach(() => {
  estado.pathname = "/pipeline"
  document.cookie = `${COOKIE_MENU_RECOLHIDO}=; max-age=0; path=/`
})

describe("B64-01 — Entrada para a central (menu do CRM)", () => {
  it("CA-B64-01: should mostrar o link \"Central de ajuda\" no menu para Admin, Gerente e Atendente, levando à central", () => {
    for (const papel of ["admin", "gerente", "atendente"] as const) {
      const { container, unmount } = menu(papel)
      const link = menuFixo(container).getByRole("link", { name: "Central de ajuda" })
      expect(link).toHaveAttribute("href", "/ajuda")
      expect(link).toHaveTextContent("Central de ajuda")
      unmount()
    }
  })

  it("CA-B64-01: should mostrar o link também no menu do celular", () => {
    menu("atendente")
    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }))
    const links = screen.getAllByRole("link", { name: "Central de ajuda" })
    expect(links).toHaveLength(2) // o do menu fixo e o do menu aberto no celular
    for (const link of links) expect(link).toHaveAttribute("href", "/ajuda")
  })

  it("CA-B64-02: should manter o item só com o ícone, com nome e destino, quando o menu está recolhido", () => {
    const { container } = menu("atendente", true)
    const link = menuFixo(container).getByRole("link", { name: "Central de ajuda" })
    expect(link).toHaveAttribute("href", "/ajuda")
    expect(link).toHaveAttribute("title", "Central de ajuda")
    expect(link).not.toHaveTextContent("Central de ajuda")
    expect(link.querySelector("svg")).not.toBeNull()
  })
})

describe("B64-01 — Página inicial da central", () => {
  it("CA-B64-04: should mostrar os temas com a descrição e o título, o resumo e o link de cada artigo", () => {
    render(<CentralDeAjudaPage />)
    expect(screen.getByRole("heading", { level: 1, name: "Central de ajuda" })).toBeInTheDocument()

    const temas = screen.getAllByRole("region")
    expect(temas.map((t) => within(t).getByRole("heading", { level: 2 }).textContent)).toEqual(Object.keys(TEMAS_DA_SPEC))

    for (const regiao of temas) {
      const nome = within(regiao).getByRole("heading", { level: 2 }).textContent!
      const tema = TEMAS_DE_AJUDA.find((t) => t.nome === nome)!
      expect(within(regiao).getByText(tema.descricao)).toBeInTheDocument()
      expect(within(regiao).getAllByRole("link").map((l) => l.textContent)).toEqual(TEMAS_DA_SPEC[nome])
      for (const titulo of TEMAS_DA_SPEC[nome]) {
        const artigo = ARTIGOS_DE_AJUDA.find((a) => a.titulo === titulo)!
        expect(within(regiao).getByRole("link", { name: titulo })).toHaveAttribute("href", `/ajuda/${artigo.slug}`)
        expect(within(regiao).getByText(artigo.resumo)).toBeInTheDocument()
      }
    }
  })

  it("CA-B64-05: should mostrar só os artigos que têm a palavra buscada", () => {
    render(<CentralDeAjudaPage />)
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar na ajuda" }), { target: { value: "etiqueta" } })

    expect(screen.getByRole("link", { name: "Como usar etiquetas" })).toBeInTheDocument()
    // Artigos sem a palavra no título, no resumo nem no corpo somem.
    for (const titulo of ["Seu perfil: nome, senha e tema claro ou escuro", "Como mover um lead de etapa", "Como agendar um lembrete para um lead"]) {
      const artigo = ARTIGOS_DE_AJUDA.find((a) => a.titulo === titulo)!
      expect(JSON.stringify(artigo).toLowerCase()).not.toContain("etiqueta")
      expect(screen.queryByRole("link", { name: titulo })).not.toBeInTheDocument()
    }
    // Todo artigo que ficou tem a palavra.
    for (const titulo of titulosNaTela()) {
      const artigo = ARTIGOS_DE_AJUDA.find((a) => a.titulo === titulo)!
      expect(JSON.stringify(artigo).toLowerCase()).toContain("etiqueta")
    }
  })

  it("CA-B64-06: should achar o artigo mesmo com a busca em maiúsculas e sem acento", () => {
    render(<CentralDeAjudaPage />)
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar na ajuda" }), { target: { value: "AUDIO" } })
    expect(screen.getByRole("link", { name: "Como enviar foto, áudio e arquivo" })).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Como encontrar um contato" })).not.toBeInTheDocument()
  })

  it("CA-B64-07: should avisar que não achou nada e devolver todos os temas ao limpar a busca", () => {
    render(<CentralDeAjudaPage />)
    const campo = screen.getByRole("searchbox", { name: "Buscar na ajuda" })
    fireEvent.change(campo, { target: { value: "xyzabc123" } })

    expect(screen.getByText(/Nenhum artigo encontrado para “xyzabc123”/)).toBeInTheDocument()
    expect(screen.queryAllByRole("region")).toHaveLength(0)

    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }))
    expect(campo).toHaveValue("")
    expect(screen.queryByText(/Nenhum artigo encontrado/)).not.toBeInTheDocument()
    expect(screen.getAllByRole("region")).toHaveLength(8)
    expect(titulosNaTela()).toHaveLength(22)
  })
})

describe("B64-01 — Página do artigo", () => {
  it("CA-B64-08: should mostrar título, abertura, passos numerados e o caminho de volta para a central", async () => {
    await abrirArtigo("responder-conversa")
    const artigo = ARTIGOS_DE_AJUDA.find((a) => a.slug === "responder-conversa")!

    expect(screen.getByRole("heading", { level: 1, name: "Como responder uma conversa" })).toBeInTheDocument()
    expect(screen.getByText(artigo.abertura)).toBeInTheDocument()

    const passos = within(screen.getByRole("list", { name: "Passo a passo" })).getAllByRole("listitem")
    expect(passos).toHaveLength(artigo.passos.length)
    passos.forEach((passo, i) => {
      expect(passo).toHaveTextContent(artigo.passos[i].texto)
      expect(passo.firstElementChild).toHaveTextContent(String(i + 1))
    })

    const caminho = screen.getByRole("navigation", { name: "Você está em" })
    expect(caminho).toHaveTextContent("Central de ajuda")
    expect(caminho).toHaveTextContent("Atendimento no WhatsApp (Chat)")
    expect(within(caminho).getByRole("link", { name: "Central de ajuda" })).toHaveAttribute("href", "/ajuda")
  })

  it("CA-B64-09: should listar os outros artigos do tema, sem o próprio, e o link de volta", async () => {
    await abrirArtigo("responder-conversa")
    const outros = screen.getByRole("navigation", { name: "Outros artigos deste tema" })
    expect(within(outros).getAllByRole("link").map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
      ["Como enviar foto, áudio e arquivo", "/ajuda/enviar-foto-audio-arquivo"],
      ["Como usar mensagens rápidas", "/ajuda/mensagens-rapidas"],
      ["Como usar etiquetas", "/ajuda/etiquetas"],
    ])
    expect(screen.queryByRole("link", { name: "Como responder uma conversa" })).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Voltar para a central de ajuda" })).toHaveAttribute("href", "/ajuda")
  })

  it("CA-B64-10: should avisar que o artigo não foi encontrado em vez de abrir um artigo vazio", async () => {
    // O endereço desconhecido cai no "não encontrado" do Next...
    await expect(ArtigoDeAjudaPage({ params: Promise.resolve({ artigo: "nao-existe" }) })).rejects.toThrow("NEXT_NOT_FOUND")
    // ...que, dentro da central, é esta tela.
    render(<ArtigoNaoEncontrado />)
    expect(screen.getByRole("heading", { level: 1, name: "Artigo não encontrado" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Ir para a central de ajuda" })).toHaveAttribute("href", "/ajuda")
  })

  it("CA-B64-12: should ter os artigos completos, com endereço único e em tema que existe", () => {
    expect(ARTIGOS_DE_AJUDA.map((a) => a.titulo)).toEqual(Object.values(TEMAS_DA_SPEC).flat())
    expect(TEMAS_DE_AJUDA.map((t) => t.nome)).toEqual(Object.keys(TEMAS_DA_SPEC))

    const temas = new Set(TEMAS_DE_AJUDA.map((t) => t.id))
    for (const artigo of ARTIGOS_DE_AJUDA) {
      expect(artigo.titulo.trim(), artigo.slug).not.toBe("")
      expect(artigo.resumo.trim(), artigo.slug).not.toBe("")
      expect(artigo.abertura.trim(), artigo.slug).not.toBe("")
      expect(artigo.passos.length, artigo.slug).toBeGreaterThanOrEqual(3)
      for (const passo of artigo.passos) expect(passo.texto.trim(), artigo.slug).not.toBe("")
      expect(temas.has(artigo.tema), artigo.slug).toBe(true)
      expect(artigo.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    }
    expect(new Set(ARTIGOS_DE_AJUDA.map((a) => a.slug)).size).toBe(ARTIGOS_DE_AJUDA.length)
    // Cada tema da tabela tem os artigos dele, no tema certo.
    for (const tema of TEMAS_DE_AJUDA) {
      expect(ARTIGOS_DE_AJUDA.filter((a) => a.tema === tema.id).map((a) => a.titulo)).toEqual(TEMAS_DA_SPEC[tema.nome])
    }
  })
})
