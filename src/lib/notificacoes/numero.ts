// B65-04: "Número desconectado" e "Número banido" no sino.
//
// **Só backend.** Recebem os Admins e os Gerentes ativos; o atendente não reconecta um
// número. Um aviso por problema: nasce junto com o alerta da central
// (`operational_alerts`), e a reentrega do mesmo evento não abre alerta novo.
//
// Só o Admin abre a tela de WhatsApp das configurações. Para o Gerente o clique leva à
// central de alertas, que mostra o mesmo número.

import type { SupabaseClient } from "@supabase/supabase-js"
import type { createServiceClient } from "@/integrations/supabase/service"
import { gravarNotificacoes, usuariosAtivosDaEmpresa } from "@/lib/notificacoes"

type ServiceClient = ReturnType<typeof createServiceClient>

const TITULO = { numero_desconectado: "Número desconectado", numero_banido: "Número banido" } as const
export type ProblemaDoNumero = keyof typeof TITULO

export const LINK_DO_NUMERO_PARA_ADMIN = "/configuracoes/whatsapp"
export const LINK_DO_NUMERO_PARA_GERENTE = "/alertas"

/** Avisa a gestão de que o número caiu. Devolve quem recebeu. Nunca derruba quem chamou. */
export async function avisarProblemaNoNumero(
  svc: ServiceClient,
  { workspaceId, connectionId, tipo }: { workspaceId: string; connectionId: string; tipo: ProblemaDoNumero },
): Promise<string[]> {
  try {
    // O alerta aberto deste problema dá a origem do aviso: outro problema, outro alerta
    const { data: alerta } = await svc
      .from("operational_alerts")
      .select("id")
      .eq("connection_id", connectionId)
      .eq("tipo", tipo)
      .is("resolved_at", null)
      .maybeSingle()
    if (!alerta?.id) return []

    const { data: conexao } = await svc
      .from("whatsapp_connections")
      .select("phone_number")
      .eq("id", connectionId)
      .eq("workspace_id", workspaceId)
      .maybeSingle()
    const telefone = conexao?.phone_number ? `+${String(conexao.phone_number).replace(/\D/g, "")}` : "Número sem telefone"

    const banco = svc as unknown as SupabaseClient
    const [admins, gerentes] = await Promise.all([
      usuariosAtivosDaEmpresa(banco, workspaceId, ["admin"]),
      usuariosAtivosDaEmpresa(banco, workspaceId, ["gerente"]),
    ])
    const base = { workspaceId, tipo, titulo: TITULO[tipo], detalhe: telefone, chave: `numero:${alerta.id}` }
    const avisados = await Promise.all([
      gravarNotificacoes(banco, { ...base, destinatarios: admins, link: LINK_DO_NUMERO_PARA_ADMIN }),
      gravarNotificacoes(banco, { ...base, destinatarios: gerentes, link: LINK_DO_NUMERO_PARA_GERENTE }),
    ])
    return avisados.flat()
  } catch {
    return []
  }
}
