// B65-01 — Quem ouve o quê no tempo real do menu: os mesmos tópicos que a tela do Chat
// usa (B21-01, B45-03, B63), numa conexão própria.

import { beforeEach, describe, expect, it, vi } from "vitest"

type Canal = { topico: string; opcoes: unknown; ouvintes: Array<{ tipo: string; filtro: Record<string, unknown>; fn: (e: { payload: unknown }) => void }>; inscrito: boolean; aoMudarEstado?: (e: string) => void }
const canais: Canal[] = []
const estado = { desconectado: false, removidos: false, opcoes: null as null | { accessToken: () => Promise<string | null> }, endereco: "" }

vi.mock("@supabase/supabase-js", () => ({
  RealtimeClient: class {
    constructor(endereco: string, opcoes: { accessToken: () => Promise<string | null> }) {
      estado.endereco = endereco
      estado.opcoes = opcoes
    }
    channel(topico: string, opcoes: unknown) {
      const canal: Canal = { topico, opcoes, ouvintes: [], inscrito: false }
      canais.push(canal)
      const api = {
        on(tipo: string, filtro: Record<string, unknown>, fn: (e: { payload: unknown }) => void) {
          canal.ouvintes.push({ tipo, filtro, fn })
          return api
        },
        subscribe(aoMudarEstado?: (e: string) => void) {
          canal.inscrito = true
          canal.aoMudarEstado = aoMudarEstado
          return api
        },
      }
      return api
    }
    async setAuth() {}
    async removeAllChannels() {
      estado.removidos = true
    }
    disconnect() {
      estado.desconectado = true
    }
  },
}))
vi.mock("@/integrations/supabase/client", () => ({
  createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: "token-da-ana" } } }) } }),
}))

import { ouvirAvisos, topicosDeMensagem } from "@/lib/avisos/canais"

const ouvintes = () => ({ aoMudarConversa: vi.fn(), aoReceberMensagem: vi.fn(), aoReceberNotificacao: vi.fn(), aoReconectar: vi.fn() })
const entrar = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  canais.length = 0
  estado.desconectado = false
  estado.removidos = false
})

describe("B65-01 — canais dos avisos", () => {
  it("CA-B65-07: o atendente que só vê o dele ouve só o tópico dele", async () => {
    expect(topicosDeMensagem("ws-1", "bruno", "atribuidos")).toEqual(["usuario:bruno"])
    const o = ouvintes()
    ouvirAvisos({ workspaceId: "ws-1", userId: "bruno", alcance: "atribuidos", ...o })
    await entrar()
    const topicos = canais.map((c) => c.topico)
    expect(topicos).toEqual(["workspace:ws-1", "usuario:bruno"])
    // Nada do tópico da gestão nem do tópico de outro atendente
    expect(topicos).not.toContain("workspace:ws-1:gestao")
    expect(topicos.some((t) => t.startsWith("usuario:") && t !== "usuario:bruno")).toBe(false)
  })

  it("CA-B65-08: quem vê a fila aberta ouve também as conversas sem responsável", async () => {
    const o = ouvintes()
    ouvirAvisos({ workspaceId: "ws-1", userId: "ana", alcance: "atribuidos_e_sem_dono", ...o })
    await entrar()
    expect(canais.map((c) => c.topico)).toEqual(["workspace:ws-1", "usuario:ana", "workspace:ws-1:sem-responsavel"])
    const semDono = canais.find((c) => c.topico === "workspace:ws-1:sem-responsavel")!
    expect(semDono.inscrito).toBe(true)
    semDono.ouvintes[0].fn({ payload: { conversation_id: "c-9", direction: "inbound", content: "oi" } })
    expect(o.aoReceberMensagem).toHaveBeenCalledWith(expect.objectContaining({ conversation_id: "c-9", direction: "inbound" }))
  })

  it("CA-B65-09: quem vê tudo ouve o tópico da gestão", async () => {
    const o = ouvintes()
    ouvirAvisos({ workspaceId: "ws-1", userId: "gerente", alcance: "todos", ...o })
    await entrar()
    // O tópico pessoal entra só pelas notificações do sino (B65-02), não pelas mensagens
    expect(canais.map((c) => c.topico)).toEqual(["workspace:ws-1", "workspace:ws-1:gestao", "usuario:gerente"])
    const pessoal = canais.find((c) => c.topico === "usuario:gerente")!
    expect(pessoal.ouvintes.map((o) => o.filtro.event)).toEqual(["nova_notificacao"])
  })

  it("CA-B65-17: a notificação chega pelo tópico pessoal de cada um", async () => {
    for (const alcance of ["atribuidos", "atribuidos_e_sem_dono", "todos"] as const) {
      canais.length = 0
      const o = ouvintes()
      ouvirAvisos({ workspaceId: "ws-1", userId: "ana", alcance, ...o })
      await entrar()
      const pessoal = canais.find((c) => c.topico === "usuario:ana")!
      expect(pessoal.inscrito).toBe(true)
      pessoal.ouvintes.find((x) => x.filtro.event === "nova_notificacao")!.fn({ payload: {} })
      expect(o.aoReceberNotificacao).toHaveBeenCalledTimes(1)
      expect(o.aoReceberMensagem).not.toHaveBeenCalled()
    }
  })

  it("todos os canais são privados e entram com a sessão de quem está logado", async () => {
    ouvirAvisos({ workspaceId: "ws-1", userId: "ana", alcance: "atribuidos", ...ouvintes() })
    await entrar()
    expect(canais.every((c) => JSON.stringify(c.opcoes) === JSON.stringify({ config: { private: true } }))).toBe(true)
    expect(canais.every((c) => c.inscrito)).toBe(true)
    expect(await estado.opcoes!.accessToken()).toBe("token-da-ana")
    expect(estado.endereco).toMatch(/^wss?:\/\/.+\/realtime\/v1$/)
  })

  it("a mudança de uma conversa da empresa avisa o menu", async () => {
    const o = ouvintes()
    ouvirAvisos({ workspaceId: "ws-1", userId: "ana", alcance: "atribuidos", ...o })
    await entrar()
    const daEmpresa = canais[0]
    expect(daEmpresa.ouvintes[0]).toMatchObject({ tipo: "postgres_changes", filtro: { table: "conversations", filter: "workspace_id=eq.ws-1" } })
    daEmpresa.ouvintes[0].fn({ payload: {} })
    expect(o.aoMudarConversa).toHaveBeenCalledTimes(1)
  })

  it("só a volta da conexão conta como reconexão, não a primeira entrada", async () => {
    const o = ouvintes()
    ouvirAvisos({ workspaceId: "ws-1", userId: "ana", alcance: "atribuidos", ...o })
    await entrar()
    canais[0].aoMudarEstado!("SUBSCRIBED")
    expect(o.aoReconectar).not.toHaveBeenCalled()
    canais[0].aoMudarEstado!("CHANNEL_ERROR")
    canais[0].aoMudarEstado!("SUBSCRIBED")
    expect(o.aoReconectar).toHaveBeenCalledTimes(1)
  })

  it("sair fecha os canais e a conexão", async () => {
    const sair = ouvirAvisos({ workspaceId: "ws-1", userId: "ana", alcance: "atribuidos", ...ouvintes() })
    await entrar()
    sair()
    expect(estado.removidos).toBe(true)
    expect(estado.desconectado).toBe(true)
  })
})
