// @vitest-environment node
// B65-02 — O sino no Supabase real: o servidor grava para quem deve receber, cada pessoa
// lê e marca só as dela, o número conta o que chegou depois de abrir o sino e a lista
// traz as 30 mais recentes. O client SSR é o "navegador" de quem age.

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

let clienteDaVez: SupabaseClient
vi.mock("@/integrations/supabase/server", () => ({ createClient: async () => clienteDaVez }))
const transmitirNotificacao = vi.fn(async (_ids: string[]) => {})
vi.mock("@/lib/whatsapp/realtime", () => ({ transmitirNotificacao: (ids: string[]) => transmitirNotificacao(ids) }))

import { abrirSino, contarNotificacoesNovas, marcarNotificacaoComoLida, marcarTodasComoLidas } from "@/app/(auth)/actions"
import { gravarNotificacoes, usuariosAtivosDaEmpresa } from "@/lib/notificacoes"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const ts = Date.now()
const SENHA = "senha-segura-123"
let ws = "", outraWs = "", anaId = "", brunoId = "", gerenteId = "", inativoId = "", deForaId = ""
const navegadores: Record<string, SupabaseClient> = {}
const usuarios: string[] = []

async function criarPessoa(nome: string, role: string, empresa: string, status = "active") {
  const email = `b65-02-${nome.toLowerCase()}-${ts}@teste.com`
  const id = (await service.auth.admin.createUser({ email, password: SENHA, email_confirm: true })).data.user!.id
  usuarios.push(id)
  await service.from("profiles").insert({ id, workspace_id: empresa, name: nome, role, status })
  const navegador = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  const { error } = await navegador.auth.signInWithPassword({ email, password: SENHA })
  if (error) throw new Error(error.message)
  navegadores[id] = navegador
  return id
}
const entrarComo = (id: string) => { clienteDaVez = navegadores[id] }

let seq = 0
const avisar = (destinatarios: string[], extra: Partial<Parameters<typeof gravarNotificacoes>[1]> = {}) => {
  seq += 1
  return gravarNotificacoes(service, {
    workspaceId: ws,
    destinatarios,
    tipo: "pedido_novo",
    titulo: "Novo pedido",
    detalhe: `Pedido nº ${seq}`,
    link: `/catalogo/pedidos?pedido=${seq}`,
    chave: `teste:${ts}:${seq}`,
    ...extra,
  })
}
const notificacoesNoBanco = async (userId: string) =>
  ((await service.from("notifications" as never).select("id, read_at, chave, created_at").eq("user_id", userId)).data ?? []) as Array<{ id: string; read_at: string | null; chave: string; created_at: string }>
const limpar = async () => {
  await service.from("notifications" as never).delete().in("workspace_id", [ws, outraWs])
  await service.from("profiles").update({ notificacoes_vistas_em: null } as never).in("id", usuarios)
}

beforeAll(async () => {
  ws = (await service.from("workspaces").insert({ name: `[TESTE] B65-02 ${ts}` }).select("id").single()).data!.id
  outraWs = (await service.from("workspaces").insert({ name: `[TESTE] B65-02 outra ${ts}` }).select("id").single()).data!.id
  anaId = await criarPessoa("Ana", "atendente", ws)
  brunoId = await criarPessoa("Bruno", "atendente", ws)
  gerenteId = await criarPessoa("Gerente", "gerente", ws)
  inativoId = await criarPessoa("Inativo", "atendente", ws, "inactive")
  deForaId = await criarPessoa("DeFora", "admin", outraWs)
}, 120_000)

afterAll(async () => {
  await service.from("notifications" as never).delete().in("workspace_id", [ws, outraWs])
  await service.from("profiles").delete().in("workspace_id", [ws, outraWs])
  for (const id of usuarios) await service.auth.admin.deleteUser(id)
  await service.from("workspaces").delete().in("id", [ws, outraWs])
}, 120_000)

beforeEach(async () => {
  transmitirNotificacao.mockClear()
  await limpar()
})

describe("B65-02 — sino de notificações (banco real)", () => {
  it("CA-B65-12: o número do sino conta o que chegou depois da última vez que a pessoa abriu", async () => {
    entrarComo(anaId)
    await avisar([anaId])
    await abrirSino()
    expect(await contarNotificacoesNovas()).toBe(0)
    await avisar([anaId])
    await avisar([anaId])
    expect(await contarNotificacoesNovas()).toBe(2)
  })

  it("CA-B65-13: abrir o sino entrega a lista e zera o número, e continua zerado depois", async () => {
    entrarComo(anaId)
    await avisar([anaId])
    await avisar([anaId])
    expect(await contarNotificacoesNovas()).toBe(2)
    const { notificacoes } = await abrirSino()
    expect(notificacoes).toHaveLength(2)
    expect(notificacoes.every((n) => !n.lida)).toBe(true)
    expect(notificacoes[0].detalhe).toBe(`Pedido nº ${seq}`)
    expect(await contarNotificacoesNovas()).toBe(0)
  })

  it("CA-B65-14: marcar como lida tira o destaque daquela notificação e só dela", async () => {
    entrarComo(anaId)
    await avisar([anaId])
    await avisar([anaId])
    const antes = (await abrirSino()).notificacoes
    expect(await marcarNotificacaoComoLida(antes[0].id)).toEqual({})
    const depois = (await abrirSino()).notificacoes
    expect(depois.find((n) => n.id === antes[0].id)!.lida).toBe(true)
    expect(depois.find((n) => n.id === antes[1].id)!.lida).toBe(false)
    expect(depois.find((n) => n.id === antes[0].id)!.link).toBe(antes[0].link)
  })

  it("CA-B65-15: marcar todas como lidas vale depois de recarregar", async () => {
    entrarComo(anaId)
    await avisar([anaId, brunoId])
    await avisar([anaId])
    await avisar([anaId])
    expect(await marcarTodasComoLidas()).toEqual({})
    expect((await abrirSino()).notificacoes.map((n) => n.lida)).toEqual([true, true, true])
    // A do Bruno, da mesma origem, continua não lida
    expect((await notificacoesNoBanco(brunoId)).every((n) => n.read_at === null)).toBe(true)
  })

  it("CA-B65-16: quem nunca recebeu notificação abre o sino vazio", async () => {
    entrarComo(brunoId)
    expect((await abrirSino()).notificacoes).toEqual([])
    expect(await contarNotificacoesNovas()).toBe(0)
  })

  it("CA-B65-17: gravar avisa o sino de quem recebeu, e só o dele", async () => {
    const avisados = await avisar([anaId, gerenteId, anaId, ""])
    expect(avisados.sort()).toEqual([anaId, gerenteId].sort())
    expect(transmitirNotificacao).toHaveBeenCalledTimes(1)
    expect([...transmitirNotificacao.mock.calls[0][0]].sort()).toEqual([anaId, gerenteId].sort())
    expect(await notificacoesNoBanco(brunoId)).toHaveLength(0)
  })

  it("CA-B65-18: a lista mostra as 30 mais recentes, da mais nova para a mais antiga", async () => {
    const base = Date.now() - 60 * 60_000
    const linhas = Array.from({ length: 35 }, (_, i) => ({
      workspace_id: ws, user_id: anaId, tipo: "pedido_novo", titulo: "Novo pedido", detalhe: `Pedido nº ${i + 1}`,
      link: "/catalogo/pedidos", chave: `lista:${ts}:${i + 1}`, created_at: new Date(base + i * 60_000).toISOString(),
    }))
    const { error } = await service.from("notifications" as never).insert(linhas as never)
    expect(error).toBeNull()
    expect(await notificacoesNoBanco(anaId)).toHaveLength(35)
    entrarComo(anaId)
    const { notificacoes } = await abrirSino()
    expect(notificacoes).toHaveLength(30)
    expect(notificacoes[0].detalhe).toBe("Pedido nº 35")
    expect(notificacoes[29].detalhe).toBe("Pedido nº 6")
    const horas = notificacoes.map((n) => n.criadaEm)
    expect([...horas].sort().reverse()).toEqual(horas)
  })

  it("CA-B65-19: ninguém lê a notificação de outra pessoa", async () => {
    await avisar([anaId])
    // A notificação da Ana existe
    const daAna = await notificacoesNoBanco(anaId)
    expect(daAna).toHaveLength(1)

    entrarComo(brunoId)
    expect((await abrirSino()).notificacoes).toEqual([])
    expect(await contarNotificacoesNovas()).toBe(0)
    entrarComo(deForaId)
    expect((await abrirSino()).notificacoes).toEqual([])

    // Nem pedindo direto ao banco, pelo id
    for (const id of [brunoId, gerenteId, deForaId]) {
      const { data } = await navegadores[id].from("notifications" as never).select("id").eq("id", daAna[0].id)
      expect(data ?? []).toEqual([])
    }
    // A dona lê
    const { data: dela } = await navegadores[anaId].from("notifications" as never).select("id").eq("id", daAna[0].id)
    expect(dela).toHaveLength(1)
  })

  it("CA-B65-20: uma pessoa não marca como lida a notificação de outra", async () => {
    await avisar([anaId])
    const daAna = (await notificacoesNoBanco(anaId))[0]
    entrarComo(brunoId)
    expect(await marcarNotificacaoComoLida(daAna.id)).toEqual({ erro: "Notificação não encontrada." })
    await marcarTodasComoLidas()
    // Nem direto no banco
    await navegadores[brunoId].from("notifications" as never).update({ read_at: new Date().toISOString() } as never).eq("id", daAna.id)
    await navegadores[deForaId].from("notifications" as never).update({ read_at: new Date().toISOString() } as never).eq("id", daAna.id)
    expect((await notificacoesNoBanco(anaId))[0].read_at).toBeNull()
    entrarComo(anaId)
    expect((await abrirSino()).notificacoes[0].lida).toBe(false)
  })

  it("o usuário não grava notificação nem troca o texto ou o dono de uma", async () => {
    await avisar([anaId])
    const daAna = (await notificacoesNoBanco(anaId))[0]
    const nova = { workspace_id: ws, user_id: brunoId, tipo: "pedido_novo", titulo: "Falsa", detalhe: "", link: "/x", chave: `falsa:${ts}` }
    const { error } = await navegadores[anaId].from("notifications" as never).insert(nova as never)
    expect(error).not.toBeNull()
    expect(await notificacoesNoBanco(brunoId)).toHaveLength(0)
    const troca = await navegadores[anaId].from("notifications" as never).update({ titulo: "Trocado" } as never).eq("id", daAna.id)
    expect(troca.error).not.toBeNull()
    const apaga = await navegadores[anaId].from("notifications" as never).delete().eq("id", daAna.id)
    expect(apaga.error !== null || (await notificacoesNoBanco(anaId)).length === 1).toBe(true)
    expect(await notificacoesNoBanco(anaId)).toHaveLength(1)
  })

  it("a mesma origem não avisa a mesma pessoa duas vezes", async () => {
    const chave = `repetida:${ts}`
    expect(await avisar([anaId, brunoId], { chave })).toHaveLength(2)
    expect(await avisar([anaId, gerenteId], { chave })).toEqual([gerenteId])
    expect(await notificacoesNoBanco(anaId)).toHaveLength(1)
  })

  it("notificação com mais de 30 dias sai do sino e do banco na gravação seguinte", async () => {
    const velha = new Date(Date.now() - 31 * 24 * 60 * 60_000).toISOString()
    await service.from("notifications" as never).insert({
      workspace_id: ws, user_id: anaId, tipo: "pedido_novo", titulo: "Novo pedido", detalhe: "velha", link: "/catalogo/pedidos", chave: `velha:${ts}`, created_at: velha,
    } as never)
    entrarComo(anaId)
    expect((await abrirSino()).notificacoes).toEqual([])
    await avisar([brunoId])
    expect((await notificacoesNoBanco(anaId)).some((n) => n.chave === `velha:${ts}`)).toBe(false)
  })

  it("só os usuários ativos da empresa entram na lista de quem recebe", async () => {
    const todos = await usuariosAtivosDaEmpresa(service, ws)
    expect(todos.sort()).toEqual([anaId, brunoId, gerenteId].sort())
    expect(todos).not.toContain(inativoId)
    expect(await usuariosAtivosDaEmpresa(service, ws, ["admin", "gerente"])).toEqual([gerenteId])
  })

  it("sem sessão, o sino não entrega nada", async () => {
    await avisar([anaId])
    clienteDaVez = createClient(URL, ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
    expect((await abrirSino()).notificacoes).toEqual([])
    expect(await contarNotificacoesNovas()).toBe(0)
    expect(await marcarNotificacaoComoLida((await notificacoesNoBanco(anaId))[0].id)).toEqual({ erro: "Sessão expirada. Entre de novo." })
  })
})
