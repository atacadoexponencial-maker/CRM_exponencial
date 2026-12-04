// Mensagem recebida pelo gateway virando contato, conversa e mensagem (B6-02).
// Banco e transmissão mockados: nada toca o Supabase.

import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@/lib/whatsapp/realtime", () => ({
  transmitirMensagem: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/lib/whatsapp/foto-de-perfil", () => ({ buscarEGuardarFotoDoContato: vi.fn().mockResolvedValue("guardada") }))

// `after` do Next: fora de uma requisição ele lança, e o trabalho roda na hora.
// Com `capturar` ligado, faz como na Vercel: guarda o trabalho para depois da resposta.
const depois = vi.hoisted(() => ({ capturar: null as null | Array<() => Promise<void>> }))
vi.mock("next/server", () => ({
  after: (trabalho: () => Promise<void>) => {
    if (!depois.capturar) throw new Error("after fora de uma requisição")
    depois.capturar.push(trabalho)
  },
}))
vi.mock("@/lib/automacoes/fila", () => ({
  dispararAutomacoes: vi.fn().mockResolvedValue(undefined),
}))

import { transmitirMensagem } from "@/lib/whatsapp/realtime"
import { dispararAutomacoes } from "@/lib/automacoes/fila"
import { buscarEGuardarFotoDoContato } from "@/lib/whatsapp/foto-de-perfil"
import {
  identificadorDoContato,
  PREFIXO_LID,
  registrarMensagemRecebida,
  traduzirConteudo,
  traduzirTexto,
  type EventoMensagemRecebida,
} from "@/lib/whatsapp/recebimento"
import type { createServiceClient } from "@/integrations/supabase/service"

const WORKSPACE = "11111111-1111-1111-1111-111111111111"
const RECEBIDO_EM = "2026-09-17T14:32:07.412Z"

const TEXTO: EventoMensagemRecebida = {
  message_id: "3EB0C767D26B8F3A1B",
  from: "5511999998888",
  from_is_lid: false,
  type: "text",
  text: "Bom dia, tem no atacado?",
}

type Estado = {
  contato?: { id: string; name?: string | null } | null
  conversaAberta?: { id: string; unread_count: number; whatsapp_connection_id?: string | null } | null
  /** 20/10: conversa resolvida do contato, reaberta quando ele escreve de novo. */
  conversaResolvida?: { id: string; unread_count: number; assigned_to?: string | null; whatsapp_connection_id?: string | null } | null
  mensagemCitada?: { id: string } | null
  /** B11-04: `false` faz o insert da mensagem falhar. */
  mensagemGravada?: boolean
}

/**
 * Supabase falso que registra o que foi escrito. Cada tabela devolve só os
 * métodos que o módulo usa — se ele chamar outra coisa, o teste quebra, o que é
 * o comportamento desejado.
 */
function supabaseFalso({ contato = null, conversaAberta = null, conversaResolvida = null, mensagemCitada = null, mensagemGravada = true }: Estado = {}) {
  const escritas: Array<{ tabela: string; operacao: string; linha: unknown }> = []

  function registra(tabela: string, operacao: string, linha: unknown) {
    escritas.push({ tabela, operacao, linha })
  }

  const client = {
    from: vi.fn((tabela: string) => {
      if (tabela === "contacts") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: contato }),
          update: vi.fn((linha: unknown) => {
            registra("contacts", "update", linha)
            return { eq: vi.fn().mockResolvedValue({ error: null }) }
          }),
          insert: vi.fn((linha: unknown) => {
            registra("contacts", "insert", linha)
            return {
              select: vi.fn().mockReturnThis(),
              single: vi.fn().mockResolvedValue({ data: { id: "contato-novo" }, error: null }),
            }
          }),
        }
      }

      if (tabela === "conversations") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          in: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          // A busca da conversa aberta devolve LISTA: a escolha é por número
          // dono, e pode haver mais de uma caixa do mesmo contato.
          limit: vi.fn().mockResolvedValue({
            data: [
              ...(conversaAberta ? [{ whatsapp_connection_id: null, status: "em_atendimento", assigned_to: null, ...conversaAberta }] : []),
              ...(conversaResolvida ? [{ whatsapp_connection_id: null, status: "resolvida", assigned_to: null, ...conversaResolvida }] : []),
            ],
          }),
          update: vi.fn((linha: unknown) => {
            registra("conversations", "update", linha)
            return { eq: vi.fn().mockResolvedValue({ error: null }) }
          }),
          insert: vi.fn((linha: unknown) => {
            registra("conversations", "insert", linha)
            return {
              select: vi.fn().mockReturnThis(),
              single: vi.fn().mockResolvedValue({ data: { id: "conversa-nova" }, error: null }),
            }
          }),
        }
      }

      if (tabela === "messages") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: mensagemCitada }),
          insert: vi.fn((linha: unknown) => {
            registra("messages", "insert", linha)
            return {
              select: vi.fn().mockReturnThis(),
              single: vi.fn().mockResolvedValue(
                mensagemGravada
                  ? { data: { id: "mensagem-nova" }, error: null }
                  : { data: null, error: { code: "23505", message: "duplicate key" } }
              ),
            }
          }),
        }
      }

      throw new Error(`tabela inesperada no teste: ${tabela}`)
    }),
  }

  return { supabase: client as unknown as ReturnType<typeof createServiceClient>, escritas }
}

function escritaDe(escritas: Array<{ tabela: string; operacao: string; linha: unknown }>, tabela: string, operacao: string) {
  return escritas.find((e) => e.tabela === tabela && e.operacao === operacao)?.linha as
    | Record<string, unknown>
    | undefined
}

describe("contato e conversa", () => {
  beforeEach(() => vi.clearAllMocks())

  it("número desconhecido cria contato, abre conversa e grava a mensagem", async () => {
    const { supabase, escritas } = supabaseFalso()

    const resultado = await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: TEXTO,
      recebidoEm: RECEBIDO_EM,
    })

    expect(escritaDe(escritas, "contacts", "insert")).toEqual({
      workspace_id: WORKSPACE,
      phone_number: "5511999998888",
      name: null,
    })
    expect(escritaDe(escritas, "conversations", "insert")).toMatchObject({
      workspace_id: WORKSPACE,
      contact_id: "contato-novo",
      status: "em_espera",
      unread_count: 1,
      last_message_text: TEXTO.text,
      last_message_at: RECEBIDO_EM,
    })
    expect(escritaDe(escritas, "messages", "insert")).toMatchObject({
      conversation_id: "conversa-nova",
      workspace_id: WORKSPACE,
      direction: "recebida",
      type: "texto",
      content: TEXTO.text,
      wamid: TEXTO.message_id,
      created_at: RECEBIDO_EM,
    })
    expect(resultado.conversaCriada).toBe(true)
  })

  it("contato conhecido com conversa aberta reusa a conversa e incrementa não lidas", async () => {
    const { supabase, escritas } = supabaseFalso({
      contato: { id: "contato-1" },
      conversaAberta: { id: "conversa-1", unread_count: 4 },
    })

    const resultado = await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: TEXTO,
      recebidoEm: RECEBIDO_EM,
    })

    expect(escritaDe(escritas, "contacts", "insert")).toBeUndefined()
    expect(escritaDe(escritas, "conversations", "insert")).toBeUndefined()
    expect(escritaDe(escritas, "conversations", "update")).toEqual({
      last_message_text: TEXTO.text,
      last_message_at: RECEBIDO_EM,
      unread_count: 5,
      // Conversa sem dono e evento sem conexão: segue sem dono.
      whatsapp_connection_id: null,
    })
    expect(resultado.conversaCriada).toBe(false)
  })

  it("20/10: mensagem depois de resolvida reabre a mesma conversa, em vez de criar outra", async () => {
    const { supabase, escritas } = supabaseFalso({
      contato: { id: "contato-1" },
      conversaResolvida: { id: "conversa-1", unread_count: 0, assigned_to: "atendente-1" },
    })

    const resultado = await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })

    expect(escritaDe(escritas, "conversations", "insert")).toBeUndefined()
    expect(escritaDe(escritas, "conversations", "update")).toMatchObject({ status: "em_atendimento", unread_count: 1 })
    expect(resultado).toMatchObject({ conversationId: "conversa-1", conversaCriada: false })
  })

  it("20/10: resolvida sem atendente volta para em espera; com aberta, a aberta ganha", async () => {
    const semAtendente = supabaseFalso({ contato: { id: "contato-1" }, conversaResolvida: { id: "r", unread_count: 0 } })
    await registrarMensagemRecebida({ supabase: semAtendente.supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })
    expect(escritaDe(semAtendente.escritas, "conversations", "update")).toMatchObject({ status: "em_espera" })

    const comAberta = supabaseFalso({
      contato: { id: "contato-1" },
      conversaAberta: { id: "aberta", unread_count: 2 },
      conversaResolvida: { id: "r", unread_count: 0 },
    })
    const resultado = await registrarMensagemRecebida({ supabase: comAberta.supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })
    expect(resultado.conversationId).toBe("aberta")
    expect(escritaDe(comAberta.escritas, "conversations", "update")).not.toHaveProperty("status")
  })

  it("wamid do gateway grava na mesma coluna que a Meta usa", async () => {
    const { supabase, escritas } = supabaseFalso({ contato: { id: "c" }, conversaAberta: { id: "v", unread_count: 0 } })

    await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })

    expect(escritaDe(escritas, "messages", "insert")?.wamid).toBe(TEXTO.message_id)
  })
})

describe("nome de perfil do WhatsApp (push_name)", () => {
  beforeEach(() => vi.clearAllMocks())

  it("contato novo nasce com o nome de perfil, sem espaços nas pontas", async () => {
    const { supabase, escritas } = supabaseFalso()
    await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: { ...TEXTO, push_name: "  Maria Souza " },
      recebidoEm: RECEBIDO_EM,
    })
    expect(escritaDe(escritas, "contacts", "insert")?.name).toBe("Maria Souza")
  })

  it("contato que já existe sem nome ganha o nome de perfil", async () => {
    const { supabase, escritas } = supabaseFalso({
      contato: { id: "contato-1", name: null },
      conversaAberta: { id: "conversa-1", unread_count: 0 },
    })
    await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: { ...TEXTO, push_name: "Maria" },
      recebidoEm: RECEBIDO_EM,
    })
    expect(escritaDe(escritas, "contacts", "update")).toEqual({ name: "Maria" })
  })

  it("nome que o contato já tem nunca é trocado pelo de perfil", async () => {
    const { supabase, escritas } = supabaseFalso({
      contato: { id: "contato-1", name: "Maria (Loja Centro)" },
      conversaAberta: { id: "conversa-1", unread_count: 0 },
    })
    await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: { ...TEXTO, push_name: "Mari 💜" },
      recebidoEm: RECEBIDO_EM,
    })
    expect(escritaDe(escritas, "contacts", "update")).toBeUndefined()
  })

  it("sem nome de perfil (ausente ou só espaços), nada muda", async () => {
    const semNome = supabaseFalso()
    await registrarMensagemRecebida({ supabase: semNome.supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })
    expect(escritaDe(semNome.escritas, "contacts", "insert")?.name).toBeNull()

    const vazio = supabaseFalso({ contato: { id: "contato-1", name: null }, conversaAberta: { id: "v", unread_count: 0 } })
    await registrarMensagemRecebida({
      supabase: vazio.supabase,
      workspaceId: WORKSPACE,
      evento: { ...TEXTO, push_name: "   " },
      recebidoEm: RECEBIDO_EM,
    })
    expect(escritaDe(vazio.escritas, "contacts", "update")).toBeUndefined()
  })
})

describe("automações", () => {
  beforeEach(() => vi.clearAllMocks())

  it("abrir conversa dispara conversa_criada", async () => {
    const { supabase } = supabaseFalso()

    await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })

    expect(dispararAutomacoes).toHaveBeenCalledWith({
      tipo: "conversa_criada",
      workspaceId: WORKSPACE,
      contactId: "contato-novo",
      conversationId: "conversa-nova",
    })
  })

  it("20/10: conversa reaberta não dispara conversa_criada, só mensagem_recebida", async () => {
    const { supabase } = supabaseFalso({ contato: { id: "contato-1" }, conversaResolvida: { id: "conversa-1", unread_count: 0 } })

    await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })

    expect(vi.mocked(dispararAutomacoes).mock.calls.map(([g]) => g.tipo)).toEqual(["mensagem_recebida"])
  })

  it("B11-04: mensagem em conversa já aberta não dispara conversa_criada, só mensagem_recebida", async () => {
    const { supabase } = supabaseFalso({
      contato: { id: "contato-1" },
      conversaAberta: { id: "conversa-1", unread_count: 1 },
    })

    await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })

    expect(dispararAutomacoes).toHaveBeenCalledTimes(1)
    expect(dispararAutomacoes).toHaveBeenCalledWith({
      tipo: "mensagem_recebida",
      workspaceId: WORKSPACE,
      contactId: "contato-1",
      conversationId: "conversa-1",
      messageId: "mensagem-nova",
      tipoMensagem: "texto",
      texto: TEXTO.text,
    })
  })

  it("B11-04: conversa nova: conversa_criada entra na fila antes, e mensagem_recebida depois de gravar", async () => {
    const { supabase, escritas } = supabaseFalso()
    const gravouAntesDoDisparo: boolean[] = []
    vi.mocked(dispararAutomacoes).mockImplementation(async (gatilho) => {
      if (gatilho.tipo === "mensagem_recebida") gravouAntesDoDisparo.push(Boolean(escritaDe(escritas, "messages", "insert")))
    })

    await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })
    vi.mocked(dispararAutomacoes).mockResolvedValue(undefined)

    expect(vi.mocked(dispararAutomacoes).mock.calls.map(([g]) => g.tipo)).toEqual(["conversa_criada", "mensagem_recebida"])
    expect(gravouAntesDoDisparo).toEqual([true])
  })

  it("B11-04: mensagem que não foi gravada (reentrega) não dispara mensagem_recebida", async () => {
    const { supabase } = supabaseFalso({
      contato: { id: "contato-1" },
      conversaAberta: { id: "conversa-1", unread_count: 1 },
      mensagemGravada: false,
    })

    await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })

    expect(dispararAutomacoes).not.toHaveBeenCalled()
  })

  describe("B11-04: o tipo e o texto que as regras leem", () => {
    const disparoDe = async (evento: EventoMensagemRecebida) => {
      const { supabase } = supabaseFalso({ contato: { id: "c" }, conversaAberta: { id: "v", unread_count: 0 } })
      await registrarMensagemRecebida({
        supabase,
        workspaceId: WORKSPACE,
        evento,
        recebidoEm: RECEBIDO_EM,
        conteudo: traduzirConteudo(evento, null),
      })
      return vi.mocked(dispararAutomacoes).mock.calls.at(-1)?.[0]
    }

    it("foto com legenda: tipo imagem, e a legenda como texto", async () => {
      expect(await disparoDe({ ...TEXTO, type: "image", text: "segue o catálogo" })).toMatchObject({
        tipoMensagem: "imagem",
        texto: "segue o catálogo",
      })
    })

    it("áudio sem legenda: texto vazio", async () => {
      expect(await disparoDe({ ...TEXTO, type: "voice", text: null })).toMatchObject({ tipoMensagem: "audio", texto: "" })
    })

    it("localização e cartão de contato: o texto montado pelo CRM não conta", async () => {
      expect(
        await disparoDe({ ...TEXTO, type: "location", text: null, location: { latitude: -23.5, longitude: -46.6, name: "Loja" } })
      ).toMatchObject({ tipoMensagem: "localizacao", texto: "" })
      expect(
        await disparoDe({ ...TEXTO, type: "contact", text: "x", contact: { display_name: "Ana", phones: ["5511"] } })
      ).toMatchObject({ tipoMensagem: "contato", texto: "" })
    })

    it("resposta citada (tipo fora do mapa, com texto) conta como texto", async () => {
      expect(await disparoDe({ ...TEXTO, type: "extendedText", text: "sim, esse" })).toMatchObject({
        tipoMensagem: "texto",
        texto: "sim, esse",
      })
    })
  })
})

describe("tempo real", () => {
  beforeEach(() => vi.clearAllMocks())

  it("transmite a mensagem no formato que a caixa de entrada já escuta", async () => {
    const { supabase } = supabaseFalso({ contato: { id: "c" }, conversaAberta: { id: "conversa-1", unread_count: 0 } })

    await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })

    expect(transmitirMensagem).toHaveBeenCalledWith({
      id: "mensagem-nova",
      conversation_id: "conversa-1",
      workspace_id: WORKSPACE,
      direction: "recebida",
      type: "texto",
      content: TEXTO.text,
      created_at: RECEBIDO_EM,
      status: null,
      // Texto não tem arquivo; vídeo leva o mime com o codec, documento o nome e a prévia (20/10/2026)
      media_mime_type: null,
      media_filename: null,
      media_thumbnail_url: null,
      // 02/12/2026: a legenda vai junto, para a tela aberta mostrá-la sem recarregar
      media_caption: null,
    })
  })
})

describe("tempo real com legenda (02/12/2026)", () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    ["image", "segue o print com o pedido"],
    ["video", "olha a saia"],
    ["document", "nota fiscal do pedido"],
  ])("%s com texto: a legenda vai gravada e transmitida para a tela aberta", async (tipo, legenda) => {
    const { supabase, escritas } = supabaseFalso({ contato: { id: "c" }, conversaAberta: { id: "conversa-1", unread_count: 0 } })

    await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: { ...TEXTO, type: tipo, text: legenda },
      recebidoEm: RECEBIDO_EM,
    })

    expect(escritaDe(escritas, "messages", "insert")).toMatchObject({ media_caption: legenda })
    expect(transmitirMensagem).toHaveBeenCalledWith(expect.objectContaining({ media_caption: legenda }))
  })
})

describe("LID: remetente sem telefone utilizável", () => {
  beforeEach(() => vi.clearAllMocks())

  it("não usa o LID como telefone", () => {
    expect(identificadorDoContato({ ...TEXTO, from: "217995729215510", from_is_lid: true })).toBe(
      `${PREFIXO_LID}217995729215510`
    )
    expect(identificadorDoContato(TEXTO)).toBe("5511999998888")
  })

  it("mensagem com LID é registrada, e o contato não fica com cara de telefone", async () => {
    const { supabase, escritas } = supabaseFalso()

    await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: { ...TEXTO, from: "217995729215510", from_is_lid: true },
      recebidoEm: RECEBIDO_EM,
    })

    const contato = escritaDe(escritas, "contacts", "insert")
    expect(contato?.phone_number).toBe(`${PREFIXO_LID}217995729215510`)
    expect(String(contato?.phone_number)).not.toMatch(/^\d+$/)
    // A mensagem não se perde: é o ponto todo da regra.
    expect(escritaDe(escritas, "messages", "insert")?.content).toBe(TEXTO.text)
  })

  it("o mesmo LID cai sempre no mesmo contato", async () => {
    const { supabase, escritas } = supabaseFalso({ contato: { id: "contato-lid" } })

    await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: { ...TEXTO, from: "217995729215510", from_is_lid: true },
      recebidoEm: RECEBIDO_EM,
    })

    expect(escritaDe(escritas, "contacts", "insert")).toBeUndefined()
  })
})

describe("resposta a outra mensagem", () => {
  beforeEach(() => vi.clearAllMocks())

  it("reply_to conhecido grava o vínculo e a prévia", async () => {
    const { supabase, escritas } = supabaseFalso({
      contato: { id: "c" },
      conversaAberta: { id: "v", unread_count: 0 },
      mensagemCitada: { id: "mensagem-citada" },
    })

    await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: { ...TEXTO, reply_to: { message_id: "3EB0ANTERIOR", preview_text: "Tem sim" } },
      recebidoEm: RECEBIDO_EM,
    })

    expect(escritaDe(escritas, "messages", "insert")).toMatchObject({
      reply_to_id: "mensagem-citada",
      reply_preview_text: "Tem sim",
    })
  })

  it("mensagem citada que o CRM não tem guarda só a prévia, sem quebrar", async () => {
    const { supabase, escritas } = supabaseFalso({
      contato: { id: "c" },
      conversaAberta: { id: "v", unread_count: 0 },
      mensagemCitada: null,
    })

    await registrarMensagemRecebida({
      supabase,
      workspaceId: WORKSPACE,
      evento: { ...TEXTO, reply_to: { message_id: "desconhecida", preview_text: "Tem sim" } },
      recebidoEm: RECEBIDO_EM,
    })

    expect(escritaDe(escritas, "messages", "insert")).toMatchObject({
      reply_to_id: null,
      reply_preview_text: "Tem sim",
    })
  })
})

describe("tradução de texto", () => {
  it("texto ausente vira conteúdo vazio, não nulo: a coluna é not null", () => {
    expect(traduzirTexto({ ...TEXTO, text: null })).toEqual({ tipo: "texto", conteudo: "", previa: "" })
    expect(traduzirTexto(TEXTO)).toEqual({ tipo: "texto", conteudo: TEXTO.text, previa: TEXTO.text })
  })
})

describe("B29-02 — foto de perfil no recebimento", () => {
  beforeEach(() => vi.mocked(buscarEGuardarFotoDoContato).mockClear())

  it("CA-B29-05: a mensagem recebida pelo canal direto pede a foto do contato, pelo número por onde ela chegou, depois de gravar", async () => {
    const { supabase, escritas } = supabaseFalso()
    let gravadaAntes = false
    vi.mocked(buscarEGuardarFotoDoContato).mockImplementationOnce(async () => {
      gravadaAntes = escritas.some((e) => e.tabela === "messages" && e.operacao === "insert")
      return "guardada"
    })

    await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM, connectionId: "cx-gw" })

    expect(buscarEGuardarFotoDoContato).toHaveBeenCalledTimes(1)
    expect(buscarEGuardarFotoDoContato).toHaveBeenCalledWith({ svc: supabase, workspaceId: WORKSPACE, contactId: "contato-novo", telefone: TEXTO.from, connectionId: "cx-gw" })
    expect(gravadaAntes).toBe(true)
  })

  it("atraso: a foto é buscada depois da resposta ao gateway, para a resposta não passar dos 10 s em que ele desiste", async () => {
    const { supabase, escritas } = supabaseFalso()
    depois.capturar = []
    try {
      const resultado = await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM, connectionId: "cx-gw" })

      // A resposta já pode sair: mensagem gravada e transmitida, foto ainda não pedida
      expect(resultado.messageId).toBe("mensagem-nova")
      expect(escritaDe(escritas, "messages", "insert")).toBeDefined()
      expect(transmitirMensagem).toHaveBeenCalled()
      expect(buscarEGuardarFotoDoContato).not.toHaveBeenCalled()
      expect(depois.capturar).toHaveLength(1)

      await depois.capturar[0]()
      expect(buscarEGuardarFotoDoContato).toHaveBeenCalledWith({ svc: supabase, workspaceId: WORKSPACE, contactId: "contato-novo", telefone: TEXTO.from, connectionId: "cx-gw" })
    } finally {
      depois.capturar = null
    }
  })

  it("CA-B29-10: a busca que falha não atrapalha a mensagem: gravada, transmitida e com as regras na fila", async () => {
    const { supabase, escritas } = supabaseFalso()
    vi.mocked(buscarEGuardarFotoDoContato).mockResolvedValueOnce("falhou")

    const resultado = await registrarMensagemRecebida({ supabase, workspaceId: WORKSPACE, evento: TEXTO, recebidoEm: RECEBIDO_EM })

    expect(resultado.messageId).toBe("mensagem-nova")
    expect(escritaDe(escritas, "messages", "insert")).toBeDefined()
    expect(transmitirMensagem).toHaveBeenCalled()
    expect(dispararAutomacoes).toHaveBeenCalledWith(expect.objectContaining({ tipo: "mensagem_recebida" }))
  })
})

