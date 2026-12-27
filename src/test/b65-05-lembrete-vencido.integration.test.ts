// @vitest-environment node
// B65-05 — "Lembrete para agora" no sino, no Supabase real: o lembrete pendente que
// venceu avisa o dono, uma vez só; o concluído ou apagado antes da hora não avisa.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

let clienteDaVez: SupabaseClient
vi.mock("@/integrations/supabase/server", () => ({ createClient: async () => clienteDaVez }))
const transmitirNotificacao = vi.fn(async (_ids: string[]) => {})
vi.mock("@/lib/whatsapp/realtime", async (original) => ({
  ...(await original<typeof import("@/lib/whatsapp/realtime")>()),
  transmitirNotificacao: (ids: string[]) => transmitirNotificacao(ids),
}))

import { abrirSino } from "@/app/(auth)/actions"
import { avisarLembretesVencidos } from "@/lib/notificacoes/lembretes"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const ts = Date.now()
const SENHA = "senha-segura-123"
let ws = "", anaId = "", brunoId = "", gerenteId = "", adminId = "", inativoId = "", contato = ""
const navegadores: Record<string, SupabaseClient> = {}
const usuarios: string[] = []

async function criarPessoa(nome: string, role: string, status = "active") {
  const email = `b65-05-${nome.toLowerCase()}-${ts}@teste.com`
  const id = (await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })).data.user!.id
  usuarios.push(id)
  await service.from("profiles").insert({ id, workspace_id: ws, name: nome, role, status })
  if (status === "active") {
    const navegador = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
    const { error } = await navegador.auth.signInWithPassword({ email, password: SENHA })
    if (error) throw new Error(error.message)
    navegadores[id] = navegador
  }
  return id
}
const sinoDe = async (id: string) => {
  clienteDaVez = navegadores[id]
  return (await abrirSino()).notificacoes
}

// As 15h de hoje; o relógio do teste anda a partir daí
const AS_15H = new Date(Math.floor(Date.now() / 3_600_000) * 3_600_000)
const depoisDas15h = (minutos: number) => new Date(AS_15H.getTime() + minutos * 60_000)

async function lembrete(dono: string, instrucao: string, vence: Date, extra: Record<string, unknown> = {}) {
  const { data, error } = await service.from("reminders").insert({ workspace_id: ws, contact_id: contato, atendente_id: dono, origem: "avulso", instrucao, due_at: vence.toISOString(), ...extra }).select("id").single()
  if (error) throw new Error(error.message)
  return data!.id as string
}
type Aviso = { user_id: string; titulo: string; detalhe: string; link: string; chave: string }
const avisos = async () =>
  ((await service.from("notifications" as never).select("user_id, titulo, detalhe, link, chave").eq("workspace_id", ws)).data ?? []) as Aviso[]
const avisosDo = async (lembreteId: string) => (await avisos()).filter((a) => a.chave.startsWith(`lembrete:${lembreteId}:`))

beforeAll(async () => {
  ws = (await service.from("workspaces").insert({ name: `[TESTE] B65-05 ${ts}` }).select("id").single()).data!.id
  adminId = await criarPessoa("Admin", "admin")
  gerenteId = await criarPessoa("Gerente", "gerente")
  anaId = await criarPessoa("Ana", "atendente")
  brunoId = await criarPessoa("Bruno", "atendente")
  inativoId = await criarPessoa("Inativo", "atendente", "inactive")
  contato = (await service.from("contacts").insert({ workspace_id: ws, name: "Maria Souza", phone_number: `55819${String(ts).slice(-8)}`, atendente_id: anaId }).select("id").single()).data!.id
}, 120_000)

afterAll(async () => {
  await service.from("notifications" as never).delete().eq("workspace_id", ws)
  await service.from("reminders").delete().eq("workspace_id", ws)
  await service.from("pipeline_cards").delete().eq("workspace_id", ws)
  await service.from("contacts").delete().eq("workspace_id", ws)
  await service.from("profiles").delete().eq("workspace_id", ws)
  for (const id of usuarios) await service.auth.admin.deleteUser(id)
  await service.from("workspaces").delete().eq("id", ws)
}, 120_000)

beforeEach(async () => {
  await service.from("notifications" as never).delete().eq("workspace_id", ws)
  await service.from("reminders").delete().eq("workspace_id", ws)
  transmitirNotificacao.mockClear()
})

describe("B65-05 — notificação de lembrete vencido (banco real)", { timeout: 60_000 }, () => {
  it("CA-B65-31: o dono recebe o aviso quando chega a hora", async () => {
    const id = await lembrete(anaId, "Ligar para confirmar o pedido", AS_15H)
    // Antes das 15h, nada
    await avisarLembretesVencidos(depoisDas15h(-1))
    expect(await avisosDo(id)).toEqual([])
    // Passou das 15h: na chamada seguinte do relógio, o aviso sai
    await avisarLembretesVencidos(depoisDas15h(1))
    const gravados = await avisosDo(id)
    expect(gravados.map((a) => a.user_id)).toEqual([anaId])
    expect(gravados[0]).toMatchObject({ titulo: "Lembrete para agora", detalhe: "Ligar para confirmar o pedido · Maria Souza" })
    expect((await sinoDe(anaId)).map((n) => n.titulo)).toEqual(["Lembrete para agora"])
    expect(transmitirNotificacao.mock.calls.flatMap((c) => c[0])).toContain(anaId)
    // Só o dono: nem o colega, nem o Gerente, nem o Admin
    for (const outro of [brunoId, gerenteId, adminId]) expect(await sinoDe(outro)).toEqual([])
  })

  it("CA-B65-32: cada lembrete avisa uma vez só", async () => {
    const id = await lembrete(anaId, "Mandar o catálogo", AS_15H)
    await avisarLembretesVencidos(depoisDas15h(1))
    expect(await avisosDo(id)).toHaveLength(1)
    // O tempo continua passando e ele segue pendente
    await avisarLembretesVencidos(depoisDas15h(2))
    await avisarLembretesVencidos(depoisDas15h(30))
    await Promise.all([avisarLembretesVencidos(depoisDas15h(31)), avisarLembretesVencidos(depoisDas15h(31))])
    expect(await avisosDo(id)).toHaveLength(1)
    const { data } = await service.from("reminders").select("status").eq("id", id).single()
    expect(data!.status).toBe("pendente")
  })

  it("duas chamadas juntas do relógio não avisam o mesmo lembrete duas vezes", async () => {
    const id = await lembrete(anaId, "Cobrar o pagamento", AS_15H)
    const [a, b] = await Promise.all([avisarLembretesVencidos(depoisDas15h(1)), avisarLembretesVencidos(depoisDas15h(1))])
    expect(await avisosDo(id)).toHaveLength(1)
    expect(a + b).toBeGreaterThanOrEqual(1)
  })

  it("CA-B65-33: lembrete resolvido antes da hora não avisa", async () => {
    // Concluído às 14h
    const concluido = await lembrete(anaId, "Já resolvido", AS_15H, { status: "feito", done_at: depoisDas15h(-60).toISOString() })
    // Apagado às 14h
    const apagado = await lembrete(anaId, "Já apagado", AS_15H)
    await service.from("reminders").delete().eq("id", apagado)
    // Um terceiro, pendente, prova que a procura rodou
    const pendente = await lembrete(anaId, "Ainda pendente", AS_15H)

    await avisarLembretesVencidos(depoisDas15h(1))
    expect(await avisosDo(pendente)).toHaveLength(1)
    expect(await avisosDo(concluido)).toEqual([])
    expect(await avisosDo(apagado)).toEqual([])
    expect(await avisos()).toHaveLength(1)
  })

  it("CA-B65-34: o aviso leva à Agenda", async () => {
    await lembrete(anaId, "Ligar", AS_15H)
    await avisarLembretesVencidos(depoisDas15h(1))
    expect((await sinoDe(anaId)).map((n) => n.link)).toEqual(["/agenda"])
  })

  it("lembrete adiado avisa de novo na hora nova", async () => {
    const id = await lembrete(anaId, "Retornar", AS_15H)
    await avisarLembretesVencidos(depoisDas15h(1))
    await service.from("reminders").update({ due_at: depoisDas15h(60).toISOString() }).eq("id", id)
    await avisarLembretesVencidos(depoisDas15h(30))
    expect(await avisosDo(id)).toHaveLength(1)
    await avisarLembretesVencidos(depoisDas15h(61))
    expect(await avisosDo(id)).toHaveLength(2)
  })

  it("lembrete vencido há mais de um dia não avisa", async () => {
    const id = await lembrete(anaId, "Muito antigo", depoisDas15h(-25 * 60))
    await avisarLembretesVencidos(depoisDas15h(1))
    expect(await avisosDo(id)).toEqual([])
  })

  it("dono desativado e contato na lixeira não recebem aviso", async () => {
    const doInativo = await lembrete(inativoId, "Do desativado", AS_15H)
    await avisarLembretesVencidos(depoisDas15h(1))
    expect(await avisosDo(doInativo)).toEqual([])

    await service.from("contacts").update({ excluido_em: new Date().toISOString() }).eq("id", contato)
    const naLixeira = await lembrete(anaId, "Contato na lixeira", AS_15H)
    await avisarLembretesVencidos(depoisDas15h(1))
    await service.from("contacts").update({ excluido_em: null }).eq("id", contato)
    expect(await avisosDo(naLixeira)).toEqual([])
  })
})
