// O Supabase devolve no máximo 1000 linhas por consulta, sem avisar. Quem soma ou
// conta precisa de todas: aqui a consulta é repetida, página por página, até acabar.

export const LINHAS_POR_PAGINA = 1000

type Pagina<T> = PromiseLike<{ data: T[] | null; error: unknown }>

/**
 * `consulta(de, ate)` monta a consulta de uma página (com `.range(de, ate)` e uma
 * ordem fixa, para as páginas não se sobreporem). Erro em qualquer página é lançado:
 * total calculado com parte das linhas é pior do que tela de erro.
 */
export async function lerTodasAsLinhas<T>(consulta: (de: number, ate: number) => Pagina<T>): Promise<T[]> {
  const linhas: T[] = []
  for (let de = 0; ; de += LINHAS_POR_PAGINA) {
    const { data, error } = await consulta(de, de + LINHAS_POR_PAGINA - 1)
    if (error) throw new Error("Erro ao carregar os dados")
    const pagina = data ?? []
    linhas.push(...pagina)
    if (pagina.length < LINHAS_POR_PAGINA) return linhas
  }
}

/** Divide uma lista em pedaços, para o filtro `.in()` não estourar o tamanho do endereço. */
export function emPedacos<T>(lista: T[], tamanho: number): T[][] {
  const pedacos: T[][] = []
  for (let i = 0; i < lista.length; i += tamanho) pedacos.push(lista.slice(i, i + tamanho))
  return pedacos
}
