// @vitest-environment node
// B66-01 — o perfil do contato recebe do servidor o anúncio de origem (título e data no
// fuso da empresa), sem o clique. Bate no banco de teste.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest"

vi.mock("@/integrations/supabase/server", () => ({
  createClient: vi.fn(),
}))

import { createClient as createSsrClient } from "@/integrations/supabase/server"
import { buscarDadosContato } from "@/app/(auth)/contatos/actions"

const mockSsr = vi.mocked(createSsrClient)
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const SENHA = "senha-test-123!"
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } })
const ts = Date.now()
let ws = "", adminId = "", comAnuncio = "", semAnuncio = ""
let admin: SupabaseClient

beforeAll(async () => {
  ws = (await service.from("workspaces").insert({ name: `[TESTE] B66-01 perfil ${ts}` }).select().single()).data!.id
  const email = `b66-01-admin-${ts}@teste.com`
  const { data } = await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })
  adminId = data.user!.id
  await service.from("profiles").insert({ id: adminId, workspace_id: ws, name: "Admin", role: "admin", status: "active" })
  admin = createClient(URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await admin.auth.signInWithPassword({ email, password: SENHA })
  if (error) throw new Error(error.message)
  mockSsr.mockResolvedValue(admin as never)

  // 01:30 UTC do dia 29 ainda é dia 28 em Brasília
  comAnuncio = (await service.from("contacts").insert({
    workspace_id: ws, phone_number: `55319${String(ts).slice(-8)}`, name: "Veio de anúncio",
    anuncio_clique: "clique-secreto", anuncio_titulo: "Atacado de moda feminina", anuncio_em: "2026-12-29T01:30:00Z",
  }).select("id").single()).data!.id
  semAnuncio = (await service.from("contacts").insert({
    workspace_id: ws, phone_number: `55318${String(ts).slice(-8)}`, name: "Chegou sozinho",
  }).select("id").single()).data!.id
}, 60_000)

afterAll(async () => {
  await service.from("contacts").delete().eq("workspace_id", ws)
  await service.from("profiles").delete().eq("id", adminId)
  await service.auth.admin.deleteUser(adminId)
  await service.from("workspaces").delete().eq("id", ws)
}, 60_000)

describe("B66-01 — anúncio de origem no perfil, do servidor", { timeout: 60_000 }, () => {
  it("CA-B66-16: should entregar ao perfil o título e a data do anúncio no fuso da empresa, sem o clique", async () => {
    const perfil = await buscarDadosContato(comAnuncio)

    expect(perfil?.anuncioDeOrigem).toEqual({ titulo: "Atacado de moda feminina", data: "28/12/2026" })
    expect(JSON.stringify(perfil)).not.toContain("clique-secreto")
  })

  it("CA-B66-16: should entregar o perfil sem anúncio de origem para quem não veio de anúncio", async () => {
    const perfil = await buscarDadosContato(semAnuncio)

    expect(perfil?.nome).toBe("Chegou sozinho")
    expect(perfil?.anuncioDeOrigem).toBeNull()
  })
})
