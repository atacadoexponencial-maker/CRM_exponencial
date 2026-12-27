// @vitest-environment node
// B65-04 — "Número desconectado" e "Número banido" no sino, no Supabase real: quando o
// estado do número muda, os Admins e os Gerentes recebem o aviso, uma vez por problema.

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
import { refletirEstadoNaCentral } from "@/lib/whatsapp/alertas-de-numero"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const ts = Date.now()
const SENHA = "senha-segura-123"
const TELEFONE = `55119${String(ts).slice(-8)}`
let ws = "", outraWs = "", conexao = "", adminId = "", admin2Id = "", gerenteId = "", anaId = "", deForaId = ""
const navegadores: Record<string, SupabaseClient> = {}
const usuarios: string[] = []

async function criarPessoa(nome: string, role: string, empresa: string) {
  const email = `b65-04-${nome.toLowerCase()}-${ts}@teste.com`
  const id = (await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })).data.user!.id
  usuarios.push(id)
  await service.from("profiles").insert({ id, workspace_id: empresa, name: nome, role, status: "active" })
  const navegador = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  const { error } = await navegador.auth.signInWithPassword({ email, password: SENHA })
  if (error) throw new Error(error.message)
  navegadores[id] = navegador
  return id
}
const sinoDe = async (id: string) => {
  clienteDaVez = navegadores[id]
  return (await abrirSino()).notificacoes
}
const mudarEstado = (estado: string) =>
  refletirEstadoNaCentral({ supabase: service as never, workspaceId: ws, connectionId: conexao, estado })
type Aviso = { user_id: string; tipo: string; titulo: string; detalhe: string; link: string }
const avisos = async () =>
  ((await service.from("notifications" as never).select("user_id, tipo, titulo, detalhe, link").eq("workspace_id", ws)).data ?? []) as Aviso[]
const alertasAbertos = async () =>
  ((await service.from("operational_alerts").select("tipo").eq("connection_id", conexao).is("resolved_at", null)).data ?? []).map((a) => a.tipo)

beforeAll(async () => {
  ws = (await service.from("workspaces").insert({ name: `[TESTE] B65-04 ${ts}` }).select("id").single()).data!.id
  outraWs = (await service.from("workspaces").insert({ name: `[TESTE] B65-04 outra ${ts}` }).select("id").single()).data!.id
  adminId = await criarPessoa("Admin", "admin", ws)
  admin2Id = await criarPessoa("Admin2", "admin", ws)
  gerenteId = await criarPessoa("Gerente", "gerente", ws)
  anaId = await criarPessoa("Ana", "atendente", ws)
  deForaId = await criarPessoa("DeFora", "admin", outraWs)
  const { data, error } = await service.from("whatsapp_connections").insert({ workspace_id: ws, canal: "gateway", status: "connected", phone_number: TELEFONE, instance_id: `inst_b65_04_${ts}`, instance_token: "t" }).select("id").single()
  if (error) throw new Error(error.message)
  conexao = data!.id
}, 120_000)

afterAll(async () => {
  await service.from("notifications" as never).delete().in("workspace_id", [ws, outraWs])
  await service.from("operational_alerts").delete().eq("workspace_id", ws)
  await service.from("whatsapp_connections").delete().eq("id", conexao)
  await service.from("profiles").delete().in("workspace_id", [ws, outraWs])
  for (const id of usuarios) await service.auth.admin.deleteUser(id)
  await service.from("workspaces").delete().in("id", [ws, outraWs])
}, 120_000)

beforeEach(async () => {
  await service.from("notifications" as never).delete().eq("workspace_id", ws)
  await service.from("operational_alerts").delete().eq("workspace_id", ws)
  transmitirNotificacao.mockClear()
})

describe("B65-04 — notificação de número desconectado ou banido (banco real)", { timeout: 60_000 }, () => {
  it("CA-B65-27: número desconectado avisa Admin e Gerente", async () => {
    await mudarEstado("disconnected")
    expect(await alertasAbertos()).toEqual(["numero_desconectado"])
    const gravados = await avisos()
    expect(gravados.map((a) => a.user_id).sort()).toEqual([adminId, admin2Id, gerenteId].sort())
    expect(gravados.every((a) => a.tipo === "numero_desconectado" && a.titulo === "Número desconectado" && a.detalhe === `+${TELEFONE}`)).toBe(true)
    // A atendente existe, está ativa e não recebe; quem é de outra empresa também não
    expect(await sinoDe(anaId)).toEqual([])
    expect(await sinoDe(deForaId)).toEqual([])
    expect((await sinoDe(gerenteId)).map((n) => n.titulo)).toEqual(["Número desconectado"])
    expect(transmitirNotificacao.mock.calls.flatMap((c) => c[0]).sort()).toEqual([adminId, admin2Id, gerenteId].sort())
  })

  it("CA-B65-28: número banido avisa Admin e Gerente", async () => {
    await mudarEstado("banned")
    expect(await alertasAbertos()).toEqual(["numero_banido"])
    const gravados = await avisos()
    expect(gravados.map((a) => a.user_id).sort()).toEqual([adminId, admin2Id, gerenteId].sort())
    expect(gravados.every((a) => a.tipo === "numero_banido" && a.titulo === "Número banido" && a.detalhe === `+${TELEFONE}`)).toBe(true)
    expect(await sinoDe(anaId)).toEqual([])
  })

  it("CA-B65-29: o mesmo problema não avisa duas vezes", async () => {
    await mudarEstado("disconnected")
    expect(await avisos()).toHaveLength(3)
    transmitirNotificacao.mockClear()
    // O mesmo aviso de desconexão chega de novo, sem o número ter voltado
    await mudarEstado("disconnected")
    await mudarEstado("disconnected")
    expect(await avisos()).toHaveLength(3)
    expect(transmitirNotificacao).not.toHaveBeenCalled()
    expect(await alertasAbertos()).toEqual(["numero_desconectado"])
  })

  it("depois de reconectar, uma queda nova avisa de novo", async () => {
    await mudarEstado("disconnected")
    await mudarEstado("connected")
    expect(await alertasAbertos()).toEqual([])
    await mudarEstado("disconnected")
    expect((await avisos()).filter((a) => a.user_id === adminId)).toHaveLength(2)
  })

  it("desconectado e depois banido são dois avisos diferentes", async () => {
    await mudarEstado("disconnected")
    await mudarEstado("banned")
    expect((await avisos()).filter((a) => a.user_id === adminId).map((a) => a.titulo).sort()).toEqual(["Número banido", "Número desconectado"])
  })

  it("CA-B65-30: o aviso leva à tela do número", async () => {
    await mudarEstado("disconnected")
    // O Admin vai para a tela de WhatsApp das configurações
    expect((await sinoDe(adminId)).map((n) => n.link)).toEqual(["/configuracoes/whatsapp"])
    // O Gerente não abre essa tela: o aviso dele leva à central de alertas
    expect((await sinoDe(gerenteId)).map((n) => n.link)).toEqual(["/alertas"])
  })
})
