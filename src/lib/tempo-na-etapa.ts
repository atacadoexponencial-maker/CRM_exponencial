// "Tempo na etapa" do painel do card no Pipeline: há quanto tempo o card está na etapa,
// em palavras. Sem banco, para poder ser testado.

export function calcularTempoNaEtapa(etapaChangedAt: string, agora: Date = new Date()): string {
  const mudou = new Date(etapaChangedAt)
  const diffMs = agora.getTime() - mudou.getTime()
  // O relógio do banco pode estar milissegundos à frente do servidor; card recém-criado é "Hoje", nunca "-1 dias".
  const diffDias = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)))

  if (diffDias === 0) return "Hoje"
  if (diffDias === 1) return "1 dia"
  if (diffDias < 7) return `${diffDias} dias`
  const semanas = Math.floor(diffDias / 7)
  if (semanas === 1) return "1 semana"
  // Até completar 30 dias, semanas: 28 e 29 dias são "4 semanas", e não "0 meses" (QA de 08/12/2026).
  if (diffDias < 30) return `${semanas} semanas`
  const meses = Math.floor(diffDias / 30)
  if (meses === 1) return "1 mês"
  return `${meses} meses`
}
