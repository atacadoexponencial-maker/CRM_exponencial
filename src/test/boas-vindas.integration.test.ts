// @vitest-environment node
// Boas-vindas — o que o banco guarda. Bate no banco de teste.
// Mockados só o cliente SSR (o login do fim do cadastro) e os cabeçalhos do pedido.

import { createClient } from "@supabase/supabase-js"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": `teste-${Date.now()}-${Math.random()}`, host: "crm.teste" }),
}))
vi.mock("@/integrations/supabase/server", () => ({ createClient: vi.fn() }))

import { createClient as createSsrClient } from "@/integrations/supabase/server"
import { cadastrarEmpresa } from "@/app/cadastro/actions"
import { boasVindasPendente, marcarBoasVindas } from "@/lib/boas-vindas"
import { apagarConvitesDeTeste, conviteDeTeste } from "./convite-de-teste"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const anonimo = () => createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
const ts = Date.now()
const SENHA = "senha-boas-vindas-teste"
const email = `boas-vindas-${ts}@teste.com`
const emailColega = `boas-vindas-colega-${ts}@teste.com`

beforeAll(() => {
  vi.mocked(createSsrClient).mockImplementation(async () => anonimo() as never)
})

afterAll(async () => {
  await apagarConvitesDeTeste(service)
  const { data } = await service.auth.admin.listUsers({ perPage: 1000 })
  const usuarios = data.users.filter((u) => [email, emailColega].includes(u.email ?? ""))
  const empresas = new Set<string>()
  for (const u of usuarios) {
    const { data: perfil } = await service.from("profiles").select("workspace_id").eq("id", u.id).maybeSingle()
    if (perfil) empresas.add(perfil.workspace_id)
    await service.from("profiles").delete().eq("id", u.id)
  }
  for (const id of empresas) {
    await service.from("teams").delete().eq("workspace_id", id)
    await service.from("workspaces").delete().eq("id", id)
  }
  for (const u of usuarios) await service.auth.admin.deleteUser(u.id)
}, 90_000)

describe("Boas-vindas — banco", { timeout: 60_000 }, () => {
  it("should ligar a pendência de quem cria a empresa pelo convite, e só a dele", async () => {
    const convite = await conviteDeTeste(service)
    const resultado = await cadastrarEmpresa({
      nomeEmpresa: `[TESTE] Boas-vindas ${ts}`,
      nomeResponsavel: "Pessoa Convidada",
      email,
      senha: SENHA,
      confirmarSenha: SENHA,
      conferencia: "XXXX.DUMMY.TOKEN.XXXX",
      convite,
    })
    expect(resultado).toEqual({ ok: true })

    const dono = anonimo()
    const { data: sessao } = await dono.auth.signInWithPassword({ email, password: SENHA })
    const donoId = sessao.user!.id
    expect(await boasVindasPendente(dono, donoId)).toBe(true)

    // Colega criado como o Admin cria (perfil novo, sem passar pelo convite): não vê a tela.
    const { data: perfil } = await service.from("profiles").select("workspace_id").eq("id", donoId).single()
    const { data: novo } = await service.auth.admin.createUser({ email: emailColega, password: SENHA, email_confirm: true })
    await service.from("profiles").insert({ id: novo.user!.id, workspace_id: perfil!.workspace_id, name: "Colega", role: "atendente" })
    const colega = anonimo()
    await colega.auth.signInWithPassword({ email: emailColega, password: SENHA })
    expect(await boasVindasPendente(colega, novo.user!.id)).toBe(false)

    // O próprio usuário não consegue religar nem desligar a coluna direto.
    await dono.from("profiles").update({ boas_vindas_pendente: false }).eq("id", donoId)
    expect(await boasVindasPendente(dono, donoId)).toBe(true)

    // O botão da tela desliga, pelo servidor, e não volta.
    expect(await marcarBoasVindas(donoId, false)).toBe(true)
    expect(await boasVindasPendente(dono, donoId)).toBe(false)
  })
})
