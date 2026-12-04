import { redirect } from "next/navigation"
import { LOGIN_SEM_PERFIL, sessaoAtual } from "@/lib/sessao"
import { hojeNoFuso, periodoPadrao } from "@/lib/relatorios/visao-geral"
import { buscarVisaoGeral } from "./actions"
import { RelatoriosClient } from "./components/relatorios-client"
import { abaDoEndereco } from "@/lib/relatorios/abas"
import { listarCamposDaEmpresa } from "../contatos/campos-personalizados"
import { CLASSE_DA_PAGINA } from "@/lib/pagina"
import { fusoDaEmpresa } from "@/lib/fuso-da-empresa"

export const metadata = { title: "Relatórios" }

export default async function RelatoriosPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user) redirect("/login")
  if (!perfil) redirect(LOGIN_SEM_PERFIL)

  const { aba } = await searchParams
  const hoje = hojeNoFuso(await fusoDaEmpresa())
  // B38-07: e os campos personalizados, para o filtro por campo
  const [visao, { data: atendentesData }, campos] = await Promise.all([
    buscarVisaoGeral({ periodo: periodoPadrao(hoje), atendenteId: null }),
    supabase
      .from("profiles")
      .select("id, name")
      .eq("workspace_id", perfil.workspace_id)
      .eq("status", "active")
      .order("name"),
    listarCamposDaEmpresa(),
  ])
  if (!visao) redirect(LOGIN_SEM_PERFIL)

  const atendentes = (atendentesData ?? []).map((a) => ({ id: a.id, nome: a.name }))

  return (
    <div className={CLASSE_DA_PAGINA}>
      <RelatoriosClient visaoInicial={visao} atendentes={atendentes} papel={perfil.role} hoje={hoje} campos={campos} abaInicial={abaDoEndereco(aba)} />
    </div>
  )
}
