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
