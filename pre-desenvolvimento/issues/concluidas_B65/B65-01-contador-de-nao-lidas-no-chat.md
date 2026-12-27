# B65-01: Contador de conversas não lidas na frente de "Chat"

**Tipo:** Implementação
**Página:** Menu do CRM
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-notificacoes.md`

## Descrição

Mostrar, na frente de "Chat" no menu, quantas conversas a pessoa tem com mensagem de cliente não lida, e manter esse número certo na hora em qualquer tela do CRM, não só na tela do Chat.

## Pronto quando

Com o CRM aberto no Dashboard, chega mensagem de cliente numa conversa da pessoa e o número na frente de "Chat" sobe sem recarregar; ao abrir a conversa, desce.

## Depende de

Nenhuma.

## Critérios de aceite

- **CA-B65-01** (automática) — O menu mostra quantas conversas estão não lidas. Dado um atendente com 3 conversas dele com mensagem de cliente não lida, quando ele abre qualquer tela do CRM, então aparece "3" na frente de "Chat" no menu.
- **CA-B65-02** (automática) — O contador não aparece quando está tudo lido. Dado um usuário sem nenhuma conversa não lida, quando ele abre qualquer tela do CRM, então não aparece número nem ponto na frente de "Chat".
- **CA-B65-03** (automática) — Acima de nove, o contador mostra "9+". Dado um usuário com 12 conversas não lidas, quando ele olha o menu, então aparece "9+" na frente de "Chat".
- **CA-B65-04** (automática) — O contador sobe na hora, fora da tela do Chat. Dado um atendente no Dashboard, com 1 conversa não lida, quando chega mensagem de cliente em outra conversa dele, que estava lida, então o contador passa de "1" para "2" sem recarregar a página.
- **CA-B65-05** (automática) — Mensagem na mesma conversa não soma de novo. Dado um atendente com 1 conversa não lida, quando chega mais uma mensagem nessa mesma conversa, então o contador continua em "1".
- **CA-B65-06** (automática) — O contador desce quando a conversa é aberta. Dado um atendente com 2 conversas não lidas, quando ele abre uma delas no Chat, então o contador passa para "1".
- **CA-B65-07** (automática) — O atendente só conta o que é dele. Dado uma conversa não lida cujo responsável é outro atendente (confirmado antes que ela existe e está não lida), quando chega mensagem nessa conversa, então o contador do primeiro atendente não muda.
- **CA-B65-08** (automática) — Conversa sem responsável conta para todos. Dado uma conversa sem responsável, numa empresa com a fila aberta, quando chega mensagem de cliente nela, então o contador sobe para o atendente, para o Gerente e para o Admin.
- **CA-B65-09** (automática) — Gerente e Admin contam as conversas da empresa toda. Dado um Gerente que vê tudo e 4 conversas não lidas, de atendentes diferentes, quando ele abre qualquer tela, então aparece "4" na frente de "Chat".
- **CA-B65-10** (automática) — Com o menu recolhido, aparece o ponto. Dado um usuário com o menu recolhido e 2 conversas não lidas, quando ele olha o ícone do Chat, então aparece um ponto sobre o ícone.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-02 | "Gerente recebe tudo" segue a tela de Permissões (B63): se o Admin limitou o que o Gerente ou o Atendente veem, a pessoa só é avisada e só conta o que ela pode ver. Ninguém recebe aviso de conversa que não consegue abrir. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-07 | O contador do Chat conta conversas com mensagem não lida, e não o total de mensagens. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-01 | Quem recebe o que no sino e no contador? | respondida | Seteads, 27/12/2026: vendedor recebe só o que é dele; Gerente e Admin recebem tudo. |

## Cenários

### Happy Path
1. A pessoa abre qualquer tela. O servidor conta as conversas que ela vê e que têm
   mensagem não lida, e o menu mostra o número na frente de "Chat".
2. Chega mensagem de cliente numa conversa dela. O menu ouve a chegada, pergunta a conta
   de novo ao servidor e mostra o número novo, sem recarregar.
3. Ela abre a conversa no Chat. A conversa é marcada como lida, o menu ouve a mudança,
   pergunta de novo e o número desce.

### Edge Cases
- Várias mudanças em menos de 300 ms viram uma pergunta só ao servidor.
- Mais mensagens na mesma conversa não mudam a conta: ela é de conversas.
- A conexão caiu e voltou, ou a aba ficou em segundo plano: ao voltar, o menu pergunta
  a conta de novo, porque o que chegou no meio não é reenviado.
- A tela do Chat abre e fecha os próprios canais. O menu usa uma conexão separada, para
  sair do Chat não derrubar a escuta dele.
- Com o menu recolhido, aparece só o ponto sobre o ícone.

### Cenário de Erro
- Se a pergunta ao servidor falhar, o menu mantém o último número. Sem sessão, a conta
  é zero.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B65-01 | automática | `src/test/b65-01-contador-do-chat.test.tsx` | com 3 conversas não lidas, aparece "3" na frente de "Chat" |
| CA-B65-02 | automática | `src/test/b65-01-contador-do-chat.test.tsx` | sem não lidas, não há número nem ponto |
| CA-B65-03 | automática | `src/test/b65-01-contador-do-chat.test.tsx` | com 12, aparece "9+" |
| CA-B65-04 | automática | `src/test/b65-01-contador-do-chat.test.tsx` | chega mensagem fora do Chat e o número passa de "1" para "2" sem recarregar |
| CA-B65-05 | automática | `src/test/b65-01-contador-do-chat.test.tsx` e `src/test/b65-01-contador-do-chat.integration.test.ts` | mais mensagens na mesma conversa não mudam a conta do servidor, e o menu continua em "1" |
| CA-B65-06 | automática | `src/test/b65-01-contador-do-chat.test.tsx` e `src/test/b65-01-contador-do-chat.integration.test.ts` | a conversa lida sai da conta do servidor, e o menu desce para "1" |
| CA-B65-07 | automática | `src/test/b65-01-contador-do-chat.integration.test.ts` e `src/test/b65-01-canais-de-avisos.test.ts` | a conversa do Bruno existe e está não lida, e a conta da Ana não muda; o atendente não ouve tópico de outro |
| CA-B65-08 | automática | `src/test/b65-01-contador-do-chat.integration.test.ts` e `src/test/b65-01-canais-de-avisos.test.ts` | a conversa sem responsável soma para o atendente, o Gerente e o Admin; quem vê a fila aberta ouve o tópico dela |
| CA-B65-09 | automática | `src/test/b65-01-contador-do-chat.integration.test.ts` e `src/test/b65-01-canais-de-avisos.test.ts` | o Gerente e o Admin contam 4, de donos diferentes; quem vê tudo ouve o tópico da gestão |
| CA-B65-10 | automática | `src/test/b65-01-contador-do-chat.test.tsx` | com o menu recolhido, aparece o ponto sobre o ícone |

## Arquivos

- **Criar:** `src/lib/avisos/nao-lidas.ts` — conta as conversas não lidas que a pessoa vê
- **Criar:** `src/lib/avisos/canais.ts` — escuta do tempo real para o menu, numa conexão própria
- **Criar:** `src/app/(auth)/actions.ts` — ação `contarNaoLidasDoChat`
- **Criar:** `src/components/shared/avisos-em-tempo-real.tsx` — provedor que guarda o número e pergunta de novo quando algo muda
- **Criar:** `src/test/b65-01-contador-do-chat.test.tsx` — testes do menu
- **Criar:** `src/test/b65-01-canais-de-avisos.test.ts` — testes dos tópicos de cada alcance
- **Criar:** `src/test/b65-01-contador-do-chat.integration.test.ts` — a conta no banco de teste
- **Modificar:** `src/app/(auth)/layout.tsx` — lê o alcance e a conta inicial e envolve as telas no provedor
- **Modificar:** `src/components/shared/sidebar-nav.tsx` — o item "Chat" ganha o contador

Reuso: o desenho do contador de "Pedidos" (`ItemLink`), `alcanceDaSessao` (`src/lib/alcance.ts`),
a regra de filtro de `listarConversas` e os tópicos que `transmitirMensagem` já usa.

## Checklist

- [x] Conta das conversas não lidas no servidor, pelo alcance da pessoa
- [x] Escuta do tempo real em conexão própria, com os tópicos de cada alcance
- [x] Provedor no layout e contador no item "Chat"
- [x] Testes da tabela Prova escritos e passando
- [x] Testes que renderizam o menu e o layout rodados
- [x] `npx tsc --noEmit` e lint limpos
