// B66-03 — bloco "Enviar conversão ao Meta" no editor: aparece no menu, exige o tipo
// de evento (na tela e no servidor), avisa quando os eventos do Meta estão desligados,
// mostra a frase com o evento e o histórico mostra o que a ação anotou. Sem rede.

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }))
vi.mock("@/integrations/supabase/service", () => ({ createServiceClient: vi.fn() }))
vi.mock("@/lib/sessao", () => ({ sessaoAtual: vi.fn() }))

import { HORARIO_PADRAO } from "@/lib/horario-comercial"
import { sessaoAtual } from "@/lib/sessao"
import { EVENTOS_DO_META, pendenciasDoFluxo, problemasDoFluxo, type BlocoAcao, type Fluxo } from "@/lib/fluxo-automacao"
import { salvarRegra, type ExecucaoListada } from "@/app/(auth)/configuracoes/automacoes/actions"
import { GRUPOS_NOVO_BLOCO, type OpcoesEditor } from "@/app/(auth)/configuracoes/automacoes/components/catalogo"
import { EditorFluxo } from "@/app/(auth)/configuracoes/automacoes/components/editor-fluxo"
import { fraseBloco } from "@/app/(auth)/configuracoes/automacoes/components/frases-fluxo"
import { PainelBloco } from "@/app/(auth)/configuracoes/automacoes/components/painel-bloco"
import { HistoricoClient } from "@/app/(auth)/configuracoes/automacoes/historico/historico-client"

// O React Flow mede o canvas com ResizeObserver, que o jsdom não tem
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

const OPCOES: OpcoesEditor = {
  etiquetas: [],
  atendentes: [],
  tags: [],
  times: [],
  mensagensRapidas: [],
  numeros: [],
  horarioComercial: HORARIO_PADRAO,
}

const posicao = { x: 0, y: 0 }
const gatilho: Fluxo["blocos"][number] = {
  id: "g",
  tipo: "gatilho",
  gatilho: "card_movido",
  parametros: { funil: "entrada", etapa: "ganho" },
  posicao,
}
const conversao = (evento?: string): BlocoAcao => ({
  id: "c",
  tipo: "acao",
  acao: "enviar_conversao_meta",
  parametros: evento ? { evento } : {},
  posicao: { x: 0, y: 150 },
})
const fluxoCom = (bloco: BlocoAcao): Fluxo => ({ blocos: [gatilho, bloco], ligacoes: [{ de: "g", saida: "proximo", para: "c" }] })

function abrirEditor(fluxo: Fluxo) {
  const salvar = vi.fn(async () => ({}))
  render(
    <EditorFluxo
      regraInicial={{ nome: "Avisar o Meta", repeticao: { modo: "sempre" }, fluxo }}
      opcoes={OPCOES}
      buscarContatos={vi.fn(async () => [])}
      salvar={salvar}
      simular={vi.fn()}
      guardarArquivo={vi.fn()}
      onVoltar={vi.fn()}
      chaveRascunho={`teste:b66-03:${Math.random()}`}
      regraNova={false}
    />
  )
  return salvar
}

function abrirPainel(bloco: BlocoAcao, opcoes: OpcoesEditor, pendencias: string[] = []) {
  const onMudar = vi.fn()
  render(
    <PainelBloco
      bloco={bloco}
      gatilho="card_movido"
      repeticao={{ modo: "sempre" }}
      onMudarRepeticao={vi.fn()}
      opcoes={opcoes}
      pendencias={pendencias}
      guardarArquivo={vi.fn()}
      onMudar={onMudar}
      onRemover={vi.fn()}
      onDuplicar={vi.fn()}
      onFechar={vi.fn()}
    />
  )
  return onMudar
}

/** O item do Select do Base UI só confirma a escolha destacado, como com o mouse em cima. */
async function escolher(campo: HTMLElement, nome: string) {
  fireEvent.click(campo)
  const opcao = await screen.findByRole("option", { name: nome })
  fireEvent.mouseMove(opcao)
  fireEvent.pointerMove(opcao, { pointerType: "mouse" })
  await waitFor(() => expect(opcao.hasAttribute("data-highlighted")).toBe(true))
  fireEvent.click(opcao)
}

beforeEach(() => {
  localStorage.clear()
})

describe("B66-03 — bloco 'Enviar conversão ao Meta' no editor", () => {
  it("CA-B66-01: a ação aparece no menu de novo bloco e, escolhida, entra no fluxo ligada ao bloco anterior", async () => {
    expect(GRUPOS_NOVO_BLOCO.flatMap((g) => g.itens)).toContain("enviar_conversao_meta")

    const salvar = abrirEditor({ blocos: [gatilho], ligacoes: [] })
    // O "+" da saída do gatilho abre o menu de novo bloco (o React Flow esconde o bloco no jsdom: vai pelo atributo)
    fireEvent.click(document.querySelector(".react-flow__node button[aria-label='Adicionar o próximo bloco']") as HTMLElement)
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Enviar conversão ao Meta/ }))

    // O bloco novo fica selecionado: o painel dele abre com o tipo de evento
    const painel = screen.getByRole("complementary")
    await escolher(within(painel).getByRole("combobox", { name: "Tipo de evento" }), "Compra")
    await waitFor(() => expect(screen.getAllByText("Enviar conversão ao Meta: Compra").length).toBeGreaterThan(0))

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Salvar" })))
    const [enviada] = salvar.mock.calls.at(-1) as unknown as [{ fluxo: Fluxo }]
    const novo = enviada.fluxo.blocos.find((b) => b.tipo === "acao") as BlocoAcao
    expect(novo).toMatchObject({ acao: "enviar_conversao_meta", parametros: { evento: "Purchase" } })
    expect(enviada.fluxo.ligacoes).toEqual([{ de: "g", saida: "proximo", para: novo.id }])
  })

  it("CA-B66-01: o tipo de evento oferece os cinco eventos, com o nome em português", async () => {
    abrirPainel(conversao(), { ...OPCOES, eventosDoMetaLigados: true })
    fireEvent.click(screen.getByRole("combobox", { name: "Tipo de evento" }))
    for (const nome of ["Compra", "Lead qualificado", "Lead enviado", "Pedido criado", "Início de compra"]) {
      expect(await screen.findByRole("option", { name: nome })).toBeTruthy()
    }
    expect(EVENTOS_DO_META.map((e) => e.id)).toEqual(["Purchase", "QualifiedLead", "LeadSubmitted", "OrderCreated", "InitiateCheckout"])
  })

  it("CA-B66-02: sem tipo de evento, o bloco fica marcado como incompleto e o Salvar não manda nada", async () => {
    expect(pendenciasDoFluxo(fluxoCom(conversao())).porBloco.c?.length).toBeGreaterThan(0)
    expect(pendenciasDoFluxo(fluxoCom(conversao("Purchase"))).porBloco.c).toBeUndefined()

    const salvar = abrirEditor(fluxoCom(conversao()))
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Salvar" })))
    expect(salvar).not.toHaveBeenCalled()
  })

  it("CA-B66-02: o servidor recusa o bloco sem evento, ou com evento fora da lista, mesmo com a tela burlada", async () => {
    const insert = vi.fn()
    vi.mocked(sessaoAtual).mockResolvedValue({
      supabase: { from: vi.fn(() => ({ insert })) },
      user: { id: "admin-1" },
      perfil: { role: "admin", workspace_id: "ws-1" },
    } as unknown as Awaited<ReturnType<typeof sessaoAtual>>)

    const semEvento = await salvarRegra({ id: null, nome: "Avisar o Meta", fluxo: fluxoCom(conversao()), repeticao: { modo: "sempre" } })
    expect(semEvento.erro).toContain("O fluxo ainda tem pendências")

    const inventado = await salvarRegra({ id: null, nome: "Avisar o Meta", fluxo: fluxoCom(conversao("Inventado")), repeticao: { modo: "sempre" } })
    expect(inventado.erro).toContain("Escolha o tipo de evento da conversão")
    expect(insert).not.toHaveBeenCalled()
  })

  it("CA-B66-03: com os eventos do Meta desligados, o painel avisa com link para Configurações > WhatsApp, e o fluxo não ganha pendência", () => {
    abrirPainel(conversao("Purchase"), OPCOES)

    const aviso = screen.getByText(/Ligue os eventos do Meta em/)
    expect(aviso.textContent).toBe("Ligue os eventos do Meta em Configurações > WhatsApp para esta ação funcionar")
    expect(within(aviso).getByRole("link", { name: "Configurações > WhatsApp" }).getAttribute("href")).toBe("/configuracoes/whatsapp")
    // O aviso não impede salvar: a validação do fluxo (a mesma do servidor) não tem pendência
    expect(problemasDoFluxo(fluxoCom(conversao("Purchase")))).toEqual([])
  })

  it("CA-B66-03: com os eventos do Meta ligados, o aviso não aparece", () => {
    abrirPainel(conversao("Purchase"), { ...OPCOES, eventosDoMetaLigados: true })
    expect(screen.queryByText(/Ligue os eventos do Meta em/)).toBeNull()
  })

  it("CA-B66-04: a frase do bloco mostra o evento escolhido", () => {
    expect(fraseBloco(conversao("Purchase"), OPCOES)).toBe("Enviar conversão ao Meta: Compra")
    expect(fraseBloco(conversao("QualifiedLead"), OPCOES)).toBe("Enviar conversão ao Meta: Lead qualificado")
    expect(fraseBloco(conversao(), OPCOES)).toBe("Enviar conversão ao Meta")
  })
})

describe("B66-03 — o histórico mostra o que a conversão anotou", () => {
  function abrirExecucao(passo: { ok: boolean; nota?: string; motivo?: string }) {
    const execucao: ExecucaoListada = {
      id: "e1",
      quando: "2026-12-30T13:00:00.000Z",
      regraId: "r1",
      regraNome: "Avisar o Meta",
      regraExcluida: false,
      contato: { id: "c1", nome: "Ana Souza" },
      evento: { tipo: "card_movido" },
      resultado: passo.ok ? "concluida" : "falhou",
      motivo: null,
      caminho: [{ bloco: gatilho }, { bloco: conversao("Purchase"), ...passo }],
    }
    render(<HistoricoClient execucoes={[execucao]} regras={[{ id: "r1", nome: "Avisar o Meta" }]} filtros={{ dias: 30 }} opcoes={OPCOES} />)
    fireEvent.click(screen.getByText("Avisar o Meta", { selector: "button" }))
  }

  it("CA-B66-05: a conversão enviada aparece no passo como 'Conversão enviada ao Meta'", async () => {
    abrirExecucao({ ok: true, nota: "Conversão enviada ao Meta" })
    expect(within(await screen.findByRole("dialog")).getByText("Conversão enviada ao Meta")).toBeTruthy()
  })

  it("CA-B66-07: o contato que não veio de anúncio aparece no passo, sem cara de falha", async () => {
    abrirExecucao({ ok: true, nota: "Não enviada: o contato não veio de anúncio" })
    const nota = within(await screen.findByRole("dialog")).getByText("Não enviada: o contato não veio de anúncio")
    expect(nota.className).not.toContain("text-erro")
  })

  it("CA-B66-09: a recusa do Meta aparece no passo como falha, com o motivo", async () => {
    abrirExecucao({ ok: false, motivo: "Falhou: o Meta recusou a conversão (a conexão do número venceu. Reconecte o número)" })
    const motivo = within(await screen.findByRole("dialog")).getByText(/Falhou: o Meta recusou a conversão/)
    expect(motivo.className).toContain("text-erro")
  })
})
