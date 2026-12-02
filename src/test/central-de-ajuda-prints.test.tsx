// B64-02 — Prints e espaços reservados nos artigos da central de ajuda.

import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND")
  },
}))

import ArtigoDeAjudaPage from "@/app/(auth)/ajuda/[artigo]/page"
import { ARTIGOS_DE_AJUDA } from "@/lib/ajuda/conteudo"
import { printsPrevistos, printsQueFaltam } from "@/lib/ajuda/central"

const PASTA = path.resolve(process.cwd(), "public/ajuda/prints")
const GUIA = path.resolve(process.cwd(), "docs/central-de-ajuda-prints.md")

async function abrirArtigo(slug: string) {
  render(await ArtigoDeAjudaPage({ params: Promise.resolve({ artigo: slug }) }))
  return ARTIGOS_DE_AJUDA.find((a) => a.slug === slug)!
}

const imagemDe = (arquivo: string) => document.querySelector(`img[src="/ajuda/prints/${arquivo}"]`) as HTMLImageElement | null

describe("B64-02 — Prints e espaços reservados", () => {
  it("CA-B64-14: should mostrar o espaço reservado com as instruções quando o arquivo do print não existe", async () => {
    const artigo = await abrirArtigo("responder-conversa")
    const prints = artigo.passos.flatMap((p) => (p.print ? [p.print] : []))
    expect(prints.length).toBeGreaterThan(1)

    // O navegador não acha o arquivo de nenhum print deste artigo.
    for (const print of prints) fireEvent.error(imagemDe(print.arquivo)!)

    const espacos = screen.getAllByRole("note", { name: "Print a adicionar" })
    expect(espacos).toHaveLength(prints.length)
    prints.forEach((print, i) => {
      expect(espacos[i]).toHaveTextContent("Print a adicionar")
      expect(espacos[i]).toHaveTextContent(print.descricao)
      expect(espacos[i]).toHaveTextContent(print.arquivo)
    })
    // Nenhuma imagem quebrada fica na tela, e o resto do artigo continua lá.
    expect(document.querySelectorAll("img")).toHaveLength(0)
    const passos = within(screen.getByRole("list", { name: "Passo a passo" })).getAllByRole("listitem")
    expect(passos).toHaveLength(artigo.passos.length)
    // O espaço reservado fica dentro do passo a que pertence.
    artigo.passos.forEach((passo, i) => {
      expect(within(passos[i]).queryAllByRole("note", { name: "Print a adicionar" })).toHaveLength(passo.print ? 1 : 0)
    })
  })

  it("CA-B64-15: should mostrar o print com legenda e descrição, abrindo em outra aba, quando o arquivo existe", async () => {
    const artigo = await abrirArtigo("responder-conversa")
    const print = artigo.passos.find((p) => p.print)!.print!

    // O navegador carregou a imagem.
    fireEvent.load(imagemDe(print.arquivo)!)

    const imagem = screen.getByRole("img", { name: print.descricao })
    expect(imagem).toHaveAttribute("src", `/ajuda/prints/${print.arquivo}`)
    expect(imagem).not.toHaveClass("opacity-0")
    expect(screen.getByText(print.legenda)).toBeInTheDocument()

    const link = imagem.closest("a")!
    expect(link).toHaveAttribute("href", `/ajuda/prints/${print.arquivo}`)
    expect(link).toHaveAttribute("target", "_blank")

    // O espaço reservado deste print não aparece.
    expect(document.querySelector(`[data-print-faltando="${print.arquivo}"]`)).toBeNull()
    expect(within(imagem.closest("li")!).queryByRole("note", { name: "Print a adicionar" })).not.toBeInTheDocument()
  })

  it("CA-B64-16: should ter nome de arquivo único, descrição e legenda em todo print, e ao menos um print por artigo", () => {
    const prints = printsPrevistos()
    expect(new Set(prints.map((p) => p.arquivo)).size).toBe(prints.length)
    for (const print of prints) {
      expect(print.arquivo, print.arquivo).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*\.png$/)
      expect(print.descricao.trim(), print.arquivo).not.toBe("")
      expect(print.legenda.trim(), print.arquivo).not.toBe("")
    }
    expect(ARTIGOS_DE_AJUDA).toHaveLength(11)
    for (const artigo of ARTIGOS_DE_AJUDA) {
      expect(prints.filter((p) => p.slug === artigo.slug).length, artigo.slug).toBeGreaterThanOrEqual(1)
    }
  })

  it("CA-B64-17: should listar exatamente os prints sem arquivo, com artigo, arquivo e descrição", () => {
    const previstos = printsPrevistos()

    // Uma pasta de mentira com dois prints já postos (e um arquivo que não é print de nenhum artigo).
    const pasta = mkdtempSync(path.join(tmpdir(), "prints-"))
    try {
      const postos = [previstos[0].arquivo, previstos[5].arquivo]
      for (const arquivo of [...postos, "outro-arquivo.png"]) writeFileSync(path.join(pasta, arquivo), "")

      const faltam = printsQueFaltam(readdirSync(pasta))
      expect(faltam.map((p) => p.arquivo)).toEqual(previstos.map((p) => p.arquivo).filter((a) => !postos.includes(a)))
      expect(faltam).toHaveLength(previstos.length - 2)
      for (const print of faltam) {
        const artigo = ARTIGOS_DE_AJUDA.find((a) => a.slug === print.slug)!
        expect(print.artigo).toBe(artigo.titulo)
        expect(artigo.passos[print.passo - 1].print).toEqual({ arquivo: print.arquivo, descricao: print.descricao, legenda: print.legenda })
      }
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }

    // Na pasta de verdade, a lista é a dos previstos menos os arquivos que estão lá.
    expect(existsSync(PASTA)).toBe(true)
    const naPasta = readdirSync(PASTA)
    expect(printsQueFaltam(naPasta).map((p) => p.arquivo)).toEqual(previstos.map((p) => p.arquivo).filter((a) => !naPasta.includes(a)))

    // O guia de quem cuida dos prints lista os mesmos prints, com artigo, passo e descrição.
    const linhasDoGuia = readFileSync(GUIA, "utf-8").split("\n").filter((l) => l.startsWith("| `"))
    expect(linhasDoGuia).toEqual(previstos.map((p) => `| \`${p.arquivo}\` | ${p.artigo} | ${p.passo} | ${p.descricao} |`))
  })
})
