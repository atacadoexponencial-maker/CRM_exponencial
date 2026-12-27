# B65-06: Som das notificações com liga e desliga no perfil

**Tipo:** Implementação
**Página:** Menu do CRM e Perfil
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-notificacoes.md`

## Descrição

Tocar um som curto quando chega mensagem de cliente ou notificação no sino para a pessoa, e pôr no Perfil a chave "Som das notificações", ligada por padrão e guardada na conta.

## Pronto quando

Com o som ligado, a pessoa ouve o toque quando chega mensagem ou notificação dela; desligando no Perfil, para de ouvir em qualquer aparelho.

## Depende de

B65-01 (chegada da mensagem em qualquer tela) e B65-02 (chegada da notificação no sino).

## Critérios de aceite

- **CA-B65-35** (automática) — Toca quando chega mensagem de cliente. Dado um atendente com o som ligado, no Dashboard, quando chega mensagem de cliente numa conversa dele, então o som toca uma vez.
- **CA-B65-36** (automática) — Toca quando chega notificação no sino. Dado um usuário com o som ligado, quando nasce uma notificação para ele, então o som toca uma vez.
- **CA-B65-37** (automática) — Não toca para a conversa que está aberta. Dado um atendente com uma conversa aberta no Chat, quando chega mensagem de cliente nessa conversa, então o som não toca.
- **CA-B65-38** (automática) — Não toca para mensagem enviada. Dado um atendente com o som ligado, quando uma mensagem é enviada pelo CRM ou pelo celular da empresa, então o som não toca.
- **CA-B65-39** (automática) — Não toca para o que não é da pessoa. Dado o atendente Bruno com o som ligado, quando chega mensagem numa conversa cuja responsável é a Ana, então o som não toca para o Bruno.
- **CA-B65-40** (automática) — Várias mensagens seguidas tocam uma vez só. Dado um atendente com o som ligado, quando chegam 5 mensagens em menos de 3 segundos, então o som toca uma vez.
- **CA-B65-41** (automática) — O perfil tem a chave do som, ligada por padrão. Dado um usuário que nunca mexeu nessa opção, quando ele abre o Perfil, então aparece "Som das notificações", ligada.
- **CA-B65-42** (automática) — Desligar o som vale em qualquer aparelho. Dado um usuário que desligou "Som das notificações", quando ele entra de novo, em outro navegador, e chega mensagem para ele, então a chave aparece desligada, o som não toca, e o contador do Chat sobe normalmente.
- **CA-B65-43** (manual) — O som toca de verdade no navegador. Dado o CRM aberto no Chrome do computador e no celular, com o som ligado, quando chega uma mensagem de cliente e depois um pedido novo, então a Marcelle ou o Seteads ouvem o som nas duas vezes e aprovam o toque.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-04 | O som é o mesmo para mensagem e para notificação do sino, e vem ligado por padrão. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-06 | O navegador só deixa tocar som depois que a pessoa clicou em algo na página. Até esse primeiro clique o som não toca, e os contadores funcionam normalmente. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-01 | Quem recebe o que no sino e no contador? | respondida | Seteads, 27/12/2026: vendedor recebe só o que é dele; Gerente e Admin recebem tudo. |

## Cenários

### Happy Path
1. A Ana está no Dashboard, com o som ligado (o padrão).
2. Chega mensagem de cliente numa conversa dela: o menu recebe o aviso, o contador do
   Chat sobe e o som curto toca uma vez.
3. Chega um pedido novo: a notificação entra no sino e o mesmo som toca.
4. No Perfil, em "Notificações", ela desliga "Som das notificações". A escolha fica
   gravada na conta e o menu para de tocar na hora, sem recarregar a página.

### Edge Cases
- Mensagem na conversa que está aberta no Chat não toca.
- Mensagem enviada (pelo CRM ou pelo celular da empresa) não toca.
- Mensagem da conversa de outra pessoa nem chega ao navegador do atendente: o servidor
  só transmite para a gestão e para o responsável.
- Várias chegadas em menos de 3 segundos (mensagens, notificações ou as duas) tocam uma
  vez só.
- Antes do primeiro clique na página o navegador segura o som; nada fica na fila para
  tocar atrasado.
- Com o som desligado, contador e sino funcionam normalmente.

### Cenário de Erro
- Se a escolha não puder ser gravada, a chave volta para onde estava e a tela avisa
  "Não foi possível salvar. Tente novamente.".
- Se o navegador não tiver como tocar, nada quebra: só não sai som.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B65-35 | automática | `src/test/b65-06-som.test.tsx` | no Dashboard, chega mensagem de cliente e o som toca uma vez |
| CA-B65-36 | automática | `src/test/b65-06-som.test.tsx` | chega notificação no sino e o som toca uma vez |
| CA-B65-37 | automática | `src/test/b65-06-som.test.tsx` | mensagem na conversa aberta não toca; em outra conversa, toca |
| CA-B65-38 | automática | `src/test/b65-06-som.test.tsx` | mensagem enviada não toca |
| CA-B65-39 | automática | `src/test/b65-06-som.integration.test.ts` | a mensagem da conversa da Ana não é transmitida para nenhum tópico que o Bruno ouve; a da conversa sem dono é |
| CA-B65-40 | automática | `src/test/b65-06-som.test.tsx` | cinco mensagens em menos de 3 segundos tocam uma vez; depois do intervalo, toca de novo |
| CA-B65-41 | automática | `src/test/b65-06-som.test.tsx` e `src/test/b65-06-som.integration.test.ts` | a chave "Som das notificações" aparece ligada; no banco, quem nunca mexeu tem o som ligado |
| CA-B65-42 | automática | `src/test/b65-06-som.integration.test.ts` e `src/test/b65-06-som.test.tsx` | desligar grava na conta e outro login lê desligado; com o som desligado não toca e o contador do Chat sobe |
| CA-B65-43 | manual | Chrome do computador e do celular, na prévia ou na produção | a Marcelle ou o Seteads ouvem o som com mensagem de cliente e com pedido novo, e aprovam o toque |

## Banco de Dados

Na migration da série (`supabase/migrations/20261227000001_notificacoes.sql`, já no branch):

- Tabela: `profiles`
  - `som_notificacoes` (boolean, padrão `true`) — a escolha do som; cada pessoa só grava a própria

## Arquivos

- **Criar:** `src/lib/avisos/som.ts` — o toque (gerado no navegador, sem arquivo de áudio) e o intervalo entre toques
- **Criar:** `src/app/(auth)/perfil/chave-do-som.tsx` — a chave "Som das notificações"
- **Criar:** `src/test/b65-06-som.test.tsx` — quando toca, quando não toca e a chave do Perfil
- **Criar:** `src/test/b65-06-som.integration.test.ts` — a escolha na conta e quem recebe a mensagem, no banco de teste
- **Modificar:** `src/components/shared/avisos-em-tempo-real.tsx` — toca ao chegar mensagem de cliente ou notificação; sabe qual conversa está aberta
- **Modificar:** `src/app/(auth)/chat/components/chat-layout.tsx` — diz ao menu qual conversa está aberta
- **Modificar:** `src/app/(auth)/layout.tsx` — lê a escolha do som e passa ao menu
- **Modificar:** `src/lib/notificacoes/index.ts` — lê e grava a escolha do som
- **Modificar:** `src/app/(auth)/perfil/actions.ts` — ação que liga e desliga o som
- **Modificar:** `src/app/(auth)/perfil/page.tsx` — seção "Notificações" com a chave

Reuso: os avisos em tempo real da B65-01 e da B65-02, o desenho da chave liga e desliga
da lista de automações e o padrão da ação `trocarTema`.

## Checklist

- [x] Toque gerado no navegador, com intervalo de 3 segundos
- [x] Toca para mensagem de cliente e para notificação; não toca para a conversa aberta nem para mensagem enviada
- [x] Chave "Som das notificações" no Perfil, gravada na conta
- [x] Testes da tabela Prova escritos e passando
- [x] `npx tsc --noEmit` e lint limpos

## Testes manuais

| Critério | Conferido por | Dia |
|---|---|---|
| CA-B65-43 | Seteads | 27/12/2026 |
