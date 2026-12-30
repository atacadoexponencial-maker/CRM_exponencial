# B66-02: Ligar os eventos do Meta no número da API Oficial

**Tipo:** Implementação
**Página:** Configurações > WhatsApp
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-conversao-ao-meta.md`

## Descrição

O Admin liga e desliga os eventos do Meta no cartão de cada número da API Oficial; o CRM passa a ter o conjunto de dados daquele número para enviar conversões.

## Depende de

—

## Pronto quando

O cartão do número mostra "Eventos do Meta: ligados/desligados", com o botão para o Admin e a frase explicativa no número do QR Code.

## Critérios de aceite

- **CA-B66-17** (automática) — Admin liga os eventos do Meta. Dado um Admin e um número da API Oficial conectado, quando ele clica em "Ligar eventos do Meta", então o cartão passa a mostrar "Eventos do Meta: ligados" e o bloco deixa de mostrar o aviso.
- **CA-B66-18** (automática) — Falha ao ligar é explicada. Dado um número cuja conexão não tem a permissão de eventos, quando o Admin tenta ligar, então vê a mensagem "A conexão deste número não tem permissão para eventos. Reconecte o número" e o estado continua desligado.
- **CA-B66-19** (automática) — Só Admin liga e desliga. Dado um Gerente ou Atendente, quando tenta ligar ou desligar os eventos do Meta (pela tela ou direto no servidor), então o servidor recusa e o estado não muda.
- **CA-B66-20** (automática) — Número do QR Code não oferece a opção. Dado um número conectado por QR Code, quando a pessoa olha o cartão dele, então não há botão de eventos do Meta, e sim a frase "Conversões ao Meta funcionam só em número da API Oficial".

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B66-02 | Só número da API Oficial envia conversão. A API de conversões do Meta para WhatsApp exige a conta comercial do WhatsApp (WABA), que o número do QR Code não tem. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B66-01 | Como a empresa liga o CRM ao Meta? (a) Pelo próprio número da API Oficial, um clique, sem colar nada; exige pedir ao Meta a permissão de eventos (`whatsapp_business_manage_events`, com análise do app) e reconectar os números. (b) A empresa cola o código do conjunto de dados e um token gerados por ela no Gerenciador de Eventos; não depende de análise, mas é mais difícil para o cliente. A spec foi escrita com a (a). | respondida | (a): sem código e sem token, "para ele não é fácil isso". Seteads, 30/12/2026. |

## Cenários

### Happy Path
1. O Admin abre Configurações > WhatsApp. Na parte "API Oficial da Meta" vê
   "Eventos do Meta: desligados" e o botão "Ligar eventos do Meta".
2. Ele clica. O servidor confere que é Admin, pede à Meta o conjunto de dados da conta
   do WhatsApp Business daquele número e guarda o id na conexão.
3. A tela recarrega com "Eventos do Meta: ligados" e o botão "Desligar eventos do Meta".

### Edge Cases
- Desligar: o id sai da conexão; o conjunto de dados continua existindo na Meta, e
  ligar de novo devolve o mesmo.
- Número do QR Code: o cartão mostra "Conversões ao Meta funcionam só em número da API
  Oficial", sem botão.
- A tela de WhatsApp já é só do Admin (os outros papéis são redirecionados); o servidor
  recusa Gerente e Atendente de qualquer forma.
- Número removido: não liga.
- Número reconectado pela janela da Meta (conta e token novos): os eventos voltam
  desligados, e o Admin liga de novo.
- A spec fala em "ver o estado atual (Admin e Gerente)", mas a tela de WhatsApp é só do
  Admin desde antes desta série e continua assim: o Gerente não vê o estado.
- Pendência conhecida, fora desta issue: "Reconecte o número" só renova a permissão
  pela janela da Meta. Hoje ela só abre para número novo, removido ou em uso no celular
  desconectado; o botão "Reconectar" não renova o token. Fica para quando o Meta aprovar
  a permissão de eventos e os números precisarem ser reconectados.

### Cenário de Erro
- A conexão não tem a permissão de eventos (ou o token venceu): "A conexão deste número
  não tem permissão para eventos. Reconecte o número". O estado continua desligado.
- Meta fora do ar ou outro erro: "Não foi possível ligar os eventos do Meta. Tente
  novamente."

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B66-17 | automática | `src/test/b66-02-eventos-do-meta.integration.test.ts` e `src/test/b66-02-eventos-do-meta-tela.test.tsx` | o Admin liga: o pedido vai para a conta daquele número, o número passa a "ligados" e a empresa passa a ter eventos (o que o bloco consulta); a tela troca o texto e o botão |
| CA-B66-18 | automática | `src/test/b66-02-eventos-do-meta.integration.test.ts` e `src/test/b66-02-eventos-do-meta-tela.test.tsx` | com a recusa da Meta, a mensagem é a do critério e o estado continua desligado, no banco e na tela |
| CA-B66-19 | automática | `src/test/b66-02-eventos-do-meta.integration.test.ts` | Gerente e Atendente são recusados ao ligar e ao desligar, a Meta não é chamada, o estado não muda, nem direto no banco |
| CA-B66-20 | automática | `src/test/b66-02-eventos-do-meta-tela.test.tsx` | o cartão do número do QR Code mostra a frase e não tem botão; o da API Oficial não mostra a frase |

## Banco de Dados

- Tabela: `whatsapp_connections`
  - `meta_dataset_id` (text) — conjunto de dados do Meta para onde vão as conversões do número; nulo é desligado. Com grant de leitura (a tabela tem leitura por coluna).

## Arquivos

- **Criar:** `supabase/migrations/20261230000002_eventos_do_meta.sql` — a coluna e o grant de leitura
- **Criar:** `src/lib/whatsapp/eventos-do-meta.ts` — pede o conjunto de dados à Meta e diz se a empresa tem eventos ligados
- **Criar:** `src/app/(auth)/configuracoes/whatsapp/eventos-do-meta.tsx` — o estado e o botão de ligar e desligar
- **Criar:** `src/test/b66-02-eventos-do-meta.integration.test.ts` — actions no banco de teste, com a Meta espiada
- **Criar:** `src/test/b66-02-eventos-do-meta-tela.test.tsx` — a tela e o cartão do número
- **Modificar:** `src/app/(auth)/configuracoes/whatsapp/actions.ts` — `ligarEventosDoMeta`, `desligarEventosDoMeta` e o estado em `listarConexaoWhatsApp`
- **Modificar:** `src/test/desconexao-do-celular.integration.test.ts` — a reconexão pela janela da Meta desliga os eventos
- **Modificar:** `src/app/(auth)/configuracoes/whatsapp/page.tsx` — mostra os eventos do Meta na parte da API Oficial
- **Modificar:** `src/app/(auth)/configuracoes/whatsapp/canal-direto/cartao-numero.tsx` — a frase no número do QR Code

Reuso: `GRAPH` (versão num lugar só, B57), `sessaoAtual`, `createServiceClient` com filtro de
empresa (B19-03: o token só é lido pelo servidor), `Ajuda`.

## Checklist

- [x] Migration criada e aplicada no banco de teste, com o grant da coluna
- [x] Pedido do conjunto de dados à Meta e actions de ligar e desligar, só Admin
- [x] Estado e botão na tela de WhatsApp; frase no cartão do QR Code
- [x] Testes da tabela Prova escritos e passando
- [x] Testes que renderizam o cartão do número e os que mockam as actions de WhatsApp rodados
- [x] `npx tsc --noEmit` e lint limpos
