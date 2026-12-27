// @vitest-environment node
// B65-01 — A conta das conversas não lidas, no Supabase real: cada pessoa conta só o que
// ela vê. O client SSR é o "navegador" de quem age.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

let clienteDaVez: SupabaseClient
vi.mock("@/integrations/supabase/server", () => ({ createClient: async () => clienteDaVez }))

import { contarNaoLidasDoChat } from "@/app/(auth)/actions"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const ts = Date.now()
const fim = String(ts).slice(-6)
const SENHA = "senha-segura-123"
let ws = "", adminId = "", gerenteId = "", anaId = "", brunoId = ""
const navegadores: Record<string, SupabaseClient> = {}
const usuarios: string[] = []
let telefone = 0

async function criarPessoa(nome: string, role: string) {
  const email = `b65-01-${nome.toLowerCase()}-${ts}@teste.com`
  const id = (await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })).data.user!.id
  usuarios.push(id)
  await service.from("profiles").insert({ id, workspace_id: ws, name: nome, role, status: "active" })
  const navegador = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  const { error } = await navegador.auth.signInWithPassword({ email, password: SENHA })
  if (error) throw new Error(error.message)
  navegadores[id] = navegador
  return id
}

/** Conversa de um contato novo, com dono (ou sem) e tantas mensagens não lidas. */
async function conversaDe(nome: string, dono: string | null, naoLidas: number): Promise<string> {
  telefone += 1
  const contato = (await service.from("contacts").insert({ workspace_id: ws, name: nome, phone_number: `55819${fim}${String(telefone).padStart(2, "0")}`, atendente_id: dono }).select("id").single()).data!.id
  const { data, error } = await service.from("conversations").insert({ workspace_id: ws, contact_id: contato, assigned_to: dono, status: dono ? "em_atendimento" : "em_espera", unread_count: naoLidas }).select("id").single()
  if (error) throw new Error(error.message)
  return data!.id
}

const contarComo = async (id: string) => {
  clienteDaVez = navegadores[id]
  return contarNaoLidasDoChat()
}
const naoLidasNoBanco = async (conversa: string) =>
  (await service.from("conversations").select("unread_count").eq("id", conversa).single()).data!.unread_count

let daAna1 = "", daAna2 = "", daAnaLida = "", doBruno = "", semDono = ""

beforeAll(async () => {
  ws = (await service.from("workspaces").insert({ name: `[TESTE] B65-01 ${ts}`, alcance_atendente: "atribuidos_e_sem_dono" }).select("id").single()).data!.id
  adminId = await criarPessoa("Admin", "admin")
  gerenteId = await criarPessoa("Gerente", "gerente")
  anaId = await criarPessoa("Ana", "atendente")
  brunoId = await criarPessoa("Bruno", "atendente")
  daAna1 = await conversaDe("Cliente 1", anaId, 1)
  daAna2 = await conversaDe("Cliente 2", anaId, 3)
  daAnaLida = await conversaDe("Cliente 3", anaId, 0)
  doBruno = await conversaDe("Cliente 4", brunoId, 2)
}, 120_000)

afterAll(async () => {
  await service.from("conversations").delete().eq("workspace_id", ws)
  await service.from("contacts").delete().eq("workspace_id", ws)
  await service.from("profiles").delete().eq("workspace_id", ws)
  for (const id of usuarios) await service.auth.admin.deleteUser(id)
  await service.from("workspaces").delete().eq("id", ws)
}, 120_000)

describe("B65-01 — conta das conversas não lidas (banco real)", () => {
  it("CA-B65-07: o atendente só conta o que é dele", async () => {
    // A conversa do Bruno existe e está não lida; a Ana não a conta
    expect(await naoLidasNoBanco(doBruno)).toBe(2)
    expect(await contarComo(anaId)).toBe(2)
    await service.from("conversations").update({ unread_count: 5 }).eq("id", doBruno)
    expect(await naoLidasNoBanco(doBruno)).toBe(5)
    expect(await contarComo(anaId)).toBe(2)
    expect(await contarComo(brunoId)).toBe(1)
  })

  it("CA-B65-05: mais mensagens na mesma conversa não somam de novo", async () => {
    const antes = await contarComo(anaId)
    await service.from("conversations").update({ unread_count: 9 }).eq("id", daAna2)
    expect(await naoLidasNoBanco(daAna2)).toBe(9)
    expect(await contarComo(anaId)).toBe(antes)
  })

  it("CA-B65-06: a conversa lida sai da conta", async () => {
    expect(await contarComo(anaId)).toBe(2)
    await service.from("conversations").update({ unread_count: 0 }).eq("id", daAna1)
    expect(await contarComo(anaId)).toBe(1)
    await service.from("conversations").update({ unread_count: 1 }).eq("id", daAna1)
    expect(await naoLidasNoBanco(daAnaLida)).toBe(0)
  })

  it("CA-B65-08: conversa sem responsável conta para todos", async () => {
    const antes = { ana: await contarComo(anaId), bruno: await contarComo(brunoId), gerente: await contarComo(gerenteId), admin: await contarComo(adminId) }
    semDono = await conversaDe("Cliente sem dono", null, 1)
    expect(await naoLidasNoBanco(semDono)).toBe(1)
    expect(await contarComo(anaId)).toBe(antes.ana + 1)
    expect(await contarComo(brunoId)).toBe(antes.bruno + 1)
    expect(await contarComo(gerenteId)).toBe(antes.gerente + 1)
    expect(await contarComo(adminId)).toBe(antes.admin + 1)
  })

  it("CA-B65-09: Gerente e Admin contam as conversas da empresa toda", async () => {
    // Duas da Ana, uma do Bruno e a sem dono: quatro, de donos diferentes
    expect(await contarComo(gerenteId)).toBe(4)
    expect(await contarComo(adminId)).toBe(4)
  })

  it("com a empresa em 'só os atribuídos', o atendente não conta a conversa sem dono", async () => {
    await service.from("workspaces").update({ alcance_atendente: "atribuidos" }).eq("id", ws)
    expect(await naoLidasNoBanco(semDono)).toBe(1)
    expect(await contarComo(anaId)).toBe(2)
    await service.from("workspaces").update({ alcance_atendente: "atribuidos_e_sem_dono" }).eq("id", ws)
  })

  it("sem sessão, a conta é zero", async () => {
    clienteDaVez = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
    expect(await contarNaoLidasDoChat()).toBe(0)
  })
})
