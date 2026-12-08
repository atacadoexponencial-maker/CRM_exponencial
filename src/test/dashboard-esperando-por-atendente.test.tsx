// "Esperando resposta" segue o filtro de atendente do Dashboard (QA de 08/12/2026):
// ao escolher um atendente, o bloco pede ao servidor as conversas dele e mostra só essas.

import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }), usePathname: () => "/dashboard" }))
vi.mock("@/app/(auth)/dashboard/actions", () => ({ buscarPainelDashboard: vi.fn(), listarEsperandoResposta: vi.fn() }))
vi.mock("@/app/(auth)/agenda/actions", () => ({ marcarLembreteFeito: vi.fn(async () => ({})) }))

import { DashboardClient } from "@/app/(auth)/dashboard/components/dashboard-client"
import { buscarPainelDashboard, listarEsperandoResposta } from "@/app/(auth)/dashboard/actions"
import type { ConversaEsperando, PainelDashboard } from "@/app/(auth)/dashboard/actions"

const PAINEL: PainelDashboard = {
  metricas: {
    entrada: { novosLeads: 14, leadsAtivos: 10, leadsPorSemana: [{ label: "S1", valor: 3 }] },
    conversao: { taxaGeral: 36, funil: [{ etapa: "lead", label: "Lead", quantidade: 4, percentualDaAnterior: null }] },
    recompra: { clientesAtivos: 21, taxaRecompra: 41, emRisco: 6, inativos: 7, perdidos: 8, distribuicao: [{ label: "Ativos", valor: 21, cor: "#22c55e" }] },
    receita: { totalCompras: 38939, quantidadeCompras: 30, ticketMedioPrimeiraCompra: 812, ticketMedioGeral: 1297.97, percentualNovos: 22 },
  },
  variacoes: { totalCompras: null, quantidadeCompras: null, ticketMedioGeral: null, novosLeads: null, taxaRecompra: null },
  funilEntrada: [{ id: "lead", label: "Lead", quantidade: 4 }],
}

const conversa = (nome: string): ConversaEsperando => ({
  conversaId: `conversa-${nome}`,
  contatoNome: nome,
  trecho: "Oi",
  desde: new Date(Date.now() - 600000).toISOString(),
  minutosEsperando: 10,
  funil: "entrada",
})

function telaDoDashboard() {
  return render(
    <DashboardClient
      painelInicial={PAINEL}
      atendentes={[{ id: "ana", nome: "Ana" }, { id: "caio", nome: "Caio" }]}
      papel="admin"
      cabecalho={{ data: "Terça, 8 de dezembro", saudacao: "Bom dia, Admin" }}
      paraHoje={[]}
      esperando={{ conversas: [conversa("Moda Sol"), conversa("Rosa Caio")], total: 2 }}
    />
  )
}

describe("Dashboard — Esperando resposta segue o filtro de atendente", () => {
  beforeEach(() => {
    vi.mocked(buscarPainelDashboard).mockReset().mockResolvedValue(PAINEL)
    vi.mocked(listarEsperandoResposta).mockReset()
  })

  it("should mostrar só as conversas do atendente escolhido e voltar a todas com Todos os atendentes", async () => {
    vi.mocked(listarEsperandoResposta).mockImplementation(async (atendenteId) =>
      atendenteId === "caio"
        ? { conversas: [conversa("Rosa Caio")], total: 1 }
        : { conversas: [conversa("Moda Sol"), conversa("Rosa Caio")], total: 2 }
    )
    telaDoDashboard()
    expect(screen.getByText("Moda Sol")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("Atendente"), { target: { value: "caio" } })
    await waitFor(() => expect(screen.queryByText("Moda Sol")).not.toBeInTheDocument())
    expect(screen.getByText("Rosa Caio")).toBeInTheDocument()
    expect(listarEsperandoResposta).toHaveBeenLastCalledWith("caio")

    fireEvent.change(screen.getByLabelText("Atendente"), { target: { value: "" } })
    await waitFor(() => expect(screen.getByText("Moda Sol")).toBeInTheDocument())
    expect(listarEsperandoResposta).toHaveBeenLastCalledWith(null)
  })

  it("should não buscar as conversas de novo quando só o período muda", async () => {
    telaDoDashboard()
    fireEvent.change(screen.getByLabelText("Período"), { target: { value: "7d" } })
    await waitFor(() => expect(buscarPainelDashboard).toHaveBeenCalledTimes(1))
    expect(listarEsperandoResposta).not.toHaveBeenCalled()
    expect(screen.getByText("Moda Sol")).toBeInTheDocument()
  })
})
