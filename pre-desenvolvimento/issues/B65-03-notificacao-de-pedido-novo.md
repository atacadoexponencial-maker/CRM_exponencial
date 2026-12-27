# B65-03: Notificação de pedido novo

**Tipo:** Implementação
**Página:** Sino de notificações
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-notificacoes.md`

## Descrição

Quando um cliente fecha um pedido na loja, gravar "Novo pedido" no sino de quem deve saber: o vendedor do contato, os Gerentes e os Admins; se o contato não tem vendedor, todos os usuários ativos da empresa.

## Pronto quando

Um pedido feito na loja aparece no sino das pessoas certas, com número, cliente e total, e o clique abre o pedido.

## Depende de

B65-02 (o sino e a função que grava notificação).

## Critérios de aceite

- **CA-B65-22** (automática) — Pedido de contato com vendedor avisa o vendedor e a gestão. Dado um contato cuja vendedora é a Ana, e a empresa com um Gerente, um Admin e o atendente Bruno, quando esse contato fecha um pedido na loja, então a Ana, o Gerente e o Admin recebem "Novo pedido" no sino, e o Bruno não recebe.
- **CA-B65-23** (automática) — Pedido de contato sem vendedor avisa todos. Dado um contato sem vendedor, quando ele fecha um pedido na loja, então todos os usuários ativos da empresa recebem "Novo pedido" no sino.
- **CA-B65-24** (automática) — O aviso mostra o pedido e leva até ele. Dado o pedido nº 42, da cliente Maria, de R$ 350,00, quando o usuário abre o sino e clica na linha, então a linha mostra o número, o nome e o total, e o clique abre o pedido 42.
- **CA-B65-25** (automática) — Usuário desativado não recebe. Dado uma empresa com um atendente desativado, quando chega um pedido de contato sem vendedor, então nenhuma notificação é gravada para o desativado.
- **CA-B65-26** (automática) — A tela de Pedidos continua igual. Dado o pedido de um contato cuja vendedora é a Ana, quando o Bruno abre a tela de Pedidos, então ele vê o pedido na lista e o contador de "Pedidos" no menu, como antes.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-02 | "Gerente recebe tudo" segue a tela de Permissões (B63): se o Admin limitou o que o Gerente ou o Atendente veem, a pessoa só é avisada e só conta o que ela pode ver. Ninguém recebe aviso de conversa que não consegue abrir. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-08 | O contador de "Pedidos" no menu continua como é hoje (igual para todos, muda ao recarregar). | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-01 | Quem recebe o que no sino e no contador? | respondida | Seteads, 27/12/2026: vendedor recebe só o que é dele; Gerente e Admin recebem tudo. |
| PER-B65-02 | Pedido não tem vendedor. Quem recebe o aviso de pedido novo? | respondida | Seteads, 27/12/2026: o vendedor do contato, mais Gerente e Admin; se o contato não tem vendedor, todos. |
| PER-B65-03 | O que entra no sino na primeira versão? | respondida | Seteads, 27/12/2026: pedido novo, número desconectado ou banido e lembrete da Agenda vencendo. Mensagem nova fica fora, só no contador do Chat. |
