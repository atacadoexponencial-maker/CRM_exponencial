// "Tempo na etapa" do painel do card: 28 e 29 dias apareciam como "0 meses" (QA de 08/12/2026).

import { describe, expect, it } from "vitest"
import { calcularTempoNaEtapa } from "@/lib/tempo-na-etapa"

const AGORA = new Date("2026-12-08T15:00:00Z")
const haDias = (dias: number) => new Date(AGORA.getTime() - dias * 86400000).toISOString()

describe("Pipeline — tempo na etapa", () => {
  it("should mostrar 4 semanas, e nunca 0 meses, para 28 e 29 dias", () => {
    expect(calcularTempoNaEtapa(haDias(28), AGORA)).toBe("4 semanas")
    expect(calcularTempoNaEtapa(haDias(29), AGORA)).toBe("4 semanas")
  })

  it("should manter os outros textos: hoje, dias, semanas e meses", () => {
    const casos: Array<[number, string]> = [
      [0, "Hoje"], [1, "1 dia"], [6, "6 dias"], [7, "1 semana"], [14, "2 semanas"], [27, "3 semanas"],
      [30, "1 mês"], [59, "1 mês"], [60, "2 meses"], [365, "12 meses"],
    ]
    for (const [dias, texto] of casos) expect(calcularTempoNaEtapa(haDias(dias), AGORA), `${dias} dias`).toBe(texto)
  })

  it("should mostrar Hoje quando o relógio do banco está à frente do servidor", () => {
    expect(calcularTempoNaEtapa(new Date(AGORA.getTime() + 500).toISOString(), AGORA)).toBe("Hoje")
  })

  it("should nunca devolver 0 em nenhum dia de um ano", () => {
    for (let dias = 0; dias <= 365; dias++) expect(calcularTempoNaEtapa(haDias(dias), AGORA)).not.toMatch(/^0 /)
  })
})
