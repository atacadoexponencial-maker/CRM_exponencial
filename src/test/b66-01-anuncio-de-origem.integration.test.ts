// @vitest-environment node
// B66-01 — anúncio de origem do contato. Bate no banco de teste: chama o POST do webhook
// da Meta, assinado como ela assina, e confere o que ficou gravado no contato.

import { createClient } from "@supabase/supabase-js"
import { createHmac } from "node:crypto"
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from "vitest"
import { NextRequest } from "next/server"

// O webhook não pode chamar a fila de automações nem transmitir no tempo real aqui.
vi.mock("@/lib/automacoes/fila", () => ({ dispararAutomacoes: vi.fn().mockResolvedValue(undefined) }))
vi.mock("@/lib/whatsapp/realtime", () => ({ transmitirMensagem: vi.fn().mockResolvedValue(undefined) }))

import { POST } from "@/app/api/webhooks/whatsapp/route"

const SEGREDO = "segredo-da-meta-b66-01"
const service = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const ts = Date.now()
const ID_DO_NUMERO = `pn_b66_01_${ts}`
const TELEFONE = `55318${String(ts).slice(-8)}`
let empresa = "", conexao = ""

beforeAll(async () => {
  empresa = (await service.from("workspaces").insert({ name: `[TESTE] B66-01 ${ts}` }).select("id").single()).data!.id
  conexao = (await service.from("whatsapp_connections").insert({
    workspace_id: empresa, canal: "meta", status: "connected", phone_number: `55119${String(ts).slice(-8)}`,
    display_name: "Loja B66-01", phone_number_id: ID_DO_NUMERO, waba_id: `waba_b66_01_${ts}`, access_token: "token-b66-01",
  }).select("id").single()).data!.id
}, 60_000)

afterEach(() => {
  vi.unstubAllEnvs()
})

afterAll(async () => {
  await service.from("messages").delete().eq("workspace_id", empresa)
  await service.from("conversations").delete().eq("workspace_id", empresa)
  await service.from("pipeline_cards").delete().eq("workspace_id", empresa)
  await service.from("contacts").delete().eq("workspace_id", empresa)
  await service.from("whatsapp_connections").delete().eq("id", conexao)
  await service.from("workspaces").delete().eq("id", empresa)
}, 60_000)

let seq = 0
/** Uma mensagem de texto do cliente, como a Meta manda; `referral` só quando vem de anúncio. */
async function receber(texto: string, referral?: Record<string, string>, atrasoEmMinutos = 0) {
  vi.stubEnv("META_APP_SECRET", SEGREDO)
  seq += 1
  const segundos = 1798650000 + seq * 60 - atrasoEmMinutos * 60
  const corpo = JSON.stringify({
    object: "whatsapp_business_account",
    entry: [{
      changes: [{
        field: "messages",
        value: {
          metadata: { phone_number_id: ID_DO_NUMERO },
          contacts: [{ wa_id: TELEFONE, profile: { name: "Cliente B66-01" } }],
          messages: [{
            from: TELEFONE, id: `wamid.b66-01-${ts}-${seq}`, timestamp: String(segundos), type: "text",
            text: { body: texto }, ...(referral ? { referral } : {}),
          }],
        },
      }],
    }],
  })
  const assinatura = "sha256=" + createHmac("sha256", SEGREDO).update(corpo).digest("hex")
  const res = await POST(new NextRequest("http://localhost/api/webhooks/whatsapp", {
    method: "POST", body: corpo, headers: { "x-hub-signature-256": assinatura },
  }))
  expect(res.status).toBe(200)
  return new Date(segundos * 1000).toISOString()
}

async function origemDoContato() {
  const { data } = await service
    .from("contacts")
    .select("anuncio_clique, anuncio_titulo, anuncio_em, anuncio_connection_id")
    .eq("workspace_id", empresa)
    .eq("phone_number", TELEFONE)
    .single()
  return data
}

const mesmaHora = (a: string | null | undefined, b: string) => new Date(a ?? 0).getTime() === new Date(b).getTime()

describe("B66-01 — anúncio de origem do contato", { timeout: 60_000 }, () => {
  it("CA-B66-13: should guardar no contato o clique, o título e a data quando a mensagem vem de anúncio", async () => {
    const quando = await receber("Oi, vi o anúncio", {
      source_type: "ad", source_id: "120200000000001", source_url: "https://fb.me/abc",
      headline: "Atacado de moda feminina", body: "Peças a partir de R$ 19", ctwa_clid: "clique-um",
    })

    const origem = await origemDoContato()
    expect(origem?.anuncio_clique).toBe("clique-um")
    expect(origem?.anuncio_titulo).toBe("Atacado de moda feminina")
    expect(mesmaHora(origem?.anuncio_em, quando)).toBe(true)
    expect(origem?.anuncio_connection_id).toBe(conexao)
  })

  it("CA-B66-15: should manter o anúncio de origem quando chega mensagem comum, sem anúncio", async () => {
    const antes = await origemDoContato()
    expect(antes?.anuncio_clique).toBe("clique-um")

    await receber("Qual o valor do frete?")

    expect(await origemDoContato()).toEqual(antes)
  })

  it("CA-B66-14: should trocar pelo anúncio mais recente quando o contato chega por outro anúncio", async () => {
    const quando = await receber("Oi, quero o catálogo", {
      source_type: "ad", source_id: "120200000000002", headline: "Coleção de verão", ctwa_clid: "clique-dois",
    })

    const origem = await origemDoContato()
    expect(origem?.anuncio_clique).toBe("clique-dois")
    expect(origem?.anuncio_titulo).toBe("Coleção de verão")
    expect(mesmaHora(origem?.anuncio_em, quando)).toBe(true)
  })

  it("CA-B66-14: should manter o anúncio mais recente quando a Meta entrega atrasada a mensagem de um anúncio antigo", async () => {
    const antes = await origemDoContato()
    expect(antes?.anuncio_clique).toBe("clique-dois")

    await receber("Mensagem que ficou presa", { source_type: "ad", headline: "Anúncio antigo", ctwa_clid: "clique-velho" }, 600)

    expect(await origemDoContato()).toEqual(antes)
  })

  it("CA-B66-13: should recusar no banco o número de outra empresa como origem do contato", async () => {
    const outra = (await service.from("workspaces").insert({ name: `[TESTE] B66-01 outra ${ts}` }).select("id").single()).data!.id
    const conexaoDeFora = (await service.from("whatsapp_connections").insert({
      workspace_id: outra, canal: "meta", status: "connected", phone_number: `55219${String(ts).slice(-8)}`,
      display_name: "Loja de fora", phone_number_id: `pn_b66_01_fora_${ts}`, waba_id: `waba_b66_01_fora_${ts}`, access_token: "token-de-fora",
    }).select("id").single()).data!.id
    try {
      const { error } = await service.from("contacts").update({ anuncio_connection_id: conexaoDeFora })
        .eq("workspace_id", empresa).eq("phone_number", TELEFONE)
      expect(error).not.toBeNull()
      expect((await origemDoContato())?.anuncio_connection_id).toBe(conexao)
    } finally {
      await service.from("whatsapp_connections").delete().eq("id", conexaoDeFora)
      await service.from("workspaces").delete().eq("id", outra)
    }
  })
})
