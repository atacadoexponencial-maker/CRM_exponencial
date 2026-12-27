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
