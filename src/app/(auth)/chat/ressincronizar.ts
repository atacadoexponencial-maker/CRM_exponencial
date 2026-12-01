// A tela do chat recebe mensagem nova só pelo aviso em tempo real. Se a conexão
// cai (notebook que hiberna, aba em segundo plano, Wi-Fi instável), o aviso que
// chegou nesse intervalo se perde: a mensagem está no banco, mas só aparecia
// depois de recarregar a página. Quando a conexão volta, ou a aba volta a ficar
// visível, a tela relê a conversa aberta e o topo da caixa de entrada.

import type { Conversa } from "./tipos-conversa"
import type { Mensagem } from "./tipos-mensagem"

/**
 * A lista do servidor manda. As que o atendente acabou de enviar e ainda não
 * trocaram o id provisório (`local-…`) ficam no fim, para não sumirem da tela.
 */
export function mesclarMensagensDoServidor(servidor: Mensagem[], tela: Mensagem[]): Mensagem[] {
  const provisorias = tela.filter((m) => m.id.startsWith("local-"))
  return provisorias.length === 0 ? servidor : [...servidor, ...provisorias]
}

/**
 * O topo relido vem primeiro, na ordem do servidor e com os dados dele; as
 * conversas mais antigas que já estavam carregadas continuam abaixo.
 */
export function mesclarConversasRecentes(tela: Conversa[], recentes: Conversa[]): Conversa[] {
  const ids = new Set(recentes.map((c) => c.id))
  return [...recentes, ...tela.filter((c) => !ids.has(c.id))]
}
