// @vitest-environment node
// B66-02 — ligar e desligar os eventos do Meta no número da API Oficial. Bate no banco
// de teste, com o navegador do Admin, do Gerente e do Atendente; a Meta é um fetch espião.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from "vitest"

let clienteDaVez: SupabaseClient
vi.mock("@/integrations/supabase/server", () => ({ createClient: async () => clienteDaVez }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
// Cada chamada lê a sessão de quem está "logado" na vez; o cache do React guardaria a primeira.
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), cache: <T,>(f: T) => f }))

import { desligarEventosDoMeta, ligarEventosDoMeta, listarConexaoWhatsApp } from "@/app/(auth)/configuracoes/whatsapp/actions"
import { empresaTemEventosDoMeta, SEM_PERMISSAO_DE_EVENTOS } from "@/lib/whatsapp/eventos-do-meta"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const ts = Date.now()
const SENHA = "senha-segura-123"
const WABA = `waba_b66_02_${ts}`
let empresa = "", conexao = ""
const usuarios: string[] = []
let admin: SupabaseClient, gerente: SupabaseClient, atendente: SupabaseClient

async function criarUsuario(nome: string, role: "admin" | "gerente" | "atendente") {
  const email = `b66-02-${nome}-${ts}@teste.com`
  const id = (await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })).data.user!.id
  usuarios.push(id)
  await service.from("profiles").insert({ id, workspace_id: empresa, name: nome, role, status: "active" })
  const navegador = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  await navegador.auth.signInWithPassword({ email, password: SENHA })
  return navegador
}

beforeAll(async () => {
  empresa = (await service.from("workspaces").insert({ name: `[TESTE] B66-02 ${ts}` }).select("id").single()).data!.id
  conexao = (await service.from("whatsapp_connections").insert({
    workspace_id: empresa, canal: "meta", status: "connected", phone_number: `55119${String(ts).slice(-8)}`,
    display_name: "Loja B66-02", phone_number_id: `pn_b66_02_${ts}`, waba_id: WABA, access_token: "token-b66-02",
  }).select("id").single()).data!.id
  admin = await criarUsuario("admin", "admin")
  gerente = await criarUsuario("gerente", "gerente")
  atendente = await criarUsuario("atendente", "atendente")
}, 60_000)

afterEach(() => {
  vi.unstubAllGlobals()
})

afterAll(async () => {
  await service.from("whatsapp_connections").delete().eq("id", conexao)
  await service.from("profiles").delete().in("id", usuarios)
  for (const id of usuarios) await service.auth.admin.deleteUser(id)
  await service.from("workspaces").delete().eq("id", empresa)
}, 60_000)

const datasetGravado = async () =>
  (await service.from("whatsapp_connections").select("meta_dataset_id").eq("id", conexao).single()).data?.meta_dataset_id ?? null

/** A Meta responde ao pedido do conjunto de dados; o resto da rede (o Supabase) passa. */
function metaResponde(status: number, corpo: unknown) {
  const real = globalThis.fetch
  const espia = vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = String(entrada instanceof Request ? entrada.url : entrada)
    if (!url.includes("graph.facebook.com")) return real(entrada, init)
    return new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } })
  })
  vi.stubGlobal("fetch", espia)
  return () => espia.mock.calls.filter(([e]) => String(e).includes("graph.facebook.com"))
}

describe("B66-02 — eventos do Meta no número da API Oficial", { timeout: 60_000 }, () => {
  it("CA-B66-18: should explicar a falta de permissão e manter os eventos desligados quando a Meta recusa", async () => {
    clienteDaVez = admin
    metaResponde(403, { error: { code: 200, message: "(#200) Permissions error" } })

    const r = await ligarEventosDoMeta(conexao)

    expect(r.erro).toBe(SEM_PERMISSAO_DE_EVENTOS)
    expect(r.erro).toBe("A conexão deste número não tem permissão para eventos. Reconecte o número")
    expect(await datasetGravado()).toBeNull()
    expect((await listarConexaoWhatsApp())?.eventosDoMetaLigados).toBe(false)
  })

  it("CA-B66-19: should recusar Gerente e Atendente ao ligar, sem chamar a Meta e sem mudar o estado", async () => {
    const chamadas = metaResponde(200, { id: "dataset-indevido" })

    for (const navegador of [gerente, atendente]) {
      clienteDaVez = navegador
      expect((await ligarEventosDoMeta(conexao)).erro).toBe("Sem permissão")
    }

    expect(chamadas()).toHaveLength(0)
    expect(await datasetGravado()).toBeNull()
  })

  it("CA-B66-17: should ligar os eventos quando o Admin pede: o número mostra 'ligados' e a empresa passa a ter eventos", async () => {
    clienteDaVez = admin
    expect(await empresaTemEventosDoMeta(service, empresa)).toBe(false)
    const chamadas = metaResponde(200, { id: "dataset-777" })

    const r = await ligarEventosDoMeta(conexao)

    expect(r.erro).toBeUndefined()
    // O pedido foi para a conta do WhatsApp Business deste número, com o token dele
    const [[url, init]] = chamadas()
    expect(String(url)).toContain(`/${WABA}/dataset`)
    expect((init as RequestInit).method).toBe("POST")
    expect(((init as RequestInit).headers as Record<string, string>).Authorization).toBe("Bearer token-b66-02")
    expect(await datasetGravado()).toBe("dataset-777")
    expect((await listarConexaoWhatsApp())?.eventosDoMetaLigados).toBe(true)
    // É isto que o bloco da automação consulta para deixar de mostrar o aviso (CA-B66-03)
    expect(await empresaTemEventosDoMeta(service, empresa)).toBe(true)
  })

  it("CA-B66-19: should recusar Gerente e Atendente ao desligar, e deixar o Admin desligar", async () => {
    expect(await datasetGravado()).toBe("dataset-777")

    for (const navegador of [gerente, atendente]) {
      clienteDaVez = navegador
      expect((await desligarEventosDoMeta(conexao)).erro).toBe("Sem permissão")
    }
    expect(await datasetGravado()).toBe("dataset-777")

    // Nem direto no banco, com o login dele, o Gerente muda a coluna
    await gerente.from("whatsapp_connections").update({ meta_dataset_id: null }).eq("id", conexao)
    expect(await datasetGravado()).toBe("dataset-777")

    clienteDaVez = admin
    expect((await desligarEventosDoMeta(conexao)).erro).toBeUndefined()
    expect(await datasetGravado()).toBeNull()
    expect(await empresaTemEventosDoMeta(service, empresa)).toBe(false)
  })
})
