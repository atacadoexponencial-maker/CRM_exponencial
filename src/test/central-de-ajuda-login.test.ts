// @vitest-environment node
// B64-01 — A central de ajuda é só para quem está logado: o porteiro leva ao login.

import { NextRequest } from "next/server"
import { describe, expect, it } from "vitest"
import { middleware } from "@/middleware"

const APP = "http://localhost:3000"

describe("B64-01 — Central de ajuda sem login", () => {
  it("CA-B64-11: should levar ao login quem abre a central ou um artigo sem estar logado", async () => {
    for (const caminho of ["/ajuda", "/ajuda/responder-conversa"]) {
      const resposta = await middleware(new NextRequest(`${APP}${caminho}`))
      expect(resposta.status, caminho).toBe(307)
      const destino = new URL(resposta.headers.get("location")!)
      expect(destino.pathname, caminho).toBe("/login")
      // Depois de entrar, a pessoa volta para onde queria ir.
      expect(destino.searchParams.get("voltar"), caminho).toBe(caminho)
    }
  })
})
