# B65-02: Sino de notificações com lista

**Tipo:** Implementação
**Página:** Menu do CRM
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-notificacoes.md`

## Descrição

Criar o sino no alto do menu, com contador de novas, lista das 30 mais recentes, destaque de não lida, "Marcar todas como lidas" e chegada na hora. Cada pessoa só lê e só marca as próprias notificações. Esta issue cria o lugar onde as notificações ficam guardadas e a função de servidor que as outras issues usam para gravar uma notificação para uma lista de pessoas.

## Pronto quando

Uma notificação gravada para a pessoa aparece no sino na hora, com o contador; ela abre a lista, clica e vai para o item; outra pessoa não vê nem marca essa notificação.

## Depende de

Nenhuma.

## Critérios de aceite

- **CA-B65-11** (automática) — O sino aparece para todos os cargos. Dado um usuário logado, Admin, Gerente ou Atendente, quando ele abre qualquer tela do CRM, então o sino aparece no alto do menu.
- **CA-B65-12** (automática) — O sino mostra quantas notificações são novas. Dado um usuário com 2 notificações que chegaram depois da última vez que ele abriu o sino, quando ele abre qualquer tela, então aparece "2" no sino.
- **CA-B65-13** (automática) — Abrir o sino mostra a lista e zera o contador. Dado um usuário com "2" no sino, quando ele clica no sino, então a lista abre com as duas notificações em destaque no alto, e o número do sino some.
- **CA-B65-14** (automática) — Clicar na notificação leva ao item e tira o destaque. Dado a lista aberta com uma notificação de pedido novo em destaque, quando o usuário clica nela, então ele vai para o pedido, e ao abrir o sino de novo a linha está sem destaque.
- **CA-B65-15** (automática) — "Marcar todas como lidas" tira o destaque de todas. Dado a lista aberta com 3 notificações em destaque, quando o usuário clica em "Marcar todas como lidas", então nenhuma linha fica em destaque, e continua assim depois de recarregar.
- **CA-B65-16** (automática) — Sem notificação, a lista diz que está vazia. Dado um usuário que nunca recebeu notificação, quando ele abre o sino, então aparece "Nenhuma notificação por aqui.".
- **CA-B65-17** (automática) — A notificação chega na hora. Dado um usuário no Dashboard, com o sino sem número, quando nasce uma notificação para ele, então aparece "1" no sino sem recarregar a página.
- **CA-B65-18** (automática) — A lista mostra as 30 mais recentes. Dado um usuário com 35 notificações, quando ele abre o sino, então aparecem 30 linhas, da mais nova para a mais antiga.
- **CA-B65-19** (automática) — Ninguém lê a notificação de outra pessoa. Dado uma notificação gravada para a atendente Ana (confirmado antes que ela existe), quando o atendente Bruno, da mesma empresa, abre o sino, e um usuário de outra empresa abre o dele, então nenhum dos dois vê a notificação da Ana.
- **CA-B65-20** (automática) — Uma pessoa não marca como lida a notificação de outra. Dado uma notificação da Ana em destaque, quando o Bruno tenta marcá-la como lida, então a ação é recusada e a notificação continua em destaque para a Ana.
- **CA-B65-21** (manual) — O sino no celular e no computador. Dado o CRM aberto no computador e no celular, quando a Marcelle ou o Seteads olham o sino, o contador e a lista aberta, então aprovam o lugar e o desenho nos dois tamanhos.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-01 | No computador não existe barra de cima (saiu na B36-03), então o sino fica no alto do menu lateral, ao lado da logo. No celular, na barra de cima. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-02 | "Gerente recebe tudo" segue a tela de Permissões (B63): se o Admin limitou o que o Gerente ou o Atendente veem, a pessoa só é avisada e só conta o que ela pode ver. Ninguém recebe aviso de conversa que não consegue abrir. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-05 | O sino mostra as 30 notificações mais recentes, e as com mais de 30 dias são apagadas sozinhas. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-01 | Quem recebe o que no sino e no contador? | respondida | Seteads, 27/12/2026: vendedor recebe só o que é dele; Gerente e Admin recebem tudo. |
