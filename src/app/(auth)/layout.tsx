import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { sessaoAtual } from "@/lib/sessao"
import { SidebarNav } from "@/components/shared/sidebar-nav"
import { COOKIE_MENU_RECOLHIDO } from "@/lib/preferencias-layout"
import { SincronizarTema } from "@/components/shared/sincronizar-tema"
import { AvisosNaTela } from "@/components/shared/avisos-na-tela"
import { temaValido, type Tema } from "@/lib/tema"
import { ProvedorDeFuso } from "@/components/shared/fuso-da-empresa"
import { fusoDaEmpresa } from "@/lib/fuso-da-empresa"
import { ehDaPlataforma } from "@/lib/plataforma"
import { boasVindasPendente, ROTA_BOAS_VINDAS } from "@/lib/boas-vindas"
import { ProvedorDeAvisos } from "@/components/shared/avisos-em-tempo-real"
import { alcanceDaSessao, type Alcance } from "@/lib/alcance"
import { contarConversasNaoLidas } from "@/lib/avisos/nao-lidas"
import { contarNotificacoesNovasDe, somDasNotificacoesDe } from "@/lib/notificacoes"

async function dadosDoUsuario(): Promise<{
  papel: "admin" | "gerente" | "atendente"
  nome: string
  email: string
  atrasados: number
  pedidosNovos: number
  tema: Tema
  plataforma: boolean
  boasVindas: boolean
  /** B65-01: quem é a pessoa e o que ela vê, para os avisos que chegam na hora. */
  userId: string
  workspaceId: string
  alcance: Alcance
  naoLidasChat: number
  /** B65-02: notificações que chegaram desde a última vez que a pessoa abriu o sino. */
  novasNoSino: number
  /** B65-06: a escolha "Som das notificações" do perfil. */
  somLigado: boolean
}> {
  const fallback = { papel: "atendente" as const, nome: "", email: "", atrasados: 0, pedidosNovos: 0, tema: "claro" as const, plataforma: false, boasVindas: false, userId: "", workspaceId: "", alcance: "atribuidos" as const, naoLidasChat: 0, novasNoSino: 0, somLigado: true }
  try {
    const { supabase, user, perfil } = await sessaoAtual()
    if (!user) return fallback

    const alcance = await alcanceDaSessao(supabase)
    const [{ count }, { count: novos }, plataforma, boasVindas, naoLidasChat, novasNoSino, somLigado] = await Promise.all([
      supabase
        .from("reminders")
        .select("id", { count: "exact", head: true })
        .eq("atendente_id", user.id)
        .eq("status", "pendente")
        .lt("due_at", new Date().toISOString()),
      // B16-10: pedidos do catálogo ainda Novos (o RLS limita à empresa).
      supabase.from("catalog_orders").select("id", { count: "exact", head: true }).eq("status", "novo"),
      // B51-01: quem cuida da plataforma vê "Convites" no menu
      ehDaPlataforma(user.id),
      // Quem acabou de criar a empresa pelo convite passa antes pela tela de boas-vindas
      boasVindasPendente(supabase, user.id),
      // B65-01: conversas com mensagem não lida, das que a pessoa vê
      perfil?.workspace_id
        ? contarConversasNaoLidas(supabase, { workspaceId: perfil.workspace_id, alcance, userId: user.id })
        : 0,
      // B65-02: o número do sino. Se a leitura falhar, o sino abre sem número
      contarNotificacoesNovasDe(supabase, user.id).catch(() => 0),
      // B65-06: o som dos avisos, ligado enquanto a pessoa não desligar no Perfil
      somDasNotificacoesDe(supabase, user.id).catch(() => true),
    ])

    return {
      papel: (perfil?.role as "admin" | "gerente" | "atendente") ?? "atendente",
      nome: perfil?.name ?? "",
      email: user.email ?? "",
      atrasados: count ?? 0,
      pedidosNovos: novos ?? 0,
      tema: temaValido(perfil?.tema),
      plataforma,
      boasVindas,
      userId: user.id,
      workspaceId: perfil?.workspace_id ?? "",
      alcance,
      naoLidasChat,
      novasNoSino,
      somLigado,
    }
  } catch {
    return fallback
  }
}

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const [{ papel, nome, email, atrasados, pedidosNovos, tema, plataforma, boasVindas, userId, workspaceId, alcance, naoLidasChat, novasNoSino, somLigado }, cookieStore, fuso] = await Promise.all([dadosDoUsuario(), cookies(), fusoDaEmpresa()])
  // Fora do try de dadosDoUsuario: o redirect do Next é um erro lançado.
  if (boasVindas) redirect(ROTA_BOAS_VINDAS)
  const menuRecolhido = cookieStore.get(COOKIE_MENU_RECOLHIDO)?.value === "1"

  return (
    <ProvedorDeFuso fuso={fuso}>
      <ProvedorDeAvisos workspaceId={workspaceId} userId={userId} alcance={alcance} naoLidasIniciais={naoLidasChat} novasNoSinoIniciais={novasNoSino} somLigado={somLigado}>
      <div className="h-screen overflow-hidden flex flex-col lg:flex-row">
        <SincronizarTema tema={tema} />
        <AvisosNaTela />
        <SidebarNav papel={papel} nomeUsuario={nome} email={email} atrasados={atrasados} pedidosNovos={pedidosNovos} tema={tema} plataforma={plataforma} recolhidoInicial={menuRecolhido} />
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {/* B36-03: no computador o usuário fica no pé do menu lateral; a barra de cima saiu.
              No celular ele continua na barra do menu (56 px + borda = os 57 px que o chat desconta). */}
          <main className="flex-1 min-w-0 flex flex-col overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
      </ProvedorDeAvisos>
    </ProvedorDeFuso>
  )
}
