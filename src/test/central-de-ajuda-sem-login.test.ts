// @vitest-environment node
// B64-03 — A central de ajuda é pública: o porteiro deixa passar sem login.

import { NextRequest } from "next/server"
import { describe, expect, it } from "vitest"
import { middleware } from "@/middleware"

const APP = "http://localhost:3000"

describe("B64-03 — Central de ajuda sem login", () => {
  it("CA-B64-19: should abrir a central, um artigo e um print para quem não está logado, sem levar ao login", async () => {
    for (const caminho of ["/ajuda", "/ajuda/responder-conversa"]) {
      const resposta = await middleware(new NextRequest(`${APP}${caminho}`))
      expect(resposta.status, caminho).toBe(200)
      expect(resposta.headers.get("location"), caminho).toBeNull()
      // "x-middleware-next" é como o Next marca "segue para a página".
      expect(resposta.headers.get("x-middleware-next"), caminho).toBe("1")
    }

    // O arquivo do print nem passa pelo porteiro: imagem fica fora dele.
    const { config } = await import("@/middleware")
    const fora = new RegExp(`^${config.matcher[0]}$`)
    expect(fora.test("/ajuda/prints/responder-conversa-1.png")).toBe(false)
    expect(fora.test("/ajuda/responder-conversa")).toBe(true)

    // A liberação é só da central: uma tela do CRM continua levando ao login.
    for (const caminho of ["/contatos", "/chat"]) {
      const barrada = await middleware(new NextRequest(`${APP}${caminho}`))
      expect(barrada.status, caminho).toBe(307)
      expect(new URL(barrada.headers.get("location")!).pathname, caminho).toBe("/login")
    }
  })
})
