// @vitest-environment node
// 02/12/2026 (relato da D'Rô): o atendente não conseguia editar o contato — o nome
// ficava o número. Agora ele edita os dados fixos dos contatos que vê; o dos outros,
// não. A RLS continua só para admin e gerente: a gravação passa pela action.
// Bate no Supabase de teste, numa empresa criada para o teste e apagada no fim.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("@/integrations/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))

import { createClient as createSsrClient } from "@/integrations/supabase/server"
import { atualizarDadosContato } from "@/app/(auth)/contatos/actions"
import { atualizarNomeContato } from "@/app/(auth)/chat/actions"

const mockSsr = vi.mocked(createSsrClient)
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const SENHA = "senha-test-123!"
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } })
const ts = Date.now()
let ws = "", vivianneId = "", outraId = ""
let navegador: SupabaseClient
let n = 0

async function criarUsuario(nome: string) {
  const email = `edicao-atendente-${nome.toLowerCase()}-${ts}@teste.com`
  const { data } = await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })
  const id = data.user!.id
  await service.from("profiles").insert({ id, workspace_id: ws, name: nome, role: "atendente", status: "active" })
  return { id, email }
}

async function contato(dono: string, nome: string | null = null) {
  const { data } = await service
    .from("contacts")
    .insert({ workspace_id: ws, name: nome, phone_number: `5562955${String(ts).slice(-5)}${n++}`, cidade: "Goiânia", atendente_id: dono })
    .select("id")
    .single()
  return data!.id as string
}

const lido = async (id: string) =>
  (await service.from("contacts").select("name, cidade, tipo, uf, icp").eq("id", id).single()).data!

beforeAll(async () => {
  ws = (await service.from("workspaces").insert({ name: `Edição atendente ${ts}` }).select("id").single()).data!.id
  const vivianne = await criarUsuario("Vivianne")
  vivianneId = vivianne.id
  outraId = (await criarUsuario("Outra")).id
  navegador = createClient(URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  await navegador.auth.signInWithPassword({ email: vivianne.email, password: SENHA })
  mockSsr.mockResolvedValue(navegador as never)
}, 120_000)

afterAll(async () => {
  await service.from("contato_edicoes").delete().eq("workspace_id", ws)
  await service.from("pipeline_cards").delete().eq("workspace_id", ws)
  await service.from("contacts").delete().eq("workspace_id", ws)
  for (const id of [vivianneId, outraId]) {
    await service.from("profiles").delete().eq("id", id)
    await service.auth.admin.deleteUser(id)
  }
  await service.from("workspaces").delete().eq("id", ws)
}, 120_000)

describe("atendente edita o contato que vê", { timeout: 60_000 }, () => {
  it("dá nome ao contato que estava só com o número, pelo perfil", async () => {
    const id = await contato(vivianneId)
    expect(await atualizarDadosContato(id, { nome: "Loja da Ana", tipo: "lojista", cidade: "Anápolis", uf: "GO", icp: null })).toEqual({})

    expect(await lido(id)).toMatchObject({ name: "Loja da Ana", tipo: "lojista", cidade: "Anápolis", uf: "GO" })
    const { data: edicoes } = await service.from("contato_edicoes").select("campos, autor_id").eq("contact_id", id)
    expect(edicoes).toEqual([{ campos: expect.arrayContaining(["Nome", "Tipo", "Cidade", "UF"]), autor_id: vivianneId }])
  })

  it("dá nome pela ficha do chat", async () => {
    const id = await contato(vivianneId)
    await atualizarNomeContato(id, "  Boutique Fé  ")
    expect((await lido(id)).name).toBe("Boutique Fé")
  })

  it("mudar um campo só não regrava os outros nem põe o telefone no nome", async () => {
    const id = await contato(vivianneId)
    expect(await atualizarDadosContato(id, { cidade: "Trindade" })).toEqual({})
    expect(await lido(id)).toMatchObject({ name: null, cidade: "Trindade", tipo: null })
  })

  it("não edita o contato de outra atendente", async () => {
    const id = await contato(outraId, "Cliente da Outra")
    expect(await atualizarDadosContato(id, { nome: "Trocado" })).toEqual({ erro: "Contato não encontrado" })
    await expect(atualizarNomeContato(id, "Trocado")).rejects.toThrow("Contato não encontrado")
    expect((await lido(id)).name).toBe("Cliente da Outra")
  })

  it("nome em branco é recusado", async () => {
    const id = await contato(vivianneId, "Loja Antiga")
    expect(await atualizarDadosContato(id, { nome: "   " })).toEqual({ erro: "Informe o nome do contato." })
    expect((await lido(id)).name).toBe("Loja Antiga")
  })

  it("direto pelo banco, sem a action, o atendente continua sem gravar (a RLS não mudou)", async () => {
    const id = await contato(vivianneId, "Loja Antiga")
    await navegador.from("contacts").update({ name: "Pelo navegador", atendente_id: outraId }).eq("id", id)
    expect((await lido(id)).name).toBe("Loja Antiga")
  })
})
