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
  return [artigo.titulo, artigo.resumo, artigo.abertura, ...artigo.passos.flatMap((p) => [p.texto, p.dica ?? ""])].join(" ")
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
