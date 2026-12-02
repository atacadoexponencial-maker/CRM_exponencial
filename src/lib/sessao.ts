import { cache } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/integrations/supabase/server"

/**
 * Para onde vai quem está logado mas não tem perfil que possa ler (conta desativada:
 * o banco esconde o perfil inativo do próprio dono). Mandar para "/login" puro fechava
 * um laço: o porteiro vê a sessão válida e devolve ao Dashboard, que manda de volta.
 * Com o motivo, o porteiro apaga a sessão e a tela de login explica.
 */
export const LOGIN_SEM_PERFIL = "/login?motivo=desativada"

export type PerfilDaSessao = {
  id: string
  role: string
  name: string
  workspace_id: string
  tema?: string
}

/**
 * Quem está logado e qual o seu perfil, resolvidos uma única vez por
 * requisição.
 *
 * `cache` do React memoiza o resultado durante o render de uma requisição:
 * layout, página e as actions chamadas por ela recebem o mesmo objeto sem
 * repetir a ida ao Supabase Auth nem a leitura de `profiles`. Em requisições
 * distintas (uma mutation disparada do navegador, por exemplo) resolve de novo.
 *
 * Sem sessão devolve `user: null, perfil: null`; quem chama decide se
 * redireciona ou devolve vazio, como já fazia.
 */
export const sessaoAtual = cache(async () => {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  // B27-01: o porteiro não percebe mais o usuário desativado (B20-02); quem
  // percebe é esta conferência, na próxima tela ou ação dele.
  if (error?.code === "user_banned") redirect("/login?motivo=desativada")
  if (!user) return { supabase, user: null, perfil: null }

  const { data: perfil } = await supabase
    .from("profiles")
    .select("id, role, name, workspace_id, tema")
    .eq("id", user.id)
    .single()

  return { supabase, user, perfil: (perfil as PerfilDaSessao | null) ?? null }
})
