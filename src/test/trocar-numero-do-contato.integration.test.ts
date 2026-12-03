// @vitest-environment node
// 02/12/2026: só admin e gerente trocam o número do contato. O número é a chave do
// contato (envio e recebimento), então número repetido na empresa — lixeira inclusa —
// é recusado. Bate no Supabase de teste, numa empresa criada e apagada no fim.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("@/integrations/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))

import { createClient as createSsrClient } from "@/integrations/supabase/server"
import { alterarTelefoneContato } from "@/app/(auth)/contatos/actions"

const mockSsr = vi.mocked(createSsrClient)
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const SENHA = "senha-test-123!"
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } })
const ts = Date.now()
const base = `55629${String(ts).slice(-6)}`
let ws = ""
const usuarios: string[] = []
let gerente: SupabaseClient, atendente: SupabaseClient
let n = 0

async function logar(nome: string, role: "gerente" | "atendente") {
  const email = `trocar-numero-${nome}-${ts}@teste.com`
  const { data } = await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })
  const id = data.user!.id
  usuarios.push(id)
  await service.from("profiles").insert({ id, workspace_id: ws, name: nome, role, status: "active" })
  const cliente = createClient(URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  await cliente.auth.signInWithPassword({ email, password: SENHA })
  return { cliente, id }
}

async function contato(extra: Record<string, unknown> = {}) {
  const telefone = `${base}${n++}`
  const { data } = await service
    .from("contacts")
    .insert({ workspace_id: ws, name: null, phone_number: telefone, ...extra })
    .select("id")
    .single()
  return { id: data!.id as string, telefone }
}

const telefoneDe = async (id: string) =>
  (await service.from("contacts").select("phone_number").eq("id", id).single()).data!.phone_number

beforeAll(async () => {
  ws = (await service.from("workspaces").insert({ name: `Trocar número ${ts}` }).select("id").single()).data!.id
  gerente = (await logar("gerente", "gerente")).cliente
  const a = await logar("atendente", "atendente")
  atendente = a.cliente
}, 120_000)

afterAll(async () => {
  await service.from("contato_edicoes").delete().eq("workspace_id", ws)
  await service.from("pipeline_cards").delete().eq("workspace_id", ws)
  await service.from("contacts").delete().eq("workspace_id", ws)
  for (const id of usuarios) {
    await service.from("profiles").delete().eq("id", id)
    await service.auth.admin.deleteUser(id)
  }
  await service.from("workspaces").delete().eq("id", ws)
}, 120_000)

describe("trocar o número do contato", { timeout: 60_000 }, () => {
  it("o gerente troca, o número é normalizado e a timeline registra", async () => {
    mockSsr.mockResolvedValue(gerente as never)
    const c = await contato()
    const novo = `${base}9`
    const digitado = `(${novo.slice(2, 4)}) ${novo.slice(4)}`
    expect(await alterarTelefoneContato(c.id, digitado)).toEqual({ telefone: novo })
    expect(await telefoneDe(c.id)).toBe(novo)
    const { data } = await service.from("contato_edicoes").select("campos").eq("contact_id", c.id)
    expect(data).toEqual([{ campos: ["WhatsApp"] }])
  })

  it("o atendente não troca, nem o do contato que é dele", async () => {
    mockSsr.mockResolvedValue(atendente as never)
    const c = await contato({ atendente_id: usuarios[1] })
    expect(await alterarTelefoneContato(c.id, "21988887777")).toEqual({ erro: "Só o gerente pode trocar o número do contato." })
    expect(await telefoneDe(c.id)).toBe(c.telefone)
  })

  it("número de outro contato da empresa é recusado", async () => {
    mockSsr.mockResolvedValue(gerente as never)
    const a = await contato()
    const b = await contato()
    expect(await alterarTelefoneContato(a.id, b.telefone)).toEqual({ erro: "Esse número já é de outro contato desta empresa." })
    expect(await telefoneDe(a.id)).toBe(a.telefone)
  })

  it("número de contato na lixeira também é recusado", async () => {
    mockSsr.mockResolvedValue(gerente as never)
    const a = await contato()
    const b = await contato({ excluido_em: new Date().toISOString() })
    expect(await alterarTelefoneContato(a.id, b.telefone)).toEqual({ erro: "Esse número é de um contato que está na lixeira." })
    expect(await telefoneDe(a.id)).toBe(a.telefone)
  })

  it("número inválido é recusado", async () => {
    mockSsr.mockResolvedValue(gerente as never)
    const a = await contato()
    const r = await alterarTelefoneContato(a.id, "123")
    expect(r.erro).toMatch(/DDD/)
    expect(await telefoneDe(a.id)).toBe(a.telefone)
  })
})
