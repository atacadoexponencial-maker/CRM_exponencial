"use server"

import { createServiceClient } from "@/integrations/supabase/service"
import { createClient as createSsrClient } from "@/integrations/supabase/server"
import { schema } from "./schema"
import { chaveDoIp, ipDaRequisicao, limparTentativasAntigas, reservarTentativa } from "@/lib/limite-de-tentativas"
import { passouNaConferenciaHumana } from "@/lib/conferencia-humana"
import { conviteParaCadastro, hashDoCodigo } from "@/lib/convites"
import { marcarBoasVindas } from "@/lib/boas-vindas"

// B20-05: até 5 cadastros por hora por endereço de internet.
const LIMITE_CADASTROS_POR_HORA = 5

export type ResultadoCadastro =
  | { ok: true }
  | { erro: "email_em_uso" | "dados_invalidos" | "falha" | "falha_login" | "limite" | "conferencia" | "convite_invalido" }

// B19-01: o cadastro é uma operação só. Esta é a única action pública da tela — não
// recebe código de empresa de fora: a empresa nasce aqui, junto com o Admin dela.
export async function cadastrarEmpresa(dados: unknown): Promise<ResultadoCadastro> {
  const validacao = schema.safeParse(dados)
  if (!validacao.success) return { erro: "dados_invalidos" }

  const nomeEmpresa = validacao.data.nomeEmpresa.trim()
  const nomeResponsavel = validacao.data.nomeResponsavel.trim()
  const email = validacao.data.email.trim()
  const { senha } = validacao.data
  if (!nomeEmpresa || !nomeResponsavel) return { erro: "dados_invalidos" }

  // B50-02: só pessoa cadastra empresa (Cloudflare Turnstile)
  const ip = await ipDaRequisicao()
  const conferencia = (dados as { conferencia?: unknown }).conferencia
  if (!(await passouNaConferenciaHumana(conferencia, ip))) return { erro: "conferencia" }

  // Limite no cadastro (10/11/2026): a vaga é reservada numa operação só no banco, como no
  // login. Antes, o limite era lido e a tentativa gravada depois: cadastros disparados juntos
  // liam a mesma contagem e passavam todos. A vaga fica: toda tentativa conta, como antes.
  const vaga = await reservarTentativa("cadastro", chaveDoIp(ip), LIMITE_CADASTROS_POR_HORA, 60)
  if (!vaga.reservada) return { erro: "limite" }
  await limparTentativasAntigas()

  // B51-02: só com convite que ainda vale, e no e-mail dele quando ele tem um.
  // A função do banco confere de novo e gasta o convite junto com a empresa.
  const codigo = (dados as { convite?: unknown }).convite
  const convite = await conviteParaCadastro(codigo)
  if (!convite || (convite.email && convite.email !== email.toLowerCase())) return { erro: "convite_invalido" }

  const adminClient = createServiceClient()

  const { data: userData, error: userError } = await adminClient.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
  })
  if (userError) {
    if (userError.code === "email_exists") return { erro: "email_em_uso" }
    return { erro: "falha" }
  }

  const userId = userData.user.id

  const { data: workspaceId, error: cadastroError } = await adminClient.rpc("cadastrar_empresa_com_convite", {
    p_user_id: userId,
    p_nome_empresa: nomeEmpresa,
    p_nome_responsavel: nomeResponsavel,
    p_convite_hash: hashDoCodigo(codigo as string),
    p_email: email,
  })
  if (cadastroError || !workspaceId) {
    // A transação do banco já desfez empresa, perfil, times e o uso do convite; falta o
    // usuário do Auth. Convite gasto por outro cadastro no meio do caminho: convite_invalido.
    await adminClient.auth.admin.deleteUser(userId)
    return { erro: cadastroError?.message === "convite_invalido" ? "convite_invalido" : "falha" }
  }

  // Boas-vindas: quem cria a empresa pelo convite vê a tela de apresentação na primeira
  // entrada. Se a marcação falhar, a conta vale do mesmo jeito; só não vê a tela.
  await marcarBoasVindas(userId, true)

  // B28-06: a empresa nova não ganha mais as quatro sequências prontas (B10-08):
  // as sequências saíram, e a automação faz o que elas faziam.

  const ssrClient = await createSsrClient()
  const { error: signInError } = await ssrClient.auth.signInWithPassword({ email, password: senha })
  if (signInError) return { erro: "falha_login" }

  return { ok: true }
}
