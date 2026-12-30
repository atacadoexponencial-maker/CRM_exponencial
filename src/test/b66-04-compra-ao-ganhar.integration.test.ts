// @vitest-environment node
// B66-04 — o Ganho do funil de Entrada só vale com a compra registrada. Bate no banco de
// teste, com o navegador do Admin e do Atendente; a Meta é um fetch espião. Fora de uma
// requisição, a fila das automações roda na hora (fila.ts).

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"

let clienteDaVez: SupabaseClient
vi.mock("@/integrations/supabase/server", () => ({ createClient: async () => clienteDaVez }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
// Cada chamada lê a sessão de quem está "logado" na vez; o cache do React guardaria a primeira.
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), cache: <T,>(f: T) => f }))

import { alternarRegra, salvarRegra } from "@/app/(auth)/configuracoes/automacoes/actions"
import { compraRecenteDoCard, moverCard, moverParaGanho } from "@/app/(auth)/pipeline/actions"
import { COMPRA_NAO_E_MAIS_RECENTE, COMPRA_OBRIGATORIA_NO_GANHO } from "@/lib/compra-recente"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } })
const ts = Date.now()
const SENHA = "senha-segura-123"
const DATASET = `dataset_b66_04_${ts}`
const dia = (diasAtras = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(Date.now() - diasAtras * 86_400_000))

let empresa = "", conexao = "", atendenteId = ""
const usuarios: string[] = []
let admin: SupabaseClient, atendente: SupabaseClient
let seq = 0

async function criarUsuario(nome: string, role: "admin" | "atendente") {
  const email = `b66-04-${nome}-${ts}@teste.com`
  const id = (await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })).data.user!.id
  usuarios.push(id)
  await service.from("profiles").insert({ id, workspace_id: empresa, name: nome, role, status: "active" })
  const navegador = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  await navegador.auth.signInWithPassword({ email, password: SENHA })
  return { id, navegador }
}

/** Um contato que veio de anúncio, com card em Negociação no funil de Entrada. */
async function criarCard(dono: string | null = null) {
  seq += 1
  const { data: contato, error } = await service.from("contacts").insert({
    workspace_id: empresa, name: `Contato ${seq}`, phone_number: `55119${String(ts + seq).slice(-8)}`, atendente_id: dono,
    anuncio_clique: `clique-b66-04-${seq}`, anuncio_em: new Date().toISOString(), anuncio_connection_id: conexao,
  }).select("id").single()
  if (error) throw new Error(error.message)
  const { data: card, error: erroDoCard } = await service.from("pipeline_cards")
    .insert({ workspace_id: empresa, contact_id: contato.id, funil: "entrada", etapa: "negociacao", atendente_id: dono }).select("id").single()
  if (erroDoCard) throw new Error(erroDoCard.message)
  return { card: card.id as string, contato: contato.id as string }
}

const etapaDe = async (card: string) => (await service.from("pipeline_cards").select("etapa").eq("id", card).single()).data!.etapa
const comprasDe = async (contato: string) =>
  ((await service.from("contact_purchases").select("id, valor, origem, atendente_id").eq("contact_id", contato).order("created_at")).data ?? [])
    .map((c) => ({ ...c, valor: Number(c.valor) }))
const temRecompra = async (contato: string) =>
  ((await service.from("pipeline_cards").select("id").eq("contact_id", contato).eq("funil", "recompra")).data ?? []).length === 1
const compra = (valor: string, mais: Record<string, string> = {}) =>
  ({ compra: { data: dia(), valor, pecas: "", desconto: "", formaPagamento: "", atendenteId: "", ...mais } })

/** A Meta recebe as conversões; devolve os valores que chegaram (null quando sem valor). */
function metaEscuta() {
  const real = globalThis.fetch
  const valores: Array<number | null> = []
  vi.stubGlobal("fetch", async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = String(entrada instanceof Request ? entrada.url : entrada)
    if (!url.includes("graph.facebook.com")) return real(entrada, init)
    const evento = JSON.parse(String(init?.body)).data[0]
    valores.push(evento.custom_data?.value ?? null)
    return new Response(JSON.stringify({ events_received: 1 }), { status: 200, headers: { "content-type": "application/json" } })
  })
  return valores
}

beforeAll(async () => {
  empresa = (await service.from("workspaces").insert({ name: `[TESTE] B66-04 ${ts}` }).select("id").single()).data!.id
  conexao = (await service.from("whatsapp_connections").insert({
    workspace_id: empresa, canal: "meta", status: "connected", phone_number: `55118${String(ts).slice(-8)}`, display_name: "Loja B66-04",
    phone_number_id: `pn_b66_04_${ts}`, waba_id: `waba_b66_04_${ts}`, access_token: "token-b66-04", meta_dataset_id: DATASET,
  }).select("id").single()).data!.id
  admin = (await criarUsuario("admin", "admin")).navegador
  const criado = await criarUsuario("atendente", "atendente")
  atendente = criado.navegador
  atendenteId = criado.id

  // A automação do modelo: card movido para Ganho, no funil de Entrada, envia a conversão "Compra"
  clienteDaVez = admin
  const regra = await salvarRegra({
    id: null,
    nome: "Avisar o Meta quando a venda fechar",
    repeticao: { modo: "sempre" },
    fluxo: {
      blocos: [
        { id: "g", tipo: "gatilho", gatilho: "card_movido", parametros: { funil: "entrada", etapa: "ganho" }, posicao: { x: 0, y: 0 } },
        { id: "c", tipo: "acao", acao: "enviar_conversao_meta", parametros: { evento: "Purchase" }, posicao: { x: 0, y: 150 } },
      ],
      ligacoes: [{ de: "g", saida: "proximo", para: "c" }],
    },
  })
  if (regra.erro) throw new Error(regra.erro)
  const ligada = await alternarRegra(regra.id!, true)
  if (ligada.erro) throw new Error(ligada.erro)
}, 120_000)

afterEach(() => {
  vi.unstubAllGlobals()
})

afterAll(async () => {
  for (const tabela of ["automation_runs", "automation_queue", "automation_flows", "contact_purchases", "pipeline_cards", "contacts"]) {
    await service.from(tabela).delete().eq("workspace_id", empresa)
  }
  await service.from("whatsapp_connections").delete().eq("id", conexao)
  await service.from("profiles").delete().in("id", usuarios)
  for (const id of usuarios) await service.auth.admin.deleteUser(id)
  await service.from("workspaces").delete().eq("id", empresa)
}, 120_000)

describe("B66-04 — registrar a compra ao mover o card para Ganho", () => {
  it("CA-B66-29: o servidor recusa mover para Ganho sem compra; o card fica na etapa de antes e nada vai ao Meta", async () => {
    const { card, contato } = await criarCard()
    const valores = metaEscuta()
    clienteDaVez = admin

    await expect(moverCard(card, "ganho")).rejects.toThrow(COMPRA_OBRIGATORIA_NO_GANHO)
    expect(await moverParaGanho(card, {} as never)).toEqual({ erro: COMPRA_OBRIGATORIA_NO_GANHO })
    expect(await moverParaGanho(card, compra(""))).toEqual({ erro: "Valor é obrigatório" })
    expect(await moverParaGanho(card, compra("0"))).toEqual({ erro: "Valor deve ser maior que zero" })

    expect(await etapaDe(card)).toBe("negociacao")
    expect(await comprasDe(contato)).toEqual([])
    expect(await temRecompra(contato)).toBe(false)
    expect(valores).toEqual([])
  })

  it("CA-B66-26: salvar a compra leva o card a Ganho, e a compra fica no contato com o valor informado", async () => {
    const { card, contato } = await criarCard()
    metaEscuta()
    clienteDaVez = admin

    expect(await moverParaGanho(card, compra("350,90", { pecas: "12", formaPagamento: "pix" }))).toEqual({})

    expect(await etapaDe(card)).toBe("ganho")
    expect(await comprasDe(contato)).toEqual([expect.objectContaining({ valor: 350.9, origem: "manual" })])
    // O que o Ganho já fazia continua: o contato ganha o card da Recompra
    expect(await temRecompra(contato)).toBe(true)
  })

  it("CA-B66-26: o atendente ganha o card dele registrando a compra na janela", async () => {
    const { card, contato } = await criarCard(atendenteId)
    metaEscuta()
    clienteDaVez = atendente

    expect(await moverParaGanho(card, compra("120", { atendenteId }))).toEqual({})

    expect(await etapaDe(card)).toBe("ganho")
    expect(await comprasDe(contato)).toEqual([expect.objectContaining({ valor: 120, atendente_id: atendenteId })])
  })

  it("CA-B66-29: quem não pode mover o card não registra compra por este caminho", async () => {
    const { card, contato } = await criarCard()
    clienteDaVez = atendente

    const resultado = await moverParaGanho(card, compra("120"))

    expect(resultado.erro).toBeTruthy()
    expect(await etapaDe(card)).toBe("negociacao")
    expect(await comprasDe(contato)).toEqual([])
  })

  it("CA-B66-28: a automação roda depois da compra: a conversão leva os R$ 500,00 registrados no movimento", async () => {
    const { card } = await criarCard()
    const valores = metaEscuta()
    clienteDaVez = admin

    expect(await moverParaGanho(card, compra("500"))).toEqual({})

    expect(valores).toEqual([500])
  })

  // A compra do pedido do catálogo é uma linha de `contact_purchases` como as outras (só
  // muda a origem, que exige o pedido): aqui a compra recente é uma lançada antes.
  it("CA-B66-30: com compra recente já registrada, 'É esta venda' move o card sem compra nova e a conversão leva o valor dela", async () => {
    const { card, contato } = await criarCard()
    const { error } = await service.from("contact_purchases").insert({ workspace_id: empresa, contact_id: contato, data: dia(2), valor: 640, origem: "externa" })
    expect(error).toBeNull()
    const valores = metaEscuta()
    clienteDaVez = admin

    const { compra: recente } = await compraRecenteDoCard(card)
    expect(recente).toMatchObject({ valor: 640, origem: "externa", data: dia(2) })
    expect(await moverParaGanho(card, { compraId: recente!.id })).toEqual({})

    expect(await etapaDe(card)).toBe("ganho")
    expect(await comprasDe(contato)).toHaveLength(1)
    expect(valores).toEqual([640])
  })

  it("CA-B66-30: compra de mais de 7 dias, ou de outro contato, não serve como 'esta venda'", async () => {
    const { card, contato } = await criarCard()
    const outro = await criarCard()
    const antiga = (await service.from("contact_purchases").insert({ workspace_id: empresa, contact_id: contato, data: dia(8), valor: 90 }).select("id").single()).data!.id
    const deOutro = (await service.from("contact_purchases").insert({ workspace_id: empresa, contact_id: outro.contato, data: dia(), valor: 90 }).select("id").single()).data!.id
    clienteDaVez = admin

    expect((await compraRecenteDoCard(card)).compra).toBeNull()
    expect(await moverParaGanho(card, { compraId: antiga })).toEqual({ erro: COMPRA_NAO_E_MAIS_RECENTE })
    expect(await moverParaGanho(card, { compraId: deOutro })).toEqual({ erro: COMPRA_NAO_E_MAIS_RECENTE })
    expect(await etapaDe(card)).toBe("negociacao")
  })

  it("CA-B66-31: 'Registrar outra compra' cria a compra nova, move o card e a conversão leva o valor novo", async () => {
    const { card, contato } = await criarCard()
    await service.from("contact_purchases").insert({ workspace_id: empresa, contact_id: contato, data: dia(), valor: 300 })
    const valores = metaEscuta()
    clienteDaVez = admin

    expect(await moverParaGanho(card, compra("800"))).toEqual({})

    expect(await etapaDe(card)).toBe("ganho")
    expect((await comprasDe(contato)).map((c) => c.valor)).toEqual([300, 800])
    expect(valores).toEqual([800])
  })

  it("CA-B66-31: a conversão leva a compra desta venda mesmo com data anterior à de outra compra recente", async () => {
    const { card, contato } = await criarCard()
    await service.from("contact_purchases").insert({ workspace_id: empresa, contact_id: contato, data: dia(), valor: 300 })
    const valores = metaEscuta()
    clienteDaVez = admin

    expect(await moverParaGanho(card, compra("800", { data: dia(1) }))).toEqual({})

    expect(valores).toEqual([800])
  })

  it("CA-B66-30: 'É esta venda' leva o valor da compra confirmada, mesmo havendo outra mais nova", async () => {
    const { card, contato } = await criarCard()
    const confirmada = (await service.from("contact_purchases").insert({ workspace_id: empresa, contact_id: contato, data: dia(3), valor: 640 }).select("id").single()).data!.id
    await service.from("contact_purchases").insert({ workspace_id: empresa, contact_id: contato, data: dia(), valor: 50 })
    const valores = metaEscuta()
    clienteDaVez = admin

    expect(await moverParaGanho(card, { compraId: confirmada })).toEqual({})

    expect(valores).toEqual([640])
  })

  it("CA-B66-26: dois pedidos seguidos para o mesmo card registram a venda uma vez só", async () => {
    const { card, contato } = await criarCard()
    metaEscuta()
    clienteDaVez = admin

    const respostas = await Promise.all([moverParaGanho(card, compra("200")), moverParaGanho(card, compra("200"))])

    expect(respostas.filter((r) => !r.erro)).toHaveLength(1)
    expect(await etapaDe(card)).toBe("ganho")
    expect(await comprasDe(contato)).toHaveLength(1)
  })

  it("CA-B66-29: campo da compra com tipo errado, por fora da tela, é recusado em português", async () => {
    const { card } = await criarCard()
    clienteDaVez = admin
    expect(await moverParaGanho(card, { compra: null } as never)).toEqual({ erro: "Dados da compra inválidos" })
    expect(await etapaDe(card)).toBe("negociacao")
  })

  it("CA-B66-25: as outras etapas do funil de Entrada continuam movendo sem compra", async () => {
    const { card, contato } = await criarCard()
    clienteDaVez = admin

    await moverCard(card, "nutricao")
    expect(await etapaDe(card)).toBe("nutricao")
    expect(await comprasDe(contato)).toEqual([])
  })
})
