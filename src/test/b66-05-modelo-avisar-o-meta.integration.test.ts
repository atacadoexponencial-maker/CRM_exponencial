// @vitest-environment node
// B66-05 — o modelo "Avisar o Meta quando a venda fechar" salvo e ligado de verdade, no
// banco de teste, pelo Admin, como o "Salvar e ativar" do editor faz.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

let clienteDaVez: SupabaseClient
vi.mock("@/integrations/supabase/server", () => ({ createClient: async () => clienteDaVez }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), cache: <T,>(f: T) => f }))

import { alternarRegra, buscarRegraParaEditor, salvarRegra } from "@/app/(auth)/configuracoes/automacoes/actions"
import { modeloPorId } from "@/lib/automacoes/modelos"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } })
const ts = Date.now()
const SENHA = "senha-segura-123"
const ID = "avisar-o-meta-quando-a-venda-fechar"
let empresa = "", usuario = ""

beforeAll(async () => {
  empresa = (await service.from("workspaces").insert({ name: `[TESTE] B66-05 ${ts}` }).select("id").single()).data!.id
  const email = `b66-05-admin-${ts}@teste.com`
  usuario = (await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })).data.user!.id
  await service.from("profiles").insert({ id: usuario, workspace_id: empresa, name: "admin", role: "admin", status: "active" })
  clienteDaVez = createClient(URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { autoRefreshToken: false, persistSession: false } })
  await clienteDaVez.auth.signInWithPassword({ email, password: SENHA })
}, 60_000)

afterAll(async () => {
  await service.from("automation_flows").delete().eq("workspace_id", empresa)
  await service.from("profiles").delete().eq("id", usuario)
  await service.auth.admin.deleteUser(usuario)
  await service.from("workspaces").delete().eq("id", empresa)
}, 60_000)

const regrasDaEmpresa = async () => (await service.from("automation_flows").select("id, nome, ativa, fluxo").eq("workspace_id", empresa)).data ?? []

describe("B66-05 — modelo 'Avisar o Meta quando a venda fechar' no servidor", () => {
  it("CA-B66-22: abrir o modelo no editor não grava automação nenhuma", async () => {
    const aberto = await buscarRegraParaEditor("nova", ID)
    expect("regra" in aberto && aberto.regra.fluxo).toEqual(modeloPorId(ID)!.fluxo)
    expect(await regrasDaEmpresa()).toEqual([])
  })

  it("CA-B66-23: o modelo, sem alteração, é salvo e ativado, mesmo com os eventos do Meta ainda desligados", async () => {
    const { titulo, fluxo, repeticao } = modeloPorId(ID)!

    const salva = await salvarRegra({ id: null, nome: titulo, fluxo, repeticao })
    expect(salva.erro).toBeUndefined()
    expect(await alternarRegra(salva.id!, true)).toEqual({})

    expect(await regrasDaEmpresa()).toEqual([{ id: salva.id, nome: titulo, ativa: true, fluxo }])
  })
})
