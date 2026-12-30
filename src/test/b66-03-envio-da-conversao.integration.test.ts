// @vitest-environment node
// B66-03 — o envio da conversão ao Meta pela automação. Bate no banco de teste com duas
// empresas; a Meta é um fetch espião (o resto da rede, o Supabase, passa).

import { createClient } from "@supabase/supabase-js"
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from "vitest"
import { executarAcao } from "@/lib/automacoes/acoes"
import type { ContextoDaExecucao, GatilhoAutomacao } from "@/lib/automacoes/contexto"
import { passosDoCaminho, resultadoDoCaminho } from "@/lib/automacoes/execucoes"
import { percorrerFluxo, type BlocoAcao, type Fluxo } from "@/lib/fluxo-automacao"
import { carregarOpcoesEditor } from "@/app/(auth)/configuracoes/automacoes/opcoes-editor"

const service = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const ts = Date.now()
const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date())
const haDias = (dias: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(Date.now() - dias * 86_400_000))

interface Empresa { id: string; conexao: string; waba: string; dataset: string; token: string }
let a: Empresa, b: Empresa
let seq = 0

async function criarEmpresa(letra: string): Promise<Empresa> {
  const id = (await service.from("workspaces").insert({ name: `[TESTE] B66-03 ${letra} ${ts}` }).select("id").single()).data!.id
  const waba = `waba_b66_03_${letra}_${ts}`, dataset = `dataset_b66_03_${letra}_${ts}`, token = `token-b66-03-${letra}`
  const { data, error } = await service.from("whatsapp_connections").insert({
    workspace_id: id, canal: "meta", status: "connected", phone_number: `5511${letra === "a" ? 7 : 6}${String(ts).slice(-8)}`,
    display_name: `Loja ${letra}`, phone_number_id: `pn_b66_03_${letra}_${ts}`, waba_id: waba, access_token: token, meta_dataset_id: dataset,
  }).select("id").single()
  if (error) throw new Error(error.message)
  return { id, conexao: data.id, waba, dataset, token }
}

/** Um contato da empresa; com `clique`, veio de anúncio pelo número dela. */
async function criarContato(empresa: Empresa, clique: string | null): Promise<string> {
  seq += 1
  const { data, error } = await service.from("contacts").insert({
    workspace_id: empresa.id, name: `Contato ${seq}`, phone_number: `55119${String(ts + seq).slice(-8)}`,
    ...(clique ? { anuncio_clique: clique, anuncio_titulo: "Coleção de verão", anuncio_em: new Date().toISOString(), anuncio_connection_id: empresa.conexao } : {}),
  }).select("id").single()
  if (error) throw new Error(error.message)
  return data.id
}

async function registrarCompra(empresa: Empresa, contato: string, valor: number, data = hoje): Promise<string> {
  const { data: compra, error } = await service.from("contact_purchases")
    .insert({ workspace_id: empresa.id, contact_id: contato, data, valor }).select("id").single()
  if (error) throw new Error(error.message)
  return compra.id
}

beforeAll(async () => {
  a = await criarEmpresa("a")
  b = await criarEmpresa("b")
}, 60_000)

afterEach(() => {
  vi.unstubAllGlobals()
})

afterAll(async () => {
  for (const empresa of [a, b]) {
    if (!empresa) continue
    await service.from("contact_purchases").delete().eq("workspace_id", empresa.id)
    await service.from("contact_tags").delete().eq("workspace_id", empresa.id)
    await service.from("contacts").delete().eq("workspace_id", empresa.id)
    await service.from("whatsapp_connections").delete().eq("id", empresa.conexao)
    await service.from("workspaces").delete().eq("id", empresa.id)
  }
}, 60_000)

interface Chamada { url: string; token: string | null; corpo: { data: Array<Record<string, unknown>>; partner_agent?: string } }

/** A Meta responde ao envio do evento; devolve o que ela recebeu. */
function metaResponde(status = 200, corpo: unknown = { events_received: 1 }) {
  const real = globalThis.fetch
  const chamadas: Chamada[] = []
  vi.stubGlobal("fetch", async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = String(entrada instanceof Request ? entrada.url : entrada)
    if (!url.includes("graph.facebook.com")) return real(entrada, init)
    chamadas.push({
      url,
      token: new Headers(init?.headers).get("authorization"),
      corpo: JSON.parse(String(init?.body ?? "{}")),
    })
    return new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } })
  })
  return chamadas
}

const bloco = (evento = "Purchase"): BlocoAcao => ({
  id: "conv", tipo: "acao", acao: "enviar_conversao_meta", parametros: { evento }, posicao: { x: 0, y: 0 },
})

function contextoDe(empresa: Empresa, contato: string): ContextoDaExecucao {
  const gatilho: GatilhoAutomacao = {
    tipo: "card_movido", workspaceId: empresa.id, contactId: contato, cardId: "card-b66-03", funil: "entrada", etapa: "ganho",
  }
  return { supabase: service, gatilho, regra: { id: "regra-b66-03", nome: "Avisar o Meta" } } as unknown as ContextoDaExecucao
}

/** gatilho → conversão → adicionar tag: roda o fluxo inteiro, como o motor, e devolve o caminho e os passos. */
async function rodarFluxo(empresa: Empresa, contato: string) {
  const fluxo: Fluxo = {
    blocos: [
      { id: "g", tipo: "gatilho", gatilho: "card_movido", parametros: { funil: "entrada", etapa: "ganho" }, posicao: { x: 0, y: 0 } },
      bloco(),
      { id: "tag", tipo: "acao", acao: "adicionar_tag", parametros: { tag: `b66-03-${ts}` }, posicao: { x: 0, y: 300 } },
    ],
    ligacoes: [{ de: "g", saida: "proximo", para: "conv" }, { de: "conv", saida: "proximo", para: "tag" }],
  }
  const contexto = contextoDe(empresa, contato)
  const caminho = await percorrerFluxo(fluxo, {
    avaliarVerificacao: async () => true,
    executarAcao: (acao) => executarAcao(contexto, acao),
  })
  const passos = passosDoCaminho(fluxo, caminho)
  const tags = (await service.from("contact_tags").select("tag").eq("contact_id", contato)).data ?? []
  return { caminho, passo: passos.find((p) => p.bloco.id === "conv")!, seguiu: tags.length === 1 }
}

describe("B66-03 — envio da conversão ao Meta", () => {
  it("CA-B66-05: contato que veio de anúncio tem o evento 'Compra' enviado com o clique dele, e o histórico diz 'Conversão enviada ao Meta'", async () => {
    const contato = await criarContato(a, "clique-ca05")
    await registrarCompra(a, contato, 100)
    const chamadas = metaResponde()

    const { caminho, passo, seguiu } = await rodarFluxo(a, contato)

    expect(chamadas).toHaveLength(1)
    expect(chamadas[0].url).toMatch(new RegExp(`/${a.dataset}/events$`))
    expect(chamadas[0].token).toBe(`Bearer ${a.token}`)
    expect(chamadas[0].corpo.data[0]).toMatchObject({
      event_name: "Purchase",
      action_source: "business_messaging",
      messaging_channel: "whatsapp",
      user_data: { whatsapp_business_account_id: a.waba, ctwa_clid: "clique-ca05" },
    })
    expect(Math.abs((chamadas[0].corpo.data[0].event_time as number) - Date.now() / 1000)).toBeLessThan(120)
    expect(passo).toMatchObject({ ok: true, nota: "Conversão enviada ao Meta" })
    expect(resultadoDoCaminho(caminho)).toBe("concluida")
    expect(seguiu).toBe(true)
  })

  it("CA-B66-05: o evento escolhido no bloco é o que o Meta recebe", async () => {
    const contato = await criarContato(a, "clique-ca05-lead")
    const chamadas = metaResponde()
    await executarAcao(contextoDe(a, contato), bloco("QualifiedLead"))
    expect(chamadas[0].corpo.data[0].event_name).toBe("QualifiedLead")
  })

  it("CA-B66-06: o evento leva o valor da compra mais recente dos últimos 7 dias, em reais", async () => {
    const contato = await criarContato(a, "clique-ca06")
    await registrarCompra(a, contato, 999, haDias(30))
    await registrarCompra(a, contato, 150.5, haDias(3))
    await registrarCompra(a, contato, 432.1, hoje)
    const chamadas = metaResponde()

    const resultado = await executarAcao(contextoDe(a, contato), bloco())

    expect(chamadas[0].corpo.data[0].custom_data).toEqual({ currency: "BRL", value: 432.1 })
    expect(resultado).toEqual({ ok: true, nota: "Conversão enviada ao Meta" })
  })

  it("CA-B66-06: sem compra nos últimos 7 dias, o evento sai sem valor e o histórico diz 'enviada sem valor'", async () => {
    const contato = await criarContato(a, "clique-ca06-sem")
    await registrarCompra(a, contato, 999, haDias(8))
    const chamadas = metaResponde()

    const resultado = await executarAcao(contextoDe(a, contato), bloco())

    expect(chamadas).toHaveLength(1)
    expect(chamadas[0].corpo.data[0]).not.toHaveProperty("custom_data")
    expect(resultado).toEqual({ ok: true, nota: "Conversão enviada ao Meta: enviada sem valor" })
  })

  it("CA-B66-07: contato que não veio de anúncio não gera envio, o histórico explica e o fluxo segue", async () => {
    const contato = await criarContato(a, null)
    await registrarCompra(a, contato, 100)
    const chamadas = metaResponde()

    const { caminho, passo, seguiu } = await rodarFluxo(a, contato)

    expect(chamadas).toHaveLength(0)
    expect(passo).toMatchObject({ ok: true, nota: "Não enviada: o contato não veio de anúncio" })
    expect(resultadoDoCaminho(caminho)).toBe("concluida")
    expect(seguiu).toBe(true)
  })

  it("CA-B66-08: com os eventos do Meta desligados, nada é enviado, o histórico explica e o fluxo segue", async () => {
    const contato = await criarContato(a, "clique-ca08")
    const semAnuncio = await criarContato(a, null)
    await service.from("whatsapp_connections").update({ meta_dataset_id: null }).eq("id", a.conexao)
    const chamadas = metaResponde()
    try {
      const { passo, seguiu } = await rodarFluxo(a, contato)
      expect(passo).toMatchObject({ ok: true, nota: "Não enviada: os eventos do Meta não estão ligados" })
      expect(seguiu).toBe(true)
      // Empresa que nunca ligou, contato sem anúncio: o motivo é o Meta desligado
      expect(await executarAcao(contextoDe(a, semAnuncio), bloco())).toEqual({ ok: true, nota: "Não enviada: os eventos do Meta não estão ligados" })
      expect(chamadas).toHaveLength(0)
    } finally {
      await service.from("whatsapp_connections").update({ meta_dataset_id: a.dataset }).eq("id", a.conexao)
    }
  })

  it("CA-B66-03: o editor sabe, pelo servidor, se a empresa ligou os eventos do Meta", async () => {
    type Banco = Parameters<typeof carregarOpcoesEditor>[0]
    expect((await carregarOpcoesEditor(service as unknown as Banco, a.id)).eventosDoMetaLigados).toBe(true)
    await service.from("whatsapp_connections").update({ meta_dataset_id: null }).eq("id", a.conexao)
    try {
      expect((await carregarOpcoesEditor(service as unknown as Banco, a.id)).eventosDoMetaLigados).toBe(false)
    } finally {
      await service.from("whatsapp_connections").update({ meta_dataset_id: a.dataset }).eq("id", a.conexao)
    }
  })

  it("CA-B66-09: a recusa do Meta vira falha no histórico, com o motivo em português, e o fluxo segue", async () => {
    const contato = await criarContato(a, "clique-ca09")
    metaResponde(400, { error: { code: 190, message: "Error validating access token: Session has expired" } })

    const { caminho, passo, seguiu } = await rodarFluxo(a, contato)

    expect(passo.ok).toBe(false)
    expect(passo.motivo).toBe("Falhou: o Meta recusou a conversão (a conexão do número venceu. Reconecte o número)")
    expect(passo.motivo).not.toMatch(/Session|access token/)
    expect(resultadoDoCaminho(caminho)).toBe("falhou")
    expect(seguiu).toBe(true)
  })

  it("CA-B66-09: permissão retirada também aparece em português", async () => {
    const contato = await criarContato(a, "clique-ca09-perm")
    metaResponde(403, { error: { code: 200, message: "Permissions error" } })
    expect(await executarAcao(contextoDe(a, contato), bloco())).toEqual({
      ok: false,
      motivo: "Falhou: o Meta recusou a conversão (a conexão do número não tem permissão para eventos. Reconecte o número)",
    })
  })

  it("CA-B66-09: Meta fora do ar vira falha no histórico e o fluxo segue", async () => {
    const contato = await criarContato(a, "clique-ca09-fora")
    const real = globalThis.fetch
    vi.stubGlobal("fetch", async (entrada: RequestInfo | URL, init?: RequestInit) => {
      if (String(entrada instanceof Request ? entrada.url : entrada).includes("graph.facebook.com")) throw new TypeError("fetch failed")
      return real(entrada, init)
    })

    const { passo, seguiu } = await rodarFluxo(a, contato)

    expect(passo).toMatchObject({ ok: false, motivo: "Falhou: o Meta não respondeu" })
    expect(seguiu).toBe(true)
  })

  it("CA-B66-06: sem conseguir ler a compra, a conversão não sai sem valor: falha e nada vai ao Meta", async () => {
    const contato = await criarContato(a, "clique-ca06-erro")
    const chamadas = metaResponde()
    // O banco falha só na leitura das compras
    const comFalha = {
      from: (tabela: string) =>
        tabela === "contact_purchases" ? service.from("tabela_que_nao_existe_b66_03") : service.from(tabela),
    }
    const contexto = { ...contextoDe(a, contato), supabase: comFalha } as unknown as ContextoDaExecucao

    expect(await executarAcao(contexto, bloco())).toEqual({ ok: false, motivo: "Erro ao consultar o banco" })
    expect(chamadas).toHaveLength(0)
  })

  it("CA-B66-10: o mesmo envio repetido leva o mesmo identificador de evento; outra venda leva outro", async () => {
    const contato = await criarContato(a, "clique-ca10")
    await registrarCompra(a, contato, 100, haDias(1))
    const chamadas = metaResponde()

    await executarAcao(contextoDe(a, contato), bloco())
    await executarAcao(contextoDe(a, contato), bloco())
    await registrarCompra(a, contato, 200, hoje)
    await executarAcao(contextoDe(a, contato), bloco())

    const ids = chamadas.map((c) => c.corpo.data[0].event_id)
    expect(ids[0]).toEqual(expect.any(String))
    expect(ids[1]).toBe(ids[0])
    expect(ids[2]).not.toBe(ids[0])
  })

  it("CA-B66-11: a conversão da empresa A sai só pelo conjunto de dados e pelo token da A", async () => {
    const contato = await criarContato(a, "clique-ca11")
    await registrarCompra(a, contato, 100)
    const contatoDaB = await criarContato(b, "clique-da-b")
    await registrarCompra(b, contatoDaB, 777)
    const chamadas = metaResponde()

    await executarAcao(contextoDe(a, contato), bloco())

    expect(chamadas).toHaveLength(1)
    const enviado = JSON.stringify(chamadas[0])
    expect(chamadas[0].url).toContain(a.dataset)
    for (const daB of [b.dataset, b.token, b.waba, "clique-da-b", "777"]) expect(enviado).not.toContain(daB)
  })

  it("CA-B66-11: a automação da empresa A não envia a conversão de um contato da empresa B", async () => {
    const contatoDaB = await criarContato(b, "clique-da-b-2")
    const chamadas = metaResponde()

    const resultado = await executarAcao(contextoDe(a, contatoDaB), bloco())

    expect(chamadas).toHaveLength(0)
    expect(resultado).toEqual({ ok: true, nota: "Não enviada: o contato não veio de anúncio" })
  })
})
