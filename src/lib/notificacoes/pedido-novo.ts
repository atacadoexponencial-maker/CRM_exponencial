// B65-03: "Novo pedido" no sino.
//
// **Só backend.** O pedido não tem vendedor, só o contato que comprou. Vale a lógica da
// fila aberta: se o contato tem vendedor, recebem ele, os Gerentes e os Admins; se não
// tem (ou o pedido ficou sem contato), recebem todos os usuários ativos da empresa.
// A tela de Pedidos não muda: todos continuam vendo todos os pedidos.

import type { SupabaseClient } from "@supabase/supabase-js"
import type { createServiceClient } from "@/integrations/supabase/service"
import { gravarNotificacoes, usuariosAtivosDaEmpresa } from "@/lib/notificacoes"

type ServiceClient = ReturnType<typeof createServiceClient>

const emReais = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

/** Avisa quem deve saber do pedido. Devolve quem recebeu. Nunca derruba o pedido. */
export async function avisarPedidoNovo(svc: ServiceClient, workspaceId: string, pedidoId: string): Promise<string[]> {
  try {
    const { data: pedido } = await svc
      .from("catalog_orders")
      .select("id, number, customer_name, total, contact_id")
      .eq("id", pedidoId)
      .eq("workspace_id", workspaceId)
      .maybeSingle()
    if (!pedido) return []

    let vendedor: string | null = null
    if (pedido.contact_id) {
      const { data: contato } = await svc
        .from("contacts")
        .select("atendente_id")
        .eq("id", pedido.contact_id)
        .eq("workspace_id", workspaceId)
        .maybeSingle()
      vendedor = contato?.atendente_id ?? null
    }

    const ativos = await usuariosAtivosDaEmpresa(svc as unknown as SupabaseClient, workspaceId)
    let destinatarios = ativos
    if (vendedor) {
      const gestao = await usuariosAtivosDaEmpresa(svc as unknown as SupabaseClient, workspaceId, ["admin", "gerente"])
      // Vendedor desativado não recebe: ficam os Gerentes e os Admins
      destinatarios = [...gestao, ...(ativos.includes(vendedor) ? [vendedor] : [])]
    }

    return await gravarNotificacoes(svc as unknown as SupabaseClient, {
      workspaceId,
      destinatarios,
      tipo: "pedido_novo",
      titulo: "Novo pedido",
      detalhe: `Pedido nº ${pedido.number} · ${pedido.customer_name} · ${emReais(Number(pedido.total))}`,
      link: `/catalogo/pedidos?pedido=${pedido.id}`,
      chave: `pedido:${pedido.id}`,
    })
  } catch {
    return []
  }
}
