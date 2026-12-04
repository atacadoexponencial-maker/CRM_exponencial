// @vitest-environment node
// Leitura em páginas: o Supabase corta em 1000 linhas por consulta, sem avisar.

import { describe, expect, it, vi } from "vitest"
import { emPedacos, lerTodasAsLinhas, LINHAS_POR_PAGINA } from "@/lib/ler-todas-as-linhas"

const banco = (total: number) => {
  const linhas = Array.from({ length: total }, (_, i) => ({ id: i }))
  return vi.fn(async (de: number, ate: number) => ({ data: linhas.slice(de, ate + 1), error: null }))
}

describe("lerTodasAsLinhas", () => {
  it("devolve todas as linhas quando passam do limite de uma consulta", async () => {
    const consulta = banco(2 * LINHAS_POR_PAGINA + 350)
    const linhas = await lerTodasAsLinhas(consulta)
    expect(linhas).toHaveLength(2350)
    expect(new Set(linhas.map((l) => l.id)).size).toBe(2350)
    expect(consulta).toHaveBeenCalledTimes(3)
  })

  it("com poucas linhas, faz uma consulta só", async () => {
    const consulta = banco(12)
    expect(await lerTodasAsLinhas(consulta)).toHaveLength(12)
    expect(consulta).toHaveBeenCalledTimes(1)
  })

  it("com o total exato de uma página, confere se há mais e para", async () => {
    const consulta = banco(LINHAS_POR_PAGINA)
    expect(await lerTodasAsLinhas(consulta)).toHaveLength(LINHAS_POR_PAGINA)
    expect(consulta).toHaveBeenCalledTimes(2)
  })

  it("erro em uma página é lançado, em vez de devolver só parte das linhas", async () => {
    const consulta = vi
      .fn()
      .mockResolvedValueOnce({ data: Array.from({ length: LINHAS_POR_PAGINA }, (_, i) => ({ id: i })), error: null })
      .mockResolvedValueOnce({ data: null, error: { message: "falhou" } })
    await expect(lerTodasAsLinhas(consulta)).rejects.toThrow("Erro ao carregar os dados")
  })
})

describe("emPedacos", () => {
  it("divide a lista sem perder nem repetir item", () => {
    expect(emPedacos([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(emPedacos([], 2)).toEqual([])
  })
})
