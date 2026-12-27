// B65-05: "Lembrete para agora" no sino, quando chega a hora de um lembrete da Agenda.
//
// **Só backend.** Roda no relógio das automações (`/api/automacoes/relogio`, que o
// gateway chama a cada 15 segundos). Recebe só o dono do lembrete.
//
// Cada lembrete avisa uma vez: `reminders.notificado_em` marca o que já avisou. O
// lembrete adiado (hora nova, depois da marca) avisa de novo na hora nova. Lembrete
// concluído ou apagado antes da hora não aparece na procura.

import type { SupabaseClient } from "@supabase/supabase-js"
import { createServiceClient } from "@/integrations/supabase/service"
import { gravarNotificacoes, usuariosAtivosDaEmpresa } from "@/lib/notificacoes"

/** Lembrete vencido há mais tempo que isto não avisa: evita uma enxurrada de avisos velhos. */
export const JANELA_DO_LEMBRETE_MS = 24 * 60 * 60 * 1000
/** Quantos lembretes uma chamada do relógio trata. O resto fica para a seguinte. */
const LOTE = 200

type Lembrete = {
  id: string
  workspace_id: string
  atendente_id: string
  instrucao: string
  due_at: string
  notificado_em: string | null
  contact: { name: string | null; excluido_em: string | null } | null
}

/** Avisa os lembretes pendentes que venceram e ainda não avisaram. Devolve quantos avisou. */
export async function avisarLembretesVencidos(agora: Date = new Date()): Promise<number> {
  // Sem os tipos gerados: `notificado_em` ainda não está em `types.ts` (ver `index.ts`)
  const svc = createServiceClient() as unknown as SupabaseClient
  const { data } = await svc
    .from("reminders")
    .select("id, workspace_id, atendente_id, instrucao, due_at, notificado_em, contact:contacts(name, excluido_em)")
    .eq("status", "pendente")
    .lte("due_at", agora.toISOString())
    .gt("due_at", new Date(agora.getTime() - JANELA_DO_LEMBRETE_MS).toISOString())
    .order("due_at", { ascending: true })
    .limit(LOTE)

  const pendentes = ((data ?? []) as unknown as Lembrete[]).filter(
    (l) => l.notificado_em === null || new Date(l.notificado_em).getTime() < new Date(l.due_at).getTime(),
  )

  const ativosPorEmpresa = new Map<string, Promise<string[]>>()
  const ativosDa = (workspaceId: string) => {
    if (!ativosPorEmpresa.has(workspaceId)) ativosPorEmpresa.set(workspaceId, usuariosAtivosDaEmpresa(svc, workspaceId))
    return ativosPorEmpresa.get(workspaceId)!
  }

  let avisados = 0
  for (const lembrete of pendentes) {
    // Reserva o lembrete antes de avisar: duas chamadas juntas do relógio não avisam duas vezes
    let reserva = svc.from("reminders").update({ notificado_em: agora.toISOString() }).eq("id", lembrete.id).eq("status", "pendente").eq("due_at", lembrete.due_at)
    reserva = lembrete.notificado_em === null ? reserva.is("notificado_em", null) : reserva.eq("notificado_em", lembrete.notificado_em)
    const { data: reservado } = await reserva.select("id")
    if ((reservado ?? []).length === 0) continue

    // Contato na lixeira ou dono desativado: o lembrete fica marcado e ninguém é avisado
    if (lembrete.contact?.excluido_em) continue
    if (!(await ativosDa(lembrete.workspace_id)).includes(lembrete.atendente_id)) continue

    const contato = lembrete.contact?.name?.trim()
    const recebeu = await gravarNotificacoes(svc, {
      workspaceId: lembrete.workspace_id,
      destinatarios: [lembrete.atendente_id],
      tipo: "lembrete_vencido",
      titulo: "Lembrete para agora",
      detalhe: contato ? `${lembrete.instrucao.trim()} · ${contato}` : lembrete.instrucao.trim(),
      link: "/agenda",
      chave: `lembrete:${lembrete.id}:${lembrete.due_at}`,
    })
    if (recebeu.length > 0) avisados += 1
  }
  return avisados
}
