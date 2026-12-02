// B64-01: consultas sobre o conteúdo da central de ajuda (`conteudo.ts`).

import { ARTIGOS_DE_AJUDA, TEMAS_DE_AJUDA, type ArtigoDeAjuda, type TemaDeAjuda } from "./conteudo"

export function artigoPorSlug(slug: string): ArtigoDeAjuda | undefined {
  return ARTIGOS_DE_AJUDA.find((a) => a.slug === slug)
}

export function temaPorId(id: string): TemaDeAjuda | undefined {
  return TEMAS_DE_AJUDA.find((t) => t.id === id)
}

export function artigosDoTema(temaId: string): ArtigoDeAjuda[] {
  return ARTIGOS_DE_AJUDA.filter((a) => a.tema === temaId)
}

/** Minúsculas, sem acento e sem espaço sobrando: "  ÁUDIO " vira "audio". */
export function semAcentoNemMaiuscula(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim()
}

function textoDoArtigo(artigo: ArtigoDeAjuda): string {
  return [artigo.titulo, artigo.resumo, artigo.abertura, ...artigo.passos.flatMap((p) => [p.texto, p.dica ?? "", p.print?.legenda ?? ""])].join(" ")
}

/**
 * Os artigos que têm o termo no título, no resumo ou no corpo, na ordem em que
 * estão no conteúdo. Termo vazio devolve todos.
 */
export function buscarArtigos(termo: string, artigos: ArtigoDeAjuda[] = ARTIGOS_DE_AJUDA): ArtigoDeAjuda[] {
  const procurado = semAcentoNemMaiuscula(termo)
  if (!procurado) return artigos
  return artigos.filter((a) => semAcentoNemMaiuscula(textoDoArtigo(a)).includes(procurado))
}

// ───────── B64-02: prints ─────────

/** Pasta pública onde os prints entram: `public/ajuda/prints/`. */
export const PASTA_DOS_PRINTS = "/ajuda/prints"

export function enderecoDoPrint(arquivo: string): string {
  return `${PASTA_DOS_PRINTS}/${arquivo}`
}

export interface PrintPrevisto {
  /** Endereço do artigo (`/ajuda/<slug>`). */
  slug: string
  artigo: string
  /** Número do passo, contado a partir de 1. */
  passo: number
  arquivo: string
  descricao: string
  legenda: string
}

/** Todos os prints que os artigos preveem, na ordem em que aparecem. */
export function printsPrevistos(artigos: ArtigoDeAjuda[] = ARTIGOS_DE_AJUDA): PrintPrevisto[] {
  return artigos.flatMap((artigo) =>
    artigo.passos.flatMap((passo, i) =>
      passo.print ? [{ slug: artigo.slug, artigo: artigo.titulo, passo: i + 1, ...passo.print }] : []
    )
  )
}

/** Os prints previstos que ainda não têm arquivo. `arquivosNaPasta` são os nomes que já estão em `public/ajuda/prints/`. */
export function printsQueFaltam(arquivosNaPasta: string[], artigos: ArtigoDeAjuda[] = ARTIGOS_DE_AJUDA): PrintPrevisto[] {
  const existentes = new Set(arquivosNaPasta)
  return printsPrevistos(artigos).filter((p) => !existentes.has(p.arquivo))
}
