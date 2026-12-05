// Boas-vindas — tela de apresentação para quem cria a empresa pelo convite.
// O que o banco guarda de verdade é conferido em boas-vindas.integration.test.ts.

import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

class Redirecionou extends Error {
  constructor(public destino: string) {
    super(`redirect:${destino}`)
  }
}

vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Redirecionou(destino)
  },
}))
vi.mock("@/lib/sessao", () => ({ sessaoAtual: vi.fn(), LOGIN_SEM_PERFIL: "/login?motivo=desativada" }))
vi.mock("@/lib/boas-vindas", async (original) => ({
  ...(await original<typeof import("@/lib/boas-vindas")>()),
  boasVindasPendente: vi.fn(),
  marcarBoasVindas: vi.fn(),
}))

import BoasVindasPage from "@/app/boas-vindas/page"
import { concluirBoasVindas } from "@/app/boas-vindas/actions"
import { sessaoAtual } from "@/lib/sessao"
import { boasVindasPendente, marcarBoasVindas, PLAYER_DE_BOAS_VINDAS } from "@/lib/boas-vindas"

type Sessao = Awaited<ReturnType<typeof sessaoAtual>>

/** Cliente de mentira: só responde a leitura do nome da empresa. */
function supabaseComEmpresa(nome: string | null) {
  const consulta = { select: () => consulta, eq: () => consulta, maybeSingle: async () => ({ data: nome ? { name: nome } : null }) }
  return { from: () => consulta }
}

function logada(nome = "Ana Souza", empresa: string | null = "Moda Atacado") {
  vi.mocked(sessaoAtual).mockResolvedValue({
    supabase: supabaseComEmpresa(empresa),
    user: { id: "u1" },
    perfil: { id: "u1", role: "admin", name: nome, workspace_id: "w1" },
  } as unknown as Sessao)
}

async function destinoDe(acao: () => Promise<unknown>): Promise<string> {
  try {
    await acao()
  } catch (e) {
    if (e instanceof Redirecionou) return e.destino
    throw e
  }
  throw new Error("não redirecionou")
}

beforeEach(() => vi.clearAllMocks())

describe("Boas-vindas — tela", () => {
  it("should mostrar a saudação, o vídeo, o botão e o link da central de ajuda", async () => {
    logada()
    render(await BoasVindasPage())
    expect(screen.getByRole("heading", { name: "Boas-vindas, Ana!" })).toBeInTheDocument()
    expect(screen.getByText("Moda Atacado")).toBeInTheDocument()
    const video = screen.getByTitle("Vídeo de visão geral do CRM")
    expect(video.tagName).toBe("IFRAME")
    expect(video).toHaveAttribute("src", PLAYER_DE_BOAS_VINDAS)
    expect(PLAYER_DE_BOAS_VINDAS).toMatch(/^https:\/\/player-[a-z0-9-]+\.tv\.pandavideo\.com\.br\/embed\/\?v=[0-9a-f-]{36}$/)
    expect(screen.getByRole("button", { name: "Começar a usar" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "central de ajuda" })).toHaveAttribute("href", "/ajuda")
  })

  it("should saudar sem o nome da empresa quando ele não vem", async () => {
    logada("Ana Souza", null)
    render(await BoasVindasPage())
    expect(screen.getByText(/Sua conta está criada\./)).toBeInTheDocument()
  })

  it("should mandar para o login quem não está logado", async () => {
    vi.mocked(sessaoAtual).mockResolvedValue({ supabase: {}, user: null, perfil: null } as unknown as Sessao)
    expect(await destinoDe(() => BoasVindasPage())).toBe("/login")
  })
})

describe("Boas-vindas — botão Começar a usar", () => {
  it("should desligar a pendência e seguir para conectar o WhatsApp", async () => {
    logada()
    vi.mocked(boasVindasPendente).mockResolvedValue(true)
    vi.mocked(marcarBoasVindas).mockResolvedValue(true)
    expect(await destinoDe(concluirBoasVindas)).toBe("/configuracoes/whatsapp")
    expect(marcarBoasVindas).toHaveBeenCalledWith("u1", false)
  })

  it("should levar ao Dashboard, sem gravar nada, quem não tinha pendência", async () => {
    logada()
    vi.mocked(boasVindasPendente).mockResolvedValue(false)
    expect(await destinoDe(concluirBoasVindas)).toBe("/dashboard")
    expect(marcarBoasVindas).not.toHaveBeenCalled()
  })

  it("should manter a pessoa na tela quando a gravação falha", async () => {
    logada()
    vi.mocked(boasVindasPendente).mockResolvedValue(true)
    vi.mocked(marcarBoasVindas).mockResolvedValue(false)
    expect(await destinoDe(concluirBoasVindas)).toBe("/boas-vindas")
  })

  it("should mandar para o login quem não está logado", async () => {
    vi.mocked(sessaoAtual).mockResolvedValue({ supabase: {}, user: null, perfil: null } as unknown as Sessao)
    expect(await destinoDe(concluirBoasVindas)).toBe("/login")
    expect(marcarBoasVindas).not.toHaveBeenCalled()
  })
})
