// @vitest-environment node
// B65-06 — Som das notificações, no Supabase real: a escolha fica na conta (vale em
// qualquer aparelho) e a mensagem da conversa de outra pessoa não chega ao atendente.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"

let clienteDaVez: SupabaseClient
vi.mock("@/integrations/supabase/server", () => ({ createClient: async () => clienteDaVez }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ cookies: async () => ({ delete: vi.fn(), set: vi.fn(), get: () => undefined }) }))

import { trocarSomDasNotificacoes } from "@/app/(auth)/perfil/actions"
import { somDasNotificacoesDe } from "@/lib/notificacoes"
import { topicosDeMensagem } from "@/lib/avisos/canais"
import { transmitirMensagem } from "@/lib/whatsapp/realtime"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const ts = Date.now()
const SENHA = "senha-segura-123"
let ws = "", anaId = "", brunoId = "", contato = "", conversaDaAna = "", semDono = ""
const emails: Record<string, string> = {}
const usuarios: string[] = []

async function criarPessoa(nome: string) {
  const email = `b65-06-${nome.toLowerCase()}-${ts}@teste.com`
  const id = (await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })).data.user!.id
  usuarios.push(id)
  emails[id] = email
  await service.from("profiles").insert({ id, workspace_id: ws, name: nome, role: "atendente", status: "active" })
  return id
}
/** Um navegador novo, com login novo. */
async function entrar(id: string) {
  const navegador = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  const { error } = await navegador.auth.signInWithPassword({ email: emails[id], password: SENHA })
  if (error) throw new Error(error.message)
  return navegador as SupabaseClient
}
const somNoBanco = async (id: string) =>
  ((await service.from("profiles").select("som_notificacoes" as never).eq("id", id).single()).data as unknown as { som_notificacoes: boolean }).som_notificacoes

beforeAll(async () => {
  ws = (await service.from("workspaces").insert({ name: `[TESTE] B65-06 ${ts}`, alcance_atendente: "atribuidos_e_sem_dono" }).select("id").single()).data!.id
  anaId = await criarPessoa("Ana")
  brunoId = await criarPessoa("Bruno")
  contato = (await service.from("contacts").insert({ workspace_id: ws, name: "Cliente", phone_number: `55819${String(ts).slice(-8)}` }).select("id").single()).data!.id
  conversaDaAna = (await service.from("conversations").insert({ workspace_id: ws, contact_id: contato, assigned_to: anaId, status: "em_atendimento" }).select("id").single()).data!.id
  const outro = (await service.from("contacts").insert({ workspace_id: ws, name: "Sem dono", phone_number: `55818${String(ts).slice(-8)}` }).select("id").single()).data!.id
  semDono = (await service.from("conversations").insert({ workspace_id: ws, contact_id: outro, status: "em_espera" }).select("id").single()).data!.id
}, 120_000)

afterAll(async () => {
  await service.from("conversations").delete().eq("workspace_id", ws)
  await service.from("pipeline_cards").delete().eq("workspace_id", ws)
  await service.from("contacts").delete().eq("workspace_id", ws)
  await service.from("profiles").delete().eq("workspace_id", ws)
  for (const id of usuarios) await service.auth.admin.deleteUser(id)
  await service.from("workspaces").delete().eq("id", ws)
}, 120_000)

afterEach(() => vi.unstubAllGlobals())

describe("B65-06 — som das notificações (banco real)", { timeout: 60_000 }, () => {
  it("CA-B65-41: quem nunca mexeu na opção tem o som ligado", async () => {
    expect(await somNoBanco(anaId)).toBe(true)
    expect(await somDasNotificacoesDe((await entrar(anaId)) as never, anaId)).toBe(true)
  })

  it("CA-B65-42: desligar o som vale em qualquer aparelho", async () => {
    clienteDaVez = await entrar(anaId)
    expect(await trocarSomDasNotificacoes(false)).toEqual({})
    expect(await somNoBanco(anaId)).toBe(false)
    // Outro navegador, outro login: a escolha veio junto
    const outroNavegador = await entrar(anaId)
    expect(await somDasNotificacoesDe(outroNavegador as never, anaId)).toBe(false)
    // A escolha é de cada um: o Bruno segue com o som ligado
    expect(await somNoBanco(brunoId)).toBe(true)

    // E dá para ligar de novo
    clienteDaVez = outroNavegador
    expect(await trocarSomDasNotificacoes(true)).toEqual({})
    expect(await somDasNotificacoesDe((await entrar(anaId)) as never, anaId)).toBe(true)
  })

  it("ninguém liga ou desliga o som de outra pessoa, e sem login nada muda", async () => {
    // O Bruno tenta gravar direto no perfil da Ana: o banco não deixa
    const bruno = await entrar(brunoId)
    await bruno.from("profiles").update({ som_notificacoes: false } as never).eq("id", anaId)
    expect(await somNoBanco(anaId)).toBe(true)

    clienteDaVez = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
    expect(await trocarSomDasNotificacoes(false)).toEqual({ erro: "Não autorizado" })
    expect(await trocarSomDasNotificacoes("nao" as never)).toEqual({ erro: "Escolha inválida." })
  })

  it("CA-B65-39: mensagem na conversa da Ana não chega ao Bruno, então não toca para ele", async () => {
    const enviados: string[][] = []
    const fetchDeVerdade = globalThis.fetch
    vi.stubGlobal("fetch", async (url: RequestInfo | URL, init?: RequestInit) => {
      if (String(url).includes("/realtime/v1/api/broadcast")) {
        const corpo = JSON.parse(String(init?.body)) as { messages: Array<{ topic: string; event: string }> }
        enviados.push(corpo.messages.filter((m) => m.event === "nova_mensagem").map((m) => m.topic))
        return new Response("{}", { status: 202 })
      }
      return fetchDeVerdade(url, init)
    })
    const mensagem = (conversa: string) => ({
      id: crypto.randomUUID(), conversation_id: conversa, workspace_id: ws, direction: "recebida",
      type: "text", content: "Oi", created_at: new Date().toISOString(), status: null,
    })

    // O que o Bruno ouve, no alcance mais aberto de atendente
    const doBruno = topicosDeMensagem(ws, brunoId, "atribuidos_e_sem_dono")

    await transmitirMensagem(mensagem(conversaDaAna))
    expect(enviados).toHaveLength(1)
    expect(enviados[0]).toContain(`usuario:${anaId}`)
    expect(enviados[0].filter((topico) => doBruno.includes(topico))).toEqual([])

    // A prova de que a conferência enxerga: a conversa sem dono chega ao Bruno
    await transmitirMensagem(mensagem(semDono))
    expect(enviados[1].filter((topico) => doBruno.includes(topico))).toEqual([`workspace:${ws}:sem-responsavel`])
  })
})
