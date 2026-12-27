// @vitest-environment node
// B65-03 — "Novo pedido" no sino, no Supabase real: o pedido feito na loja avisa o
// vendedor do contato, os Gerentes e os Admins; sem vendedor, avisa todos os ativos.
// A tela de Pedidos continua mostrando tudo a todos.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

let clienteDaVez: SupabaseClient
vi.mock("@/integrations/supabase/server", () => ({ createClient: async () => clienteDaVez }))
vi.mock("@/lib/whatsapp/foto-de-perfil", () => ({ buscarEGuardarFotoDoContato: vi.fn().mockResolvedValue("sem_canal") }))
const transmitirNotificacao = vi.fn(async (_ids: string[]) => {})
vi.mock("@/lib/whatsapp/realtime", async (original) => ({
  ...(await original<typeof import("@/lib/whatsapp/realtime")>()),
  transmitirNotificacao: (ids: string[]) => transmitirNotificacao(ids),
}))

import { abrirSino } from "@/app/(auth)/actions"
import { carregarPedido, contarPedidosNovos, filtrarPedidos } from "@/app/(auth)/catalogo/pedidos/actions"
import { registrarPedido } from "@/lib/catalogo/pedidos"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const ts = Date.now()
const fim = String(ts).slice(-6)
const slug = `b65-03-${ts}`
const SENHA = "senha-segura-123"
let ws = "", adminId = "", gerenteId = "", anaId = "", brunoId = "", inativoId = "", camisa = ""
const navegadores: Record<string, SupabaseClient> = {}
const usuarios: string[] = []

async function criarPessoa(nome: string, role: string, status = "active") {
  const email = `b65-03-${nome.toLowerCase()}-${ts}@teste.com`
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
const entrarComo = (id: string) => { clienteDaVez = navegadores[id] }

type Aviso = { user_id: string; tipo: string; titulo: string; detalhe: string; link: string; chave: string }
const avisosDoPedido = async (pedidoId: string) =>
  ((await service.from("notifications" as never).select("user_id, tipo, titulo, detalhe, link, chave").eq("chave", `pedido:${pedidoId}`)).data ?? []) as Aviso[]

/** Pede 2 camisas (R$ 350,00) com este WhatsApp e devolve o pedido gravado. */
async function pedir(nome: string, whatsapp: string) {
  const r = await registrarPedido(slug, { nome, whatsapp }, [{ produtoId: camisa, combinacao: "", quantidade: 2 }])
  if (!r.ok) throw new Error(r.erro)
  const { data } = await service.from("catalog_orders").select("id, number, total, contact_id").eq("workspace_id", ws).eq("number", r.numero).single()
  return data!
}
const contatoCom = async (nome: string, whatsapp: string, dono: string | null) =>
  (await service.from("contacts").insert({ workspace_id: ws, name: nome, phone_number: whatsapp, atendente_id: dono }).select("id").single()).data!.id

beforeAll(async () => {
  ws = (await service.from("workspaces").insert({ name: `[TESTE] B65-03 ${ts}` }).select("id").single()).data!.id
  adminId = await criarPessoa("Admin", "admin")
  gerenteId = await criarPessoa("Gerente", "gerente")
  anaId = await criarPessoa("Ana", "atendente")
  brunoId = await criarPessoa("Bruno", "atendente")
  inativoId = await criarPessoa("Inativo", "atendente", "inactive")
  await service.from("catalog_settings").insert({ workspace_id: ws, slug, orders_whatsapp: "5511900000000", published: true, min_type: "pecas", min_value: 1 })
  camisa = (await service.from("catalog_products").insert({ workspace_id: ws, name: "Camisa", price: 175 }).select("id").single()).data!.id
  await service.from("catalog_stock").insert({ workspace_id: ws, product_id: camisa, combination: "", quantity: 500 })
}, 120_000)

afterAll(async () => {
  await service.from("notifications" as never).delete().eq("workspace_id", ws)
  await service.from("catalog_orders").delete().eq("workspace_id", ws)
  await service.from("catalog_settings").delete().eq("workspace_id", ws)
  await service.from("catalog_products").delete().eq("workspace_id", ws)
  await service.from("pipeline_cards").delete().eq("workspace_id", ws)
  await service.from("conversations").delete().eq("workspace_id", ws)
  await service.from("contacts").delete().eq("workspace_id", ws)
  await service.from("profiles").delete().eq("workspace_id", ws)
  for (const id of usuarios) await service.auth.admin.deleteUser(id)
  await service.from("workspaces").delete().eq("id", ws)
}, 120_000)

describe("B65-03 — notificação de pedido novo (banco real)", { timeout: 60_000 }, () => {
  it("CA-B65-22: pedido de contato com vendedor avisa o vendedor e a gestão", async () => {
    const whatsapp = `55219${fim}01`
    await contatoCom("Maria", whatsapp, anaId)
    transmitirNotificacao.mockClear()
    const pedido = await pedir("Maria", whatsapp)
    const avisos = await avisosDoPedido(pedido.id)
    expect(avisos.map((a) => a.user_id).sort()).toEqual([anaId, gerenteId, adminId].sort())
    expect(avisos.every((a) => a.tipo === "pedido_novo" && a.titulo === "Novo pedido")).toBe(true)
    // O Bruno existe, está ativo e não recebe
    expect(avisos.some((a) => a.user_id === brunoId)).toBe(false)
    entrarComo(brunoId)
    expect((await abrirSino()).notificacoes).toEqual([])
    // O sino de quem recebeu é avisado na hora
    expect([...transmitirNotificacao.mock.calls[0][0]].sort()).toEqual([anaId, gerenteId, adminId].sort())
    entrarComo(anaId)
    expect((await abrirSino()).notificacoes.map((n) => n.titulo)).toEqual(["Novo pedido"])
  })

  it("CA-B65-23: pedido de contato sem vendedor avisa todos", async () => {
    const whatsapp = `55219${fim}02`
    await contatoCom("Joana", whatsapp, null)
    const pedido = await pedir("Joana", whatsapp)
    const avisos = await avisosDoPedido(pedido.id)
    expect(avisos.map((a) => a.user_id).sort()).toEqual([adminId, gerenteId, anaId, brunoId].sort())
  })

  it("CA-B65-23: pedido de cliente que ainda não era contato também avisa todos", async () => {
    const pedido = await pedir("Cliente Nova", `55219${fim}03`)
    expect(pedido.contact_id).not.toBeNull()
    const avisos = await avisosDoPedido(pedido.id)
    expect(avisos.map((a) => a.user_id).sort()).toEqual([adminId, gerenteId, anaId, brunoId].sort())
  })

  it("CA-B65-24: o aviso mostra o pedido e leva até ele", async () => {
    const whatsapp = `55219${fim}04`
    await contatoCom("Maria Clara", whatsapp, anaId)
    const pedido = await pedir("Maria Clara", whatsapp)
    entrarComo(anaId)
    const linha = (await abrirSino()).notificacoes.find((n) => n.link.endsWith(pedido.id))!
    expect(linha.detalhe).toContain(`Pedido nº ${pedido.number}`)
    expect(linha.detalhe).toContain("Maria Clara")
    expect(linha.detalhe.replace(/\s/g, " ")).toContain("R$ 350,00")
    expect(Number(pedido.total)).toBe(350)
    // O link é o que a tela de Pedidos usa para abrir um pedido
    expect(linha.link).toBe(`/catalogo/pedidos?pedido=${pedido.id}`)
    const aberto = await carregarPedido(new URLSearchParams(linha.link.split("?")[1]).get("pedido")!)
    expect(aberto).not.toBeNull()
    expect(aberto).toMatchObject({ numero: pedido.number })
  })

  it("CA-B65-25: usuário desativado não recebe", async () => {
    // Sem vendedor: o desativado é da empresa e fica de fora
    const pedido = await pedir("Paula", `55219${fim}05`)
    const { data: perfil } = await service.from("profiles").select("status").eq("id", inativoId).single()
    expect(perfil!.status).toBe("inactive")
    expect((await avisosDoPedido(pedido.id)).some((a) => a.user_id === inativoId)).toBe(false)

    // Vendedor desativado: ficam os Gerentes e os Admins
    const whatsapp = `55219${fim}06`
    await contatoCom("Rita", whatsapp, inativoId)
    const outro = await pedir("Rita", whatsapp)
    expect((await avisosDoPedido(outro.id)).map((a) => a.user_id).sort()).toEqual([adminId, gerenteId].sort())
    const { count } = await service.from("notifications" as never).select("id", { count: "exact", head: true }).eq("user_id", inativoId)
    expect(count).toBe(0)
  })

  it("CA-B65-26: a tela de Pedidos continua igual", async () => {
    const whatsapp = `55219${fim}07`
    await contatoCom("Lia", whatsapp, anaId)
    const pedido = await pedir("Lia", whatsapp)
    // O Bruno não foi avisado, mas vê o pedido na lista e o contador de novos, como antes
    expect((await avisosDoPedido(pedido.id)).some((a) => a.user_id === brunoId)).toBe(false)
    entrarComo(brunoId)
    const pagina = await filtrarPedidos()
    if ("erro" in pagina) throw new Error(pagina.erro)
    expect(pagina.pedidos.some((p) => p.id === pedido.id)).toBe(true)
    const { count } = await service.from("catalog_orders").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("status", "novo")
    expect(await contarPedidosNovos()).toBe(count)
    expect(count).toBeGreaterThanOrEqual(1)
  })

  it("o mesmo pedido não avisa duas vezes", async () => {
    const pedido = await pedir("Bia", `55219${fim}08`)
    const antes = (await avisosDoPedido(pedido.id)).length
    const { avisarPedidoNovo } = await import("@/lib/notificacoes/pedido-novo")
    expect(await avisarPedidoNovo(service as never, ws, pedido.id)).toEqual([])
    expect((await avisosDoPedido(pedido.id)).length).toBe(antes)
  })
})
