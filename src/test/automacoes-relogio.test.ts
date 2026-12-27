// @vitest-environment node
// B28-02 — rota do relógio das automações: só segue as esperas com a assinatura do
// gateway (PER-B28-09). Quem segue as esperas é falso.

import { createHmac } from "node:crypto"
import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// `after` roda depois da resposta; fora de uma requisição de verdade, roda na hora.
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (tarefa: () => unknown) => void tarefa(),
}))
vi.mock("@/lib/campanhas", () => ({ processarCampanhasPendentes: vi.fn().mockResolvedValue(0) }))
vi.mock("@/lib/automacoes/esperas", () => ({ seguirEsperasVencidas: vi.fn().mockResolvedValue(2) }))
// B65-05: o relógio também avisa os lembretes vencidos; aqui, falso
vi.mock("@/lib/notificacoes/lembretes", () => ({ avisarLembretesVencidos: vi.fn().mockResolvedValue(0) }))

import { POST } from "@/app/api/automacoes/relogio/route"
import { seguirEsperasVencidas } from "@/lib/automacoes/esperas"
import { processarCampanhasPendentes } from "@/lib/campanhas"
import { avisarLembretesVencidos } from "@/lib/notificacoes/lembretes"

const SEGREDO = "segredo-do-gateway"
const corpo = JSON.stringify({ em: "2026-10-25T12:00:00Z" })
const assinar = (texto: string, segredo: string) => "sha256=" + createHmac("sha256", segredo).update(texto).digest("hex")

function chamar(assinatura?: string) {
  const headers = new Headers({ "content-type": "application/json" })
  if (assinatura) headers.set("x-gateway-signature-256", assinatura)
  return POST(new NextRequest("https://crm.test/api/automacoes/relogio", { method: "POST", body: corpo, headers }))
}

describe("B28-02 — relógio das automações", () => {
  const original = process.env.GATEWAY_WEBHOOK_SECRET
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.GATEWAY_WEBHOOK_SECRET = SEGREDO
  })
  afterEach(() => {
    process.env.GATEWAY_WEBHOOK_SECRET = original
  })

  it("CA-B28-24: sem assinatura, com a de outro segredo ou sem o segredo configurado, responde não autorizado e nada segue", async () => {
    const semAssinatura = await chamar()
    expect(semAssinatura.status).toBe(401)
    expect(await semAssinatura.json()).toEqual({ error: "não autorizado" })

    expect((await chamar(assinar(corpo, "outro-segredo"))).status).toBe(401)

    delete process.env.GATEWAY_WEBHOOK_SECRET
    expect((await chamar(assinar(corpo, SEGREDO))).status).toBe(401)

    expect(seguirEsperasVencidas).not.toHaveBeenCalled()
    expect(processarCampanhasPendentes).not.toHaveBeenCalled()
    expect(avisarLembretesVencidos).not.toHaveBeenCalled()
  })

  it("com a assinatura certa, segue as esperas vencidas", async () => {
    const resposta = await chamar(assinar(corpo, SEGREDO))
    expect(resposta.status).toBe(200)
    expect(await resposta.json()).toEqual({ status: "ok", seguidas: 2 })
    expect(seguirEsperasVencidas).toHaveBeenCalledTimes(1)
  })

  it("com a assinatura certa, põe para sair as campanhas agendadas que venceram, esperando o lote anterior sair", async () => {
    await chamar(assinar(corpo, SEGREDO))
    expect(processarCampanhasPendentes).toHaveBeenCalledTimes(1)
    expect(processarCampanhasPendentes).toHaveBeenCalledWith({ esperarLoteSair: true })
  })

  it("CA-B65-31: a cada chamada com a assinatura certa, o relógio avisa os lembretes vencidos", async () => {
    const resposta = await chamar(assinar(corpo, SEGREDO))
    expect(resposta.status).toBe(200)
    expect(avisarLembretesVencidos).toHaveBeenCalledTimes(1)
    // O gateway chama a cada 15 segundos: o aviso sai bem antes dos 5 minutos
    await chamar(assinar(corpo, SEGREDO))
    expect(avisarLembretesVencidos).toHaveBeenCalledTimes(2)
  })

  it("falha no aviso dos lembretes não derruba o relógio das esperas", async () => {
    vi.mocked(avisarLembretesVencidos).mockRejectedValueOnce(new Error("falhou"))
    const resposta = await chamar(assinar(corpo, SEGREDO))
    expect(resposta.status).toBe(200)
    expect(await resposta.json()).toEqual({ status: "ok", seguidas: 2 })
  })

  it("falha nas campanhas não derruba o relógio das esperas", async () => {
    vi.mocked(processarCampanhasPendentes).mockRejectedValueOnce(new Error("falhou"))
    const resposta = await chamar(assinar(corpo, SEGREDO))
    expect(resposta.status).toBe(200)
  })
})
