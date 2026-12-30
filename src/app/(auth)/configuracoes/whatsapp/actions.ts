"use server"

import { revalidatePath } from "next/cache"
import { createClient as createSsrClient } from "@/integrations/supabase/server"
import { sessaoAtual } from "@/lib/sessao"
import { normalizarWhatsapp } from "@/lib/telefone"
import { createServiceClient } from "@/integrations/supabase/service"
import { clienteGatewayDoAmbiente } from "@/lib/whatsapp/gateway/cliente"
import {
  criarConexaoDoGateway,
  listarConexoes,
  type BancoDeConexoes,
  type ConexaoListada,
} from "@/lib/whatsapp/gateway/instancias"
import { aceiteEstaVigente, VERSAO_DO_TERMO } from "@/lib/whatsapp/gateway/termo"
import {
  pedirCodigoDoGateway,
  pedirQrDoGateway,
  type QrParaExibir,
} from "@/lib/whatsapp/gateway/pareamento"
import { consultarEstado, motivoEmPortugues } from "@/lib/whatsapp/gateway/estado"
import {
  operarInstancia,
  reconectarInstancia,
  type OperacaoDeCicloDeVida,
} from "@/lib/whatsapp/gateway/ciclo-de-vida"
import { aplicarEstadoDaInstancia } from "@/lib/whatsapp/eventos-de-operacao"
import { pedirHistoricoDoCelular } from "@/lib/whatsapp/historico-do-celular"
import { refletirEstadoNaCentral, resolverAlertasDoNumeroRemovido } from "@/lib/whatsapp/alertas-de-numero"
import {
  esquemaPerfilComercial,
  FOTO_PERFIL,
  lerPerfilComercial,
  salvarPerfilComercial,
  trocarFotoDoPerfil,
  type Credenciais,
  type EntradaPerfilComercial,
  type PerfilComercial,
} from "@/lib/whatsapp/perfil-comercial-meta"
import { GRAPH } from "@/lib/whatsapp/versao-da-graph"
import { pedirConjuntoDeDados } from "@/lib/whatsapp/eventos-do-meta"

export type ConexaoWhatsApp = {
  id: string
  phoneNumber: string
  displayName: string
  status: string
  /** B23-06: número que continua em uso no WhatsApp Business do celular. */
  emUsoNoCelular: boolean
  /** B66-02: este número envia conversões ao Meta. */
  eventosDoMetaLigados: boolean
}

// O tipo NÃO é reexportado daqui: arquivo "use server" só pode exportar função,
// e reexportar tipo quebra o build. Quem precisa importa de
// `@/lib/whatsapp/gateway/instancias`.

export async function listarConexaoWhatsApp(): Promise<ConexaoWhatsApp | null> {
  const { supabase: ssrClient, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return null

  const { data } = await ssrClient
    .from("whatsapp_connections")
    .select("id, phone_number, display_name, status, em_uso_no_celular, meta_dataset_id")
    .eq("workspace_id", perfil.workspace_id)
    // Só a API Oficial (canal nulo é da Meta): número do canal direto não fecha o fluxo da Meta
    .or("canal.eq.meta,canal.is.null")
    // B23-06: removida fica arquivada para as conversas, fora do fluxo
    .neq("status", "removed")
    .maybeSingle()

  if (!data) return null

  return {
    id: data.id,
    phoneNumber: data.phone_number,
    displayName: data.display_name,
    status: data.status,
    emUsoNoCelular: data.em_uso_no_celular === true,
    eventosDoMetaLigados: Boolean(data.meta_dataset_id),
  }
}

/**
 * Todas as conexões do workspace, com o canal de cada uma (B2-02).
 *
 * Substitui a premissa de uma conexão por workspace: o canal direto existe
 * justamente para ter vários números. `listarConexaoWhatsApp` continua
 * existindo porque o fluxo da Meta depende dela.
 *
 * Lê com o cliente do usuário: a RLS garante que ninguém veja conexão de outro
 * workspace, e a migration de B2-02 mantém as credenciais fora do alcance do
 * cliente.
 */
export async function listarConexoesWhatsApp(): Promise<ConexaoListada[]> {
  const { supabase: ssrClient, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return []

  return listarConexoes(
    ssrClient as unknown as BancoDeConexoes,
    perfil.workspace_id as string
  )
}

/**
 * O termo vigente já foi aceito nesta empresa? (B3-01)
 *
 * Aceite de versão anterior não conta: o texto mudou, e o que o cliente leu não
 * é o que está valendo.
 */
export async function termoDoCanalDiretoAceito(): Promise<boolean> {
  const { supabase: ssrClient, user, perfil } = await sessaoAtual()
  if (!user || !perfil) return false

  const { data } = await ssrClient
    .from("gateway_terms_acceptance")
    .select("terms_version")
    .eq("workspace_id", perfil.workspace_id)
    .eq("terms_version", VERSAO_DO_TERMO)
    .limit(1)
    .maybeSingle()

  return aceiteEstaVigente(data)
}

/**
 * Registra o aceite do termo (B3-01): quem aceitou, quando e qual versão.
 *
 * Uma linha por aceite, nunca um update: o aceite antigo continua sendo prova
 * do que valia naquela data.
 */
export async function aceitarTermoDoCanalDireto(): Promise<{ erro?: string }> {
  const ssrClient = await createSsrClient()
  const { data: { user } } = await ssrClient.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { data: perfil } = await ssrClient
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (perfil?.role !== "admin") return { erro: "Sem permissão" }

  const { error } = await ssrClient.from("gateway_terms_acceptance").insert({
    workspace_id: perfil.workspace_id as string,
    accepted_by: user.id,
    terms_version: VERSAO_DO_TERMO,
  })

  if (error) return { erro: "Não foi possível registrar o aceite. Tente novamente." }

  revalidatePath("/configuracoes/whatsapp")
  return {}
}

/**
 * Cria uma conexão pelo canal direto (B2-02): abre a instância no gateway e
 * grava o número como "em pareamento".
 *
 * Grava com o service client, e não com o do usuário: o `instance_token` é
 * segredo e a migration de B2-02 tirou essa coluna do alcance do cliente
 * autenticado — inserir por ele falharia.
 *
 * O QR ainda não é pedido aqui: pedir o código é a B2-03.
 */
export async function criarConexaoCanalDireto(): Promise<{ erro?: string; instanceId?: string }> {
  const ssrClient = await createSsrClient()
  const { data: { user } } = await ssrClient.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { data: perfil } = await ssrClient
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  // Autorização no backend, como no resto do arquivo: a tela esconder o botão
  // não é proteção.
  if (perfil?.role !== "admin") return { erro: "Sem permissão" }

  // B3-01: sem aceite da versão vigente do termo, não conecta. A conferência
  // vem ANTES de falar com o gateway: instância criada sem aceite seria uma
  // conexão que não deveria existir, e o token dela é irrecuperável.
  if (!(await termoDoCanalDiretoAceito())) {
    return { erro: "Aceite o termo de responsabilidade antes de conectar pelo canal direto." }
  }

  let cliente
  try {
    cliente = clienteGatewayDoAmbiente()
  } catch {
    // Variável de ambiente ausente é erro de configuração do servidor, e a
    // mensagem não pode repetir o nome do segredo para o navegador.
    return { erro: "O canal direto não está configurado neste ambiente." }
  }

  const resultado = await criarConexaoDoGateway({
    cliente,
    supabase: createServiceClient() as unknown as BancoDeConexoes,
    workspaceId: perfil.workspace_id as string,
    webhookUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? "https://crmatacadoexp.com"}/api/webhooks/gateway`,
  })

  if (!resultado.ok) return { erro: resultado.erro }

  revalidatePath("/configuracoes/whatsapp")
  return { instanceId: resultado.instanceId }
}

/**
 * Instância do canal direto do workspace, com o token (B2-03).
 *
 * Lê com o service client: a coluna `instance_token` está fora do alcance do
 * cliente autenticado desde a B2-02, e é ela que autoriza o pareamento.
 *
 * Devolve só o que o backend precisa — este valor **nunca** é retornado a uma
 * Server Action nem chega ao navegador.
 */
async function instanciaDoCanalDireto(
  workspaceId: string
): Promise<{ conexaoId: string; instanceId: string; instanceToken: string } | null> {
  const { data } = await createServiceClient()
    .from("whatsapp_connections")
    .select("id, instance_id, instance_token")
    .eq("workspace_id", workspaceId)
    .eq("canal", "gateway")
    .not("instance_id", "is", null)
    .neq("status", "removed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!data?.instance_id || !data?.instance_token) return null

  return {
    conexaoId: data.id as string,
    instanceId: data.instance_id as string,
    instanceToken: data.instance_token as string,
  }
}

/** Admin do workspace, ou o motivo da recusa. Usado pelas actions de pareamento. */
async function adminDoWorkspace(): Promise<{ workspaceId: string } | { erro: string }> {
  const ssrClient = await createSsrClient()
  const { data: { user } } = await ssrClient.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { data: perfil } = await ssrClient
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (perfil?.role !== "admin") return { erro: "Sem permissão" }

  return { workspaceId: perfil.workspace_id as string }
}

/**
 * Pede o código visual de pareamento (B2-03).
 *
 * Devolve a **imagem pronta**: o conteúdo bruto do código não precisa circular
 * no navegador. Renovar é chamar esta action de novo — vencido sem leitura, o
 * gateway já gerou outro.
 */
export async function pedirQrCodeCanalDireto(
  /** B9-02: QR de um número específico (reconexão sem sessão). Sem id, o mais recente. */
  conexaoId?: string
): Promise<{ erro?: string; qr?: QrParaExibir }> {
  const autorizacao = await adminDoWorkspace()
  if ("erro" in autorizacao) return { erro: autorizacao.erro }

  const instancia = conexaoId
    ? await conexaoDoCanalDiretoPorId(autorizacao.workspaceId, conexaoId)
    : await instanciaDoCanalDireto(autorizacao.workspaceId)
  if (!instancia) return { erro: "Nenhum número do canal direto para parear nesta empresa." }

  let cliente
  try {
    cliente = clienteGatewayDoAmbiente()
  } catch {
    return { erro: "O canal direto não está configurado neste ambiente." }
  }

  const resultado = await pedirQrDoGateway(cliente, instancia.instanceId, instancia.instanceToken)
  return resultado.ok ? { qr: resultado.dados } : { erro: resultado.erro }
}

/**
 * Pede o código digitado para um número (B2-03), caminho alternativo ao QR.
 */
export async function pedirCodigoDePareamento(
  numero: string
): Promise<{ erro?: string; codigo?: string; expiresAt?: string }> {
  const autorizacao = await adminDoWorkspace()
  if ("erro" in autorizacao) return { erro: autorizacao.erro }

  const instancia = await instanciaDoCanalDireto(autorizacao.workspaceId)
  if (!instancia) return { erro: "Nenhum número do canal direto para parear nesta empresa." }

  let cliente
  try {
    cliente = clienteGatewayDoAmbiente()
  } catch {
    return { erro: "O canal direto não está configurado neste ambiente." }
  }

  const resultado = await pedirCodigoDoGateway(
    cliente,
    instancia.instanceId,
    instancia.instanceToken,
    numero
  )

  return resultado.ok
    ? { codigo: resultado.dados.pairing_code, expiresAt: resultado.dados.expires_at }
    : { erro: resultado.erro }
}

/**
 * Pergunta ao gateway em que estado a conexão está e grava o resultado (B2-04).
 *
 * A gravação usa o mesmo caminho do evento `instance.state` do webhook
 * (`aplicarEstadoDaInstancia`): dois caminhos escrevendo o mesmo campo por
 * lugares diferentes divergiriam no primeiro detalhe esquecido.
 *
 * Quem chama é a tela de pareamento, enquanto ela está aberta. Depois de
 * conectado, quem avisa é o gateway.
 */
export async function sincronizarEstadoCanalDireto(
  /** B9-02: acompanhar um número específico. Sem id, o mais recente. */
  conexaoId?: string
): Promise<{
  erro?: string
  estado?: { state: string; phoneNumber: string | null; displayName: string | null; motivo: string | null }
}> {
  const autorizacao = await adminDoWorkspace()
  if ("erro" in autorizacao) return { erro: autorizacao.erro }

  const instancia = conexaoId
    ? await conexaoDoCanalDiretoPorId(autorizacao.workspaceId, conexaoId).then((c) => (c ? { ...c, conexaoId } : null))
    : await instanciaDoCanalDireto(autorizacao.workspaceId)
  if (!instancia) return { erro: "Nenhum número do canal direto nesta empresa." }

  let cliente
  try {
    cliente = clienteGatewayDoAmbiente()
  } catch {
    return { erro: "O canal direto não está configurado neste ambiente." }
  }

  const resultado = await consultarEstado(cliente, instancia.instanceId, instancia.instanceToken)
  if (!resultado.ok) return { erro: resultado.erro }

  const service = createServiceClient()
  await aplicarEstadoDaInstancia({
    supabase: service as never,
    connectionId: instancia.conexaoId,
    evento: resultado.estado,
  })

  revalidatePath("/configuracoes/whatsapp")

  return {
    estado: {
      state: resultado.estado.state,
      phoneNumber: resultado.estado.phone_number,
      displayName: resultado.estado.display_name,
      motivo: motivoEmPortugues(resultado.estado.reason),
    },
  }
}

/**
 * Uma conexão do canal direto por id, com o token (B2-05).
 *
 * Diferente de `instanciaDoCanalDireto`, que pega a mais recente do workspace:
 * aqui o admin escolheu um número específico, e o workspace é conferido para o
 * id não virar caminho para operar conexão de outro cliente.
 */
async function conexaoDoCanalDiretoPorId(
  workspaceId: string,
  conexaoId: string
): Promise<{ instanceId: string; instanceToken: string } | null> {
  const { data } = await createServiceClient()
    .from("whatsapp_connections")
    .select("instance_id, instance_token")
    .eq("id", conexaoId)
    .eq("workspace_id", workspaceId)
    .eq("canal", "gateway")
    .maybeSingle()

  if (!data?.instance_id || !data?.instance_token) return null

  return { instanceId: data.instance_id as string, instanceToken: data.instance_token as string }
}

/**
 * Desconectar, encerrar no aparelho ou remover um número do canal direto (B2-05).
 *
 * A ordem é: **gateway primeiro, CRM depois.** Se o gateway recusar, nada muda
 * no CRM — o contrário deixaria a tela dizendo "desconectado" com o número
 * ainda enviando.
 *
 * Remoção apaga a linha: número removido não pode deixar resto que o CRM tente
 * usar depois, e o `instance_token` dele não serve para mais nada.
 */
export async function operarNumeroCanalDireto(
  conexaoId: string,
  operacao: OperacaoDeCicloDeVida
): Promise<{ erro?: string; estado?: string }> {
  const autorizacao = await adminDoWorkspace()
  if ("erro" in autorizacao) return { erro: autorizacao.erro }

  const conexao = await conexaoDoCanalDiretoPorId(autorizacao.workspaceId, conexaoId)
  if (!conexao) return { erro: "Conexão não encontrada nesta empresa." }

  let cliente
  try {
    cliente = clienteGatewayDoAmbiente()
  } catch {
    return { erro: "O canal direto não está configurado neste ambiente." }
  }

  const resultado = await operarInstancia(
    cliente,
    conexao.instanceId,
    conexao.instanceToken,
    operacao
  )

  const service = createServiceClient()

  // Instância que já não existe no gateway: a operação pedida está feita do
  // lado de lá, e insistir não muda nada. O CRM acerta a própria cópia.
  if (!resultado.ok && !resultado.jaNaoExiste) return { erro: resultado.erro }

  // Removido é arquivado, não apagado: as conversas e campanhas antigas apontam
  // para esta conexão, e o banco recusava o delete — em silêncio, com o número
  // já fora do gateway e ainda "conectado" na tela. Instância que o gateway não
  // conhece mais vira removida pelo mesmo caminho, seja qual for a operação.
  const removida = operacao === "remover" || !resultado.ok
  const { error } = await service
    .from("whatsapp_connections")
    .update({
      status: removida ? "removed" : resultado.estado,
      // A operação foi pedida por nós: não há motivo de transição, e isto
      // limpa um "connection_lost" velho que estivesse na tela.
      state_reason: null,
      // B9-03: só a pausa pedida marca desde quando; as outras não são pausa.
      disconnected_at: operacao === "desconectar" && resultado.ok ? new Date().toISOString() : null,
    })
    .eq("id", conexaoId)

  if (error) {
    return { erro: "O gateway fez a operação, mas o CRM não conseguiu registrá-la. Tente de novo." }
  }

  // Número removido não deixa alerta aberto na central.
  if (removida) await resolverAlertasDoNumeroRemovido({ supabase: service, connectionId: conexaoId })

  revalidatePath("/configuracoes/whatsapp")

  return resultado.ok ? { estado: resultado.estado } : { estado: "removed" }
}

/**
 * Reconectar um número desconectado com a sessão guardada (B9-02), sem QR.
 *
 * Gateway primeiro, CRM depois, como nas outras operações. O gateway responde
 * `connecting`; o desfecho (`connected`, ou `disconnected` com o motivo) chega
 * pelo webhook e pela sondagem `sincronizarEstadoDoNumero`.
 */
export async function reconectarNumeroCanalDireto(
  conexaoId: string
): Promise<{ erro?: string; precisaQr?: boolean; estado?: string }> {
  const autorizacao = await adminDoWorkspace()
  if ("erro" in autorizacao) return { erro: autorizacao.erro }

  const conexao = await conexaoDoCanalDiretoPorId(autorizacao.workspaceId, conexaoId)
  if (!conexao) return { erro: "Conexão não encontrada nesta empresa." }

  let cliente
  try {
    cliente = clienteGatewayDoAmbiente()
  } catch {
    return { erro: "O canal direto não está configurado neste ambiente." }
  }

  const resultado = await reconectarInstancia(cliente, conexao.instanceId, conexao.instanceToken)
  if (!resultado.ok) return { erro: resultado.erro, precisaQr: resultado.precisaQr }

  const { error } = await createServiceClient()
    .from("whatsapp_connections")
    .update({ status: resultado.estado, state_reason: null })
    .eq("id", conexaoId)

  if (error) {
    return { erro: "O gateway aceitou a reconexão, mas o CRM não conseguiu registrá-la. Tente de novo." }
  }

  revalidatePath("/configuracoes/whatsapp")
  return { estado: resultado.estado }
}

/**
 * Sondagem de um número durante a reconexão (B9-02).
 *
 * `connected` é gravado aqui mesmo. `disconnected` **não** é gravado: o motivo
 * (`session_closed_on_device`) chega só pelo webhook, e gravar a consulta, que
 * vem sem motivo, apagaria o que o webhook escreveu. Enquanto o webhook não
 * chega, a cópia do CRM ainda diz `connecting`, e a tela continua esperando.
 */
export async function sincronizarEstadoDoNumero(
  conexaoId: string
): Promise<{ erro?: string; estado?: string; motivo?: string | null; precisaQr?: boolean }> {
  const autorizacao = await adminDoWorkspace()
  if ("erro" in autorizacao) return { erro: autorizacao.erro }

  const conexao = await conexaoDoCanalDiretoPorId(autorizacao.workspaceId, conexaoId)
  if (!conexao) return { erro: "Conexão não encontrada nesta empresa." }

  let cliente
  try {
    cliente = clienteGatewayDoAmbiente()
  } catch {
    return { erro: "O canal direto não está configurado neste ambiente." }
  }

  const resultado = await consultarEstado(cliente, conexao.instanceId, conexao.instanceToken)
  if (!resultado.ok) return { erro: resultado.erro }

  const service = createServiceClient()

  if (resultado.estado.state === "disconnected") {
    const { data } = await service
      .from("whatsapp_connections")
      .select("status, state_reason")
      .eq("id", conexaoId)
      .maybeSingle()

    if (data?.status === "connecting") return { estado: "connecting" }

    const reason = (data?.state_reason as string | null) ?? null
    return {
      estado: "disconnected",
      motivo: motivoEmPortugues(reason),
      precisaQr: reason === "session_closed_on_device",
    }
  }

  await aplicarEstadoDaInstancia({
    supabase: service as never,
    connectionId: conexaoId,
    workspaceId: autorizacao.workspaceId,
    evento: resultado.estado,
  })

  revalidatePath("/configuracoes/whatsapp")
  return { estado: resultado.estado.state }
}

const NUMERO_EM_OUTRA_EMPRESA = "Este número já está conectado em outra empresa."
// B23-01: um número não fica no canal direto e na API Oficial ao mesmo tempo (decisão B1-01).
const NUMERO_NO_CANAL_DIRETO =
  "Este número já está conectado pelo canal direto. Desconecte-o lá antes de conectá-lo pela API Oficial."
const ERRO_GENERICO = "Não foi possível conectar o número. Tente novamente."
// B23-06: a Meta não deixa o CRM desligar nem religar número em uso no celular.
const DESCONECTAR_SO_PELO_APLICATIVO =
  "Este número está em uso no WhatsApp Business do celular. Para desconectá-lo, use o aplicativo: Configurações > Conta > Plataforma Comercial."
const RECONECTAR_SO_PELA_META =
  "Este número está em uso no WhatsApp Business do celular. Conecte-o de novo pela janela da Meta, nesta página."

/** B23-06: a conexão da empresa é de número em uso no celular? Decidido no servidor, não pela tela. */
async function emUsoNoCelular(id: string, workspaceId: string): Promise<boolean> {
  const { data } = await createServiceClient()
    .from("whatsapp_connections")
    .select("em_uso_no_celular")
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .maybeSingle()
  return data?.em_uso_no_celular === true
}

/**
 * B23-01: o número que a Meta acabou de ligar à WABA. Quando a janela da Meta termina
 * pelo caminho do WhatsApp Business do celular, o evento pode vir só com o `waba_id`;
 * aí o número é o da WABA que está em uso no aplicativo (`is_on_biz_app`), ou o único
 * que ela tem.
 */
async function descobrirNumeroDaWaba(wabaId: string, accessToken: string): Promise<string | null> {
  const res = await fetch(
    `${GRAPH}/${wabaId}/phone_numbers?fields=id,is_on_biz_app&access_token=${accessToken}`
  )
  if (!res.ok) return null
  const { data } = (await res.json()) as { data?: { id: string; is_on_biz_app?: boolean }[] }
  const numeros = data ?? []
  const noCelular = numeros.find((n) => n.is_on_biz_app === true)
  if (noCelular) return noCelular.id
  return numeros.length === 1 ? numeros[0].id : null
}

export async function completarConexaoWhatsApp(params: {
  code: string
  /** Pode faltar quando a Meta conclui pelo caminho do WhatsApp Business do celular (B23-01). */
  phoneNumberId?: string
  wabaId: string
  /** B23-01: escolha do Admin antes de conectar; gravada uma vez, lida na B23-03. */
  criarCardsDoHistorico?: boolean
}): Promise<{ erro?: string }> {
  const ssrClient = await createSsrClient()
  const { data: { user } } = await ssrClient.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { data: perfil } = await ssrClient
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (perfil?.role !== "admin") return { erro: "Sem permissão" }

  const workspaceId: string = perfil.workspace_id

  // B23-06: a conexão desta empresa com o mesmo número é reconexão, e é atualizada no
  // lugar (as conversas continuam ligadas a ela). Vale também para o número que a
  // empresa removeu e conecta de novo: a conexão removida volta, com as conversas
  // (SUP-B23-18). Qualquer outro número ativo barra, como antes.
  const service = createServiceClient()
  const { data: daEmpresa } = await service
    .from("whatsapp_connections")
    .select("id, phone_number_id, status")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
  function conexaoDoNumero(id: string) {
    const doNumero = (daEmpresa ?? []).filter((c) => c.phone_number_id === id)
    return doNumero.find((c) => c.status !== "removed") ?? doNumero[0] ?? null
  }
  function temOutroNumeroAtivo(id: string) {
    return (daEmpresa ?? []).some((c) => c.status !== "removed" && c.phone_number_id !== id)
  }
  // Sem o id do número (caminho do celular, B23-01), a conferência fica para depois
  // de descobri-lo pela WABA.
  if (params.phoneNumberId && temOutroNumeroAtivo(params.phoneNumberId)) {
    return { erro: "Já existe um número conectado" }
  }

  // B44-01: um número da Meta é de uma empresa só. Confere antes de falar com a Meta,
  // pela chave de serviço, porque o navegador só enxerga as conexões da própria empresa.
  // B23-06: número que a outra empresa removeu está livre (SUP-B23-18).
  async function emOutraEmpresa(phoneNumberId: string) {
    const { data } = await service
      .from("whatsapp_connections")
      .select("id")
      .eq("phone_number_id", phoneNumberId)
      .neq("workspace_id", workspaceId)
      .neq("status", "removed")
      .limit(1)
    return Boolean(data?.length)
  }

  if (params.phoneNumberId && (await emOutraEmpresa(params.phoneNumberId))) {
    return { erro: NUMERO_EM_OUTRA_EMPRESA }
  }

  const appId = process.env.NEXT_PUBLIC_META_APP_ID!
  const appSecret = process.env.META_APP_SECRET!

  const tokenRes = await fetch(
    `${GRAPH}/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&code=${params.code}`
  )

  if (!tokenRes.ok) return { erro: ERRO_GENERICO }

  const tokenData = await tokenRes.json()
  const accessToken: string = tokenData.access_token
  if (!accessToken) return { erro: ERRO_GENERICO }

  // B23-01: sem o id do número no evento da Meta, ele é descoberto pela WABA.
  let phoneNumberId = params.phoneNumberId
  if (!phoneNumberId) {
    phoneNumberId = (await descobrirNumeroDaWaba(params.wabaId, accessToken)) ?? undefined
    if (!phoneNumberId) return { erro: ERRO_GENERICO }
    if (temOutroNumeroAtivo(phoneNumberId)) return { erro: "Já existe um número conectado" }
    if (await emOutraEmpresa(phoneNumberId)) return { erro: NUMERO_EM_OUTRA_EMPRESA }
  }
  const reconexao = conexaoDoNumero(phoneNumberId)

  const phoneRes = await fetch(
    `${GRAPH}/${phoneNumberId}?fields=display_phone_number,verified_name,is_on_biz_app&access_token=${accessToken}`
  )

  if (!phoneRes.ok) return { erro: ERRO_GENERICO }

  const phoneData = await phoneRes.json()
  const phoneNumber: string = phoneData.display_phone_number
  const displayName: string = phoneData.verified_name
  // B23-01: a Meta diz se o número continua em uso no WhatsApp Business do celular.
  // É o servidor que decide, não o que o navegador recebeu na janela.
  const emUsoNoCelular = phoneData.is_on_biz_app === true

  if (!phoneNumber || !displayName) return { erro: ERRO_GENERICO }

  // B23-01: número que já está no canal direto, em qualquer empresa, não entra pela
  // API Oficial (SUP-B23-11). A Meta devolve "+55 11 9…" e o canal direto guarda só dígitos.
  const digitos = normalizarWhatsapp(phoneNumber)
  if (digitos) {
    const { data: noCanalDireto } = await service
      .from("whatsapp_connections")
      .select("id")
      .eq("canal", "gateway")
      .eq("phone_number", digitos)
      .neq("status", "removed")
      .limit(1)
    if (noCanalDireto?.length) return { erro: NUMERO_NO_CANAL_DIRETO }
  }

  // B23-01: número em uso no celular já está registrado; a Meta manda pular este passo.
  if (!emUsoNoCelular) {
    const registerRes = await fetch(
      `${GRAPH}/${phoneNumberId}/register`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          pin: "000000",
        }),
      }
    )

    if (!registerRes.ok) {
      const registerError = await registerRes.text()
      console.error("[whatsapp] erro ao registrar número:", registerError)
      return { erro: "Número conectado à WABA mas não foi possível registrá-lo no WhatsApp. Tente novamente." }
    }
  }

  const subscribeRes = await fetch(
    `${GRAPH}/${params.wabaId}/subscribed_apps`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  )

  if (!subscribeRes.ok) {
    const subscribeError = await subscribeRes.text()
    console.error("[whatsapp] erro ao inscrever webhook na WABA:", subscribeError)
    return { erro: "Número registrado mas não foi possível configurar o recebimento de mensagens. Tente novamente." }
  }

  // B23-06: reconectar o mesmo número volta a conexão a "connected", com o token novo,
  // sem criar outra: conversas e contatos continuam os mesmos.
  if (reconexao) {
    const { error } = await service
      .from("whatsapp_connections")
      .update({
        phone_number: phoneNumber,
        display_name: displayName,
        status: "connected",
        state_reason: null,
        disconnected_at: null,
        waba_id: params.wabaId,
        access_token: accessToken,
        em_uso_no_celular: emUsoNoCelular,
        // B66-02: conta e token novos; os eventos do Meta voltam desligados, e o Admin liga de novo
        meta_dataset_id: null,
      })
      .eq("id", reconexao.id)
    // Outra empresa conectou o mesmo número entre a conferência e aqui: o índice único recusa.
    if (error?.code === "23505") return { erro: NUMERO_EM_OUTRA_EMPRESA }
    if (error) return { erro: ERRO_GENERICO }
    await refletirEstadoNaCentral({ supabase: service, workspaceId, connectionId: reconexao.id, estado: "connected" })
    revalidatePath("/configuracoes/whatsapp")
    return {}
  }

  // B44-01: criar conexão é só do servidor; o navegador não grava mais nesta tabela.
  const { data: criada, error } = await service
    .from("whatsapp_connections")
    .insert({
      workspace_id: workspaceId,
      phone_number: phoneNumber,
      display_name: displayName,
      status: "connected",
      waba_id: params.wabaId,
      phone_number_id: phoneNumberId,
      access_token: accessToken,
      // B23-01
      em_uso_no_celular: emUsoNoCelular,
      criar_cards_do_historico: params.criarCardsDoHistorico === true,
    })
    .select("id")
    .single()

  // Outra empresa gravou o mesmo número entre a conferência e aqui: o índice único recusa.
  if (error?.code === "23505") return { erro: NUMERO_EM_OUTRA_EMPRESA }
  if (error || !criada) return { erro: ERRO_GENERICO }

  // B23-02: número em uso no celular tem conversas antigas; o pedido à Meta sai
  // agora, sem ação do Admin, e o cartão passa a mostrar o andamento.
  if (emUsoNoCelular) {
    await pedirHistoricoDoCelular({ supabase: service, connectionId: criada.id, phoneNumberId, accessToken })
  }

  revalidatePath("/configuracoes/whatsapp")
  return {}
}

export async function removerConexaoWhatsApp(
  id: string
): Promise<{ erro?: string }> {
  const ssrClient = await createSsrClient()
  const { data: { user } } = await ssrClient.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { data: perfil } = await ssrClient
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (perfil?.role !== "admin") return { erro: "Sem permissão" }

  // B23-06: removida fica arquivada (como no canal direto), para as conversas e os
  // contatos continuarem ligados a ela, e deixa de reservar o número: qualquer empresa
  // pode conectá-lo (SUP-B23-18). Só o servidor altera conexão.
  const service = createServiceClient()
  const { data: removida, error } = await service
    .from("whatsapp_connections")
    .update({ status: "removed" })
    .eq("id", id)
    .eq("workspace_id", perfil.workspace_id)
    .select("id")
    .maybeSingle()

  if (error) return { erro: "Não foi possível remover o número. Tente novamente." }

  // Número removido não deixa alerta aberto na central. Só o da própria empresa.
  if (removida) await resolverAlertasDoNumeroRemovido({ supabase: service, connectionId: removida.id })

  revalidatePath("/configuracoes/whatsapp")
  return {}
}

export async function reinscreverWebhookWhatsApp(): Promise<{ erro?: string }> {
  const ssrClient = await createSsrClient()
  const { data: { user } } = await ssrClient.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { data: perfil } = await ssrClient
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (perfil?.role !== "admin") return { erro: "Sem permissão" }

  // B19-03: `access_token` só é legível pela chave de serviço; o filtro de empresa fica.
  const { data: conexao } = await createServiceClient()
    .from("whatsapp_connections")
    .select("waba_id, access_token")
    .eq("workspace_id", perfil.workspace_id)
    .or("canal.eq.meta,canal.is.null")
    // B23-06: removida fica no banco, fora de uso
    .neq("status", "removed")
    .maybeSingle()

  if (!conexao) return { erro: "Nenhum número conectado" }

  const res = await fetch(
    `${GRAPH}/${conexao.waba_id}/subscribed_apps`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${conexao.access_token}` },
    }
  )

  if (!res.ok) {
    const err = await res.text()
    console.error("[whatsapp] erro ao reinscrever webhook:", err)
    return { erro: "Não foi possível corrigir o recebimento. Tente novamente." }
  }

  return {}
}

/**
 * B66-02: liga os eventos do Meta em um número da API Oficial. Só o Admin. O CRM pede
 * à Meta o conjunto de dados da conta do WhatsApp Business e guarda o id; sem a
 * permissão de eventos na conexão, a Meta recusa e nada muda.
 */
export async function ligarEventosDoMeta(id: string): Promise<{ erro?: string }> {
  const { user, perfil } = await sessaoAtual()
  if (!user || !perfil) return { erro: "Não autorizado" }
  if (perfil.role !== "admin") return { erro: "Sem permissão" }

  // B19-03: `access_token` só é legível pela chave de serviço; o filtro de empresa fica.
  const servico = createServiceClient()
  const { data: conexao } = await servico
    .from("whatsapp_connections")
    .select("id, waba_id, access_token")
    .eq("id", id)
    .eq("workspace_id", perfil.workspace_id)
    .or("canal.eq.meta,canal.is.null")
    .neq("status", "removed")
    .maybeSingle()
  if (!conexao?.waba_id || !conexao.access_token) return { erro: "Número não encontrado" }

  const pedido = await pedirConjuntoDeDados({ wabaId: conexao.waba_id, accessToken: conexao.access_token })
  if ("erro" in pedido) return { erro: pedido.erro }

  const { error } = await servico
    .from("whatsapp_connections")
    .update({ meta_dataset_id: pedido.datasetId })
    .eq("id", id)
    .eq("workspace_id", perfil.workspace_id)
  if (error) return { erro: "Não foi possível ligar os eventos do Meta. Tente novamente." }

  revalidatePath("/configuracoes/whatsapp")
  return {}
}

/** B66-02: desliga os eventos do Meta do número. Só o Admin. O conjunto de dados continua na Meta. */
export async function desligarEventosDoMeta(id: string): Promise<{ erro?: string }> {
  const { user, perfil } = await sessaoAtual()
  if (!user || !perfil) return { erro: "Não autorizado" }
  if (perfil.role !== "admin") return { erro: "Sem permissão" }

  const { error } = await createServiceClient()
    .from("whatsapp_connections")
    .update({ meta_dataset_id: null })
    .eq("id", id)
    .eq("workspace_id", perfil.workspace_id)
  if (error) return { erro: "Não foi possível desligar os eventos do Meta. Tente novamente." }

  revalidatePath("/configuracoes/whatsapp")
  return {}
}

export async function desconectarWhatsApp(
  id: string
): Promise<{ erro?: string }> {
  const ssrClient = await createSsrClient()
  const { data: { user } } = await ssrClient.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { data: perfil } = await ssrClient
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (perfil?.role !== "admin") return { erro: "Sem permissão" }
  if (await emUsoNoCelular(id, perfil.workspace_id)) return { erro: DESCONECTAR_SO_PELO_APLICATIVO }

  // B44-01: alterar conexão é só do servidor; o filtro da empresa fica.
  const { error } = await createServiceClient()
    .from("whatsapp_connections")
    .update({ status: "disconnected" })
    .eq("id", id)
    .eq("workspace_id", perfil.workspace_id)

  if (error) return { erro: "Não foi possível atualizar o número. Tente novamente." }

  revalidatePath("/configuracoes/whatsapp")
  return {}
}

export async function reconectarWhatsApp(
  id: string
): Promise<{ erro?: string }> {
  const ssrClient = await createSsrClient()
  const { data: { user } } = await ssrClient.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { data: perfil } = await ssrClient
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (perfil?.role !== "admin") return { erro: "Sem permissão" }
  if (await emUsoNoCelular(id, perfil.workspace_id)) return { erro: RECONECTAR_SO_PELA_META }

  // B44-01: alterar conexão é só do servidor; o filtro da empresa fica.
  const { error } = await createServiceClient()
    .from("whatsapp_connections")
    .update({ status: "connected" })
    .eq("id", id)
    .eq("workspace_id", perfil.workspace_id)

  if (error) return { erro: "Não foi possível atualizar o número. Tente novamente." }

  revalidatePath("/configuracoes/whatsapp")
  return {}
}

// ---------------------------------------------------------------------------
// Perfil comercial do número da Meta (foto, recado, descrição, endereço,
// e-mail, sites e categoria). O nome exibido não é editável pela API.
// ---------------------------------------------------------------------------

/** Admin da empresa + credenciais do número da Meta, lidas pela chave de serviço. */
async function credenciaisDoNumeroMeta(): Promise<
  { cred: Credenciais } | { erro: string }
> {
  const ssrClient = await createSsrClient()
  const { data: { user } } = await ssrClient.auth.getUser()
  if (!user) return { erro: "Não autorizado" }

  const { data: perfil } = await ssrClient
    .from("profiles")
    .select("role, workspace_id")
    .eq("id", user.id)
    .single()

  if (perfil?.role !== "admin") return { erro: "Sem permissão" }

  // B19-03: `access_token` só é legível pela chave de serviço; o filtro de empresa fica.
  const { data: conexao } = await createServiceClient()
    .from("whatsapp_connections")
    .select("phone_number_id, access_token")
    .eq("workspace_id", perfil.workspace_id)
    .or("canal.eq.meta,canal.is.null")
    // B23-06: removida fica no banco, fora de uso
    .neq("status", "removed")
    .maybeSingle()

  if (!conexao?.phone_number_id || !conexao.access_token) return { erro: "Nenhum número da API Oficial conectado" }
  return { cred: { phoneNumberId: conexao.phone_number_id, accessToken: conexao.access_token } }
}

export async function lerPerfilComercialMeta(): Promise<{ perfil: PerfilComercial } | { erro: string }> {
  const acesso = await credenciaisDoNumeroMeta()
  if ("erro" in acesso) return acesso
  const r = await lerPerfilComercial(acesso.cred)
  if ("erro" in r) {
    console.error("[whatsapp] erro ao ler perfil comercial:", r.erro)
    return { erro: "Não foi possível carregar o perfil. Tente novamente." }
  }
  return r
}

export async function salvarPerfilComercialMeta(
  entrada: EntradaPerfilComercial
): Promise<{ erro?: string }> {
  const acesso = await credenciaisDoNumeroMeta()
  if ("erro" in acesso) return acesso

  const dados = esquemaPerfilComercial.safeParse(entrada)
  if (!dados.success) return { erro: dados.error.issues[0]?.message ?? "Dados inválidos." }

  // O perfil atual decide o que vai no POST: campo vazio só quando havia valor.
  const atual = await lerPerfilComercial(acesso.cred)
  if ("erro" in atual) {
    console.error("[whatsapp] erro ao ler perfil comercial antes de salvar:", atual.erro)
    return { erro: "Não foi possível carregar o perfil. Tente novamente." }
  }

  const r = await salvarPerfilComercial(acesso.cred, atual.perfil, dados.data)
  if (r.erro) {
    console.error("[whatsapp] erro ao salvar perfil comercial:", r.erro)
    return { erro: "A Meta não aceitou as alterações. Confira os campos e tente novamente." }
  }
  revalidatePath("/configuracoes/whatsapp")
  return {}
}

/** Recebe a foto num FormData (campo `foto`) e a sobe para a Meta. */
export async function trocarFotoPerfilMeta(form: FormData): Promise<{ erro?: string }> {
  const acesso = await credenciaisDoNumeroMeta()
  if ("erro" in acesso) return acesso

  const foto = form.get("foto")
  if (!(foto instanceof File)) return { erro: "Escolha uma imagem." }
  if (!FOTO_PERFIL.formatos.includes(foto.type)) return { erro: "Use JPG ou PNG." }
  if (foto.size > FOTO_PERFIL.limiteBytes) return { erro: "A imagem passa de 4 MB." }

  const appId = process.env.NEXT_PUBLIC_META_APP_ID
  if (!appId) return { erro: "App da Meta não configurado." }

  const r = await trocarFotoDoPerfil(acesso.cred, appId, { bytes: await foto.arrayBuffer(), tipo: foto.type })
  if (r.erro) {
    console.error("[whatsapp] erro ao trocar foto do perfil:", r.erro)
    return { erro: "A Meta não aceitou a foto. Tente outra imagem." }
  }
  revalidatePath("/configuracoes/whatsapp")
  return {}
}
