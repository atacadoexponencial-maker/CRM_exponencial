# B65-04: Notificação de número desconectado ou banido

**Tipo:** Implementação
**Página:** Sino de notificações
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-notificacoes.md`

## Descrição

Quando um número de WhatsApp da empresa é desconectado ou banido, gravar o aviso no sino dos Admins e dos Gerentes, uma vez por problema.

## Pronto quando

Um número que cai aparece no sino do Admin e do Gerente, com o telefone, e o clique abre a tela de WhatsApp das configurações.

## Depende de

B65-02 (o sino e a função que grava notificação).

## Critérios de aceite

- **CA-B65-27** (automática) — Número desconectado avisa Admin e Gerente. Dado uma empresa com um número conectado, quando o número é desconectado, então os Admins e os Gerentes recebem "Número desconectado" com o telefone, e os atendentes não recebem.
- **CA-B65-28** (automática) — Número banido avisa Admin e Gerente. Dado uma empresa com um número conectado, quando o número é banido, então os Admins e os Gerentes recebem "Número banido" com o telefone.
- **CA-B65-29** (automática) — O mesmo problema não avisa duas vezes. Dado um número já avisado como desconectado, ainda sem reconectar, quando o mesmo aviso de desconexão chega de novo, então nenhuma notificação nova é gravada.
- **CA-B65-30** (automática) — O aviso leva à tela do número. Dado uma notificação de número desconectado, quando o Admin clica nela, então abre a tela de WhatsApp das configurações.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-03 | Número desconectado ou banido avisa só Admin e Gerente. O atendente não recebe, porque não pode reconectar. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-01 | Quem recebe o que no sino e no contador? | respondida | Seteads, 27/12/2026: vendedor recebe só o que é dele; Gerente e Admin recebem tudo. |
| PER-B65-03 | O que entra no sino na primeira versão? | respondida | Seteads, 27/12/2026: pedido novo, número desconectado ou banido e lembrete da Agenda vencendo. Mensagem nova fica fora, só no contador do Chat. |
