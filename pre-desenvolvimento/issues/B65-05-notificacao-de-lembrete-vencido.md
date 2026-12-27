# B65-05: Notificação de lembrete vencido

**Tipo:** Implementação
**Página:** Sino de notificações
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-notificacoes.md`

## Descrição

Quando chega a hora de um lembrete pendente da Agenda, gravar "Lembrete para agora" no sino do dono do lembrete, uma vez só, em até 5 minutos.

## Pronto quando

Um lembrete marcado para agora aparece no sino do dono dele em até 5 minutos, e o clique abre a Agenda.

## Depende de

B65-02 (o sino e a função que grava notificação).

## Critérios de aceite

- **CA-B65-31** (automática) — O dono recebe o aviso quando chega a hora. Dado um lembrete pendente da Ana, marcado para as 15h, quando passam das 15h, então a Ana recebe "Lembrete para agora" com o texto do lembrete e o nome do contato, em até 5 minutos.
- **CA-B65-32** (automática) — Cada lembrete avisa uma vez só. Dado um lembrete que já gerou notificação, quando o tempo continua passando e ele segue pendente, então nenhuma notificação nova é gravada para ele.
- **CA-B65-33** (automática) — Lembrete resolvido antes da hora não avisa. Dado um lembrete concluído ou apagado às 14h, marcado para as 15h, quando passam das 15h, então nenhuma notificação é gravada.
- **CA-B65-34** (automática) — O aviso leva à Agenda. Dado uma notificação de lembrete, quando a pessoa clica nela, então abre a Agenda.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-09 | O aviso do lembrete pode chegar com até 5 minutos de atraso em relação à hora marcada. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-03 | O que entra no sino na primeira versão? | respondida | Seteads, 27/12/2026: pedido novo, número desconectado ou banido e lembrete da Agenda vencendo. Mensagem nova fica fora, só no contador do Chat. |
| PER-B65-04 | Lembrete vencido avisa só o dono do lembrete, ou também o Gerente e o Admin? A spec está escrita com "só o dono", para o sino da gestão não encher com os lembretes de todos os vendedores. | respondida | Só o dono. O Seteads viu a pergunta em 27/12/2026, não escolheu e mandou implementar; vale o que a spec já dizia, e ele pode mudar depois. |
