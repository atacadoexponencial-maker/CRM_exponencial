# Spec: Notificações na hora (sino, contador do Chat e som)

> série: B65
> estado: aprovada em 27/12/2026

## Visão Geral

Pedido do Seteads em 27/12/2026. Hoje o CRM não avisa ninguém na hora. Existem a
página de Alertas (que a pessoa precisa abrir), os contadores de Agenda e de Pedidos
no menu (que só mudam quando a página recarrega) e a mensagem nova aparecendo na
hora, mas só com a tela do Chat aberta. Não existe som nenhum.

A mudança cria três coisas, para Admin, Gerente e Atendente:

1. **Contador na frente de "Chat" no menu**, com o número de conversas não lidas,
   que muda na hora em qualquer tela do CRM. Mensagem nova **não** entra no sino,
   para não lotar a lista.
2. **Sino** com as notificações mais importantes. Na primeira versão: pedido novo
   da loja, número de WhatsApp desconectado ou banido e lembrete da Agenda vencido.
3. **Som curto** quando chega mensagem nova ou notificação no sino, com liga e
   desliga no perfil de cada pessoa.

**Quem recebe (decisão do Seteads, 27/12/2026).** Cada vendedor recebe só o que é
dele. Gerente e Admin recebem tudo. No pedido novo, que não tem vendedor, vale a
lógica da fila aberta: se o contato do pedido tem vendedor, recebem esse vendedor, o
Gerente e o Admin; se não tem, recebem todos.

### Alternativas consideradas

| Alternativa | O que é | Por que não foi a escolhida |
|---|---|---|
| A. Só o som, sem sino | Tocar um som quando chega mensagem, sem lista nem histórico. | Resolve a mensagem, mas pedido novo e número desconectado continuariam sem aviso e sem lugar para rever o que chegou. |
| B. Tudo no sino, inclusive mensagem | Cada mensagem nova vira uma linha no sino. | O sino lotaria de mensagens e o que é importante sumiria. O Seteads pediu para separar. |
| **C. Contador no Chat para mensagem e sino para o resto** (escolhida) | Mensagem conta na frente de "Chat"; o sino guarda só os avisos importantes. | Cada aviso aparece onde a pessoa vai agir, e o sino fica curto. |

## Páginas / Módulos

### Contador de não lidas na frente de "Chat" (menu do CRM)

**Descrição:** mostra, em qualquer tela, quantas conversas a pessoa tem com
mensagem de cliente ainda não lida.

**Componentes:**
- Contador ao lado de "Chat": número de conversas não lidas, com o mesmo desenho do
  contador de "Pedidos". Acima de 9 mostra "9+". Com o menu recolhido, vira um ponto
  sobre o ícone, como já acontece em "Pedidos".

**Comportamentos:**
- Ver quantas conversas estão não lidas: o contador mostra o total das conversas
  que a pessoa pode ver e que têm mensagem não lida.
- Ver o contador subir na hora: chega mensagem de cliente numa conversa que estava
  lida e o contador sobe, sem recarregar a página, em qualquer tela.
- Ver o contador descer: a pessoa abre a conversa e o contador desce.
- Ver o contador sumir: sem conversa não lida, não aparece número nem ponto.
- Ir para o Chat: clicar em "Chat" continua levando à caixa de entrada.

**Critérios de aceite:**

#### CA-B65-01 — O menu mostra quantas conversas estão não lidas · prova: automática

- **Dado** um atendente com 3 conversas dele com mensagem de cliente não lida
- **Quando** ele abre qualquer tela do CRM
- **Então** aparece "3" na frente de "Chat" no menu

#### CA-B65-02 — O contador não aparece quando está tudo lido · prova: automática

- **Dado** um usuário sem nenhuma conversa não lida
- **Quando** ele abre qualquer tela do CRM
- **Então** não aparece número nem ponto na frente de "Chat"

#### CA-B65-03 — Acima de nove, o contador mostra "9+" · prova: automática

- **Dado** um usuário com 12 conversas não lidas
- **Quando** ele olha o menu
- **Então** aparece "9+" na frente de "Chat"

#### CA-B65-04 — O contador sobe na hora, fora da tela do Chat · prova: automática

- **Dado** um atendente no Dashboard, com 1 conversa não lida
- **Quando** chega mensagem de cliente em outra conversa dele, que estava lida
- **Então** o contador passa de "1" para "2" sem recarregar a página

#### CA-B65-05 — Mensagem na mesma conversa não soma de novo · prova: automática

- **Dado** um atendente com 1 conversa não lida
- **Quando** chega mais uma mensagem nessa mesma conversa
- **Então** o contador continua em "1"

#### CA-B65-06 — O contador desce quando a conversa é aberta · prova: automática

- **Dado** um atendente com 2 conversas não lidas
- **Quando** ele abre uma delas no Chat
- **Então** o contador passa para "1"

#### CA-B65-07 — O atendente só conta o que é dele · prova: automática

- **Dado** uma conversa não lida cujo responsável é outro atendente (confirmado
  antes que ela existe e está não lida)
- **Quando** chega mensagem nessa conversa
- **Então** o contador do primeiro atendente não muda

#### CA-B65-08 — Conversa sem responsável conta para todos · prova: automática

- **Dado** uma conversa sem responsável, numa empresa com a fila aberta
- **Quando** chega mensagem de cliente nela
- **Então** o contador sobe para o atendente, para o Gerente e para o Admin

#### CA-B65-09 — Gerente e Admin contam as conversas da empresa toda · prova: automática

- **Dado** um Gerente que vê tudo e 4 conversas não lidas, de atendentes diferentes
- **Quando** ele abre qualquer tela
- **Então** aparece "4" na frente de "Chat"

#### CA-B65-10 — Com o menu recolhido, aparece o ponto · prova: automática

- **Dado** um usuário com o menu recolhido e 2 conversas não lidas
- **Quando** ele olha o ícone do Chat
- **Então** aparece um ponto sobre o ícone

### Sino de notificações

**Descrição:** o lugar em que a pessoa vê, em qualquer tela, os avisos importantes
que chegaram para ela.

**Componentes:**
- Sino: ícone no alto do menu lateral, ao lado da logo. No celular, fica na barra
  de cima, ao lado do botão de menu. Com o menu recolhido, aparece só o ícone.
- Contador do sino: número de notificações ainda não vistas. Acima de 9, "9+".
- Lista: abre ao clicar no sino, com as notificações mais novas em cima. Cada linha
  tem um ícone do tipo, o título, uma linha de detalhe e há quanto tempo chegou.
- Marca de não lida: destaque na linha que a pessoa ainda não abriu.
- "Marcar todas como lidas": botão no alto da lista.
- Lista vazia: o texto "Nenhuma notificação por aqui."

**Comportamentos:**
- Ver quantas notificações novas existem: o contador mostra as que chegaram desde
  a última vez que a pessoa abriu o sino.
- Abrir a lista: clicar no sino abre a lista e zera o contador.
- Fechar a lista: clicar fora ou apertar Esc fecha.
- Abrir uma notificação: clicar na linha leva ao item e tira o destaque da linha.
- Marcar todas como lidas: tira o destaque de todas as linhas.
- Receber uma notificação na hora: o contador sobe sem recarregar a página, e a
  linha nova aparece no alto se a lista estiver aberta.
- Ver as mais antigas: a lista mostra as 30 mais recentes.

**Critérios de aceite:**

#### CA-B65-11 — O sino aparece para todos os cargos · prova: automática

- **Dado** um usuário logado, Admin, Gerente ou Atendente
- **Quando** ele abre qualquer tela do CRM
- **Então** o sino aparece no alto do menu

#### CA-B65-12 — O sino mostra quantas notificações são novas · prova: automática

- **Dado** um usuário com 2 notificações que chegaram depois da última vez que ele
  abriu o sino
- **Quando** ele abre qualquer tela
- **Então** aparece "2" no sino

#### CA-B65-13 — Abrir o sino mostra a lista e zera o contador · prova: automática

- **Dado** um usuário com "2" no sino
- **Quando** ele clica no sino
- **Então** a lista abre com as duas notificações em destaque no alto, e o número
  do sino some

#### CA-B65-14 — Clicar na notificação leva ao item e tira o destaque · prova: automática

- **Dado** a lista aberta com uma notificação de pedido novo em destaque
- **Quando** o usuário clica nela
- **Então** ele vai para o pedido, e ao abrir o sino de novo a linha está sem
  destaque

#### CA-B65-15 — "Marcar todas como lidas" tira o destaque de todas · prova: automática

- **Dado** a lista aberta com 3 notificações em destaque
- **Quando** o usuário clica em "Marcar todas como lidas"
- **Então** nenhuma linha fica em destaque, e continua assim depois de recarregar

#### CA-B65-16 — Sem notificação, a lista diz que está vazia · prova: automática

- **Dado** um usuário que nunca recebeu notificação
- **Quando** ele abre o sino
- **Então** aparece "Nenhuma notificação por aqui."

#### CA-B65-17 — A notificação chega na hora · prova: automática

- **Dado** um usuário no Dashboard, com o sino sem número
- **Quando** nasce uma notificação para ele
- **Então** aparece "1" no sino sem recarregar a página

#### CA-B65-18 — A lista mostra as 30 mais recentes · prova: automática

- **Dado** um usuário com 35 notificações
- **Quando** ele abre o sino
- **Então** aparecem 30 linhas, da mais nova para a mais antiga

#### CA-B65-19 — Ninguém lê a notificação de outra pessoa · prova: automática

- **Dado** uma notificação gravada para a atendente Ana (confirmado antes que ela
  existe)
- **Quando** o atendente Bruno, da mesma empresa, abre o sino, e um usuário de
  outra empresa abre o dele
- **Então** nenhum dos dois vê a notificação da Ana

#### CA-B65-20 — Uma pessoa não marca como lida a notificação de outra · prova: automática

- **Dado** uma notificação da Ana em destaque
- **Quando** o Bruno tenta marcá-la como lida
- **Então** a ação é recusada e a notificação continua em destaque para a Ana

#### CA-B65-21 — O sino no celular e no computador · prova: manual

- **Dado** o CRM aberto no computador e no celular
- **Quando** a Marcelle ou o Seteads olham o sino, o contador e a lista aberta
- **Então** aprovam o lugar e o desenho nos dois tamanhos

### Notificação de pedido novo

**Descrição:** avisa no sino quando um cliente fecha um pedido na loja.

**Componentes:**
- Linha no sino: título "Novo pedido", detalhe com o número do pedido, o nome do
  cliente e o total.

**Comportamentos:**
- Receber o aviso de pedido de um contato com vendedor: recebem esse vendedor, os
  Gerentes e os Admins.
- Receber o aviso de pedido de um contato sem vendedor, ou de pedido sem contato:
  recebem todos os usuários ativos da empresa.
- Abrir o pedido pelo aviso: clicar na linha leva ao pedido na tela de Pedidos.

**Critérios de aceite:**

#### CA-B65-22 — Pedido de contato com vendedor avisa o vendedor e a gestão · prova: automática

- **Dado** um contato cuja vendedora é a Ana, e a empresa com um Gerente, um Admin
  e o atendente Bruno
- **Quando** esse contato fecha um pedido na loja
- **Então** a Ana, o Gerente e o Admin recebem "Novo pedido" no sino, e o Bruno não
  recebe

#### CA-B65-23 — Pedido de contato sem vendedor avisa todos · prova: automática

- **Dado** um contato sem vendedor
- **Quando** ele fecha um pedido na loja
- **Então** todos os usuários ativos da empresa recebem "Novo pedido" no sino

#### CA-B65-24 — O aviso mostra o pedido e leva até ele · prova: automática

- **Dado** o pedido nº 42, da cliente Maria, de R$ 350,00
- **Quando** o usuário abre o sino e clica na linha
- **Então** a linha mostra o número, o nome e o total, e o clique abre o pedido 42

#### CA-B65-25 — Usuário desativado não recebe · prova: automática

- **Dado** uma empresa com um atendente desativado
- **Quando** chega um pedido de contato sem vendedor
- **Então** nenhuma notificação é gravada para o desativado

#### CA-B65-26 — A tela de Pedidos continua igual · prova: automática

- **Dado** o pedido de um contato cuja vendedora é a Ana
- **Quando** o Bruno abre a tela de Pedidos
- **Então** ele vê o pedido na lista e o contador de "Pedidos" no menu, como antes

### Notificação de número desconectado ou banido

**Descrição:** avisa no sino quando um número de WhatsApp da empresa para de
funcionar.

**Componentes:**
- Linha no sino: título "Número desconectado" ou "Número banido", detalhe com o
  número de telefone.

**Comportamentos:**
- Receber o aviso de número desconectado: recebem os Admins e os Gerentes.
- Receber o aviso de número banido: recebem os Admins e os Gerentes.
- Abrir o número pelo aviso: clicar leva à tela de WhatsApp das configurações.

**Critérios de aceite:**

#### CA-B65-27 — Número desconectado avisa Admin e Gerente · prova: automática

- **Dado** uma empresa com um número conectado
- **Quando** o número é desconectado
- **Então** os Admins e os Gerentes recebem "Número desconectado" com o telefone, e
  os atendentes não recebem

#### CA-B65-28 — Número banido avisa Admin e Gerente · prova: automática

- **Dado** uma empresa com um número conectado
- **Quando** o número é banido
- **Então** os Admins e os Gerentes recebem "Número banido" com o telefone

#### CA-B65-29 — O mesmo problema não avisa duas vezes · prova: automática

- **Dado** um número já avisado como desconectado, ainda sem reconectar
- **Quando** o mesmo aviso de desconexão chega de novo
- **Então** nenhuma notificação nova é gravada

#### CA-B65-30 — O aviso leva à tela do número · prova: automática

- **Dado** uma notificação de número desconectado
- **Quando** o Admin clica nela
- **Então** abre a tela de WhatsApp das configurações

### Notificação de lembrete vencido

**Descrição:** avisa no sino quando chega a hora de um lembrete da Agenda.

**Componentes:**
- Linha no sino: título "Lembrete para agora", detalhe com o texto do lembrete e o
  nome do contato.

**Comportamentos:**
- Receber o aviso do lembrete: quando chega a hora do lembrete pendente, o dono
  dele recebe a notificação.
- Abrir o lembrete pelo aviso: clicar leva à Agenda.
- Não receber aviso de lembrete já resolvido: lembrete concluído, cancelado ou
  apagado antes da hora não avisa.

**Critérios de aceite:**

#### CA-B65-31 — O dono recebe o aviso quando chega a hora · prova: automática

- **Dado** um lembrete pendente da Ana, marcado para as 15h
- **Quando** passam das 15h
- **Então** a Ana recebe "Lembrete para agora" com o texto do lembrete e o nome do
  contato, em até 5 minutos

#### CA-B65-32 — Cada lembrete avisa uma vez só · prova: automática

- **Dado** um lembrete que já gerou notificação
- **Quando** o tempo continua passando e ele segue pendente
- **Então** nenhuma notificação nova é gravada para ele

#### CA-B65-33 — Lembrete resolvido antes da hora não avisa · prova: automática

- **Dado** um lembrete concluído ou apagado às 14h, marcado para as 15h
- **Quando** passam das 15h
- **Então** nenhuma notificação é gravada

#### CA-B65-34 — O aviso leva à Agenda · prova: automática

- **Dado** uma notificação de lembrete
- **Quando** a pessoa clica nela
- **Então** abre a Agenda

### Som

**Descrição:** um som curto que chama a atenção quando chega mensagem nova ou
notificação no sino.

**Componentes:**
- Som de aviso: um toque curto, de menos de 2 segundos.
- "Som das notificações": chave de liga e desliga na tela de Perfil, ligada por
  padrão.

**Comportamentos:**
- Ouvir o som de mensagem nova: toca quando chega mensagem de cliente numa conversa
  que a pessoa pode ver.
- Ouvir o som de notificação: toca quando chega notificação no sino.
- Não ouvir som da conversa que está aberta: mensagem na conversa que a pessoa está
  lendo no Chat não toca.
- Não ouvir som de mensagem enviada: mensagem que saiu do CRM ou do celular da
  empresa não toca.
- Desligar o som: a pessoa desliga a chave no Perfil e para de ouvir.
- Ligar o som de novo: a pessoa liga a chave e volta a ouvir.

**Critérios de aceite:**

#### CA-B65-35 — Toca quando chega mensagem de cliente · prova: automática

- **Dado** um atendente com o som ligado, no Dashboard
- **Quando** chega mensagem de cliente numa conversa dele
- **Então** o som toca uma vez

#### CA-B65-36 — Toca quando chega notificação no sino · prova: automática

- **Dado** um usuário com o som ligado
- **Quando** nasce uma notificação para ele
- **Então** o som toca uma vez

#### CA-B65-37 — Não toca para a conversa que está aberta · prova: automática

- **Dado** um atendente com uma conversa aberta no Chat
- **Quando** chega mensagem de cliente nessa conversa
- **Então** o som não toca

#### CA-B65-38 — Não toca para mensagem enviada · prova: automática

- **Dado** um atendente com o som ligado
- **Quando** uma mensagem é enviada pelo CRM ou pelo celular da empresa
- **Então** o som não toca

#### CA-B65-39 — Não toca para o que não é da pessoa · prova: automática

- **Dado** o atendente Bruno com o som ligado
- **Quando** chega mensagem numa conversa cuja responsável é a Ana
- **Então** o som não toca para o Bruno

#### CA-B65-40 — Várias mensagens seguidas tocam uma vez só · prova: automática

- **Dado** um atendente com o som ligado
- **Quando** chegam 5 mensagens em menos de 3 segundos
- **Então** o som toca uma vez

#### CA-B65-41 — O perfil tem a chave do som, ligada por padrão · prova: automática

- **Dado** um usuário que nunca mexeu nessa opção
- **Quando** ele abre o Perfil
- **Então** aparece "Som das notificações", ligada

#### CA-B65-42 — Desligar o som vale em qualquer aparelho · prova: automática

- **Dado** um usuário que desligou "Som das notificações"
- **Quando** ele entra de novo, em outro navegador, e chega mensagem para ele
- **Então** a chave aparece desligada, o som não toca, e o contador do Chat sobe
  normalmente

#### CA-B65-43 — O som toca de verdade no navegador · prova: manual

- **Dado** o CRM aberto no Chrome do computador e no celular, com o som ligado
- **Quando** chega uma mensagem de cliente e depois um pedido novo
- **Então** a Marcelle ou o Seteads ouvem o som nas duas vezes e aprovam o toque

## Fora de escopo

- Mensagem nova dentro do sino.
- Aviso do navegador com a aba fechada ou o CRM em segundo plano, e contador no
  título da aba.
- Aviso por e-mail ou por WhatsApp para o vendedor.
- Mudança na página de Alertas, nos prazos dela e no contador da Agenda.
- Mudança em quem vê os pedidos na tela de Pedidos.
- Escolher, por pessoa, quais tipos de notificação receber, ou trocar o toque.
- Outros tipos de aviso no sino (card parado, cliente em risco, campanha
  terminada, envios interrompidos, conversa atribuída). Entram depois, se pedidos.
- Apagar notificação à mão.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-01 | No computador não existe barra de cima (saiu na B36-03), então o sino fica no alto do menu lateral, ao lado da logo. No celular, na barra de cima. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-02 | "Gerente recebe tudo" segue a tela de Permissões (B63): se o Admin limitou o que o Gerente ou o Atendente veem, a pessoa só é avisada e só conta o que ela pode ver. Ninguém recebe aviso de conversa que não consegue abrir. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-03 | Número desconectado ou banido avisa só Admin e Gerente. O atendente não recebe, porque não pode reconectar. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-04 | O som é o mesmo para mensagem e para notificação do sino, e vem ligado por padrão. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-05 | O sino mostra as 30 notificações mais recentes, e as com mais de 30 dias são apagadas sozinhas. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-06 | O navegador só deixa tocar som depois que a pessoa clicou em algo na página. Até esse primeiro clique o som não toca, e os contadores funcionam normalmente. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-07 | O contador do Chat conta conversas com mensagem não lida, e não o total de mensagens. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-08 | O contador de "Pedidos" no menu continua como é hoje (igual para todos, muda ao recarregar). | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-09 | O aviso do lembrete pode chegar com até 5 minutos de atraso em relação à hora marcada. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-01 | Quem recebe o que no sino e no contador? | respondida | Seteads, 27/12/2026: vendedor recebe só o que é dele; Gerente e Admin recebem tudo. |
| PER-B65-02 | Pedido não tem vendedor. Quem recebe o aviso de pedido novo? | respondida | Seteads, 27/12/2026: o vendedor do contato, mais Gerente e Admin; se o contato não tem vendedor, todos. |
| PER-B65-03 | O que entra no sino na primeira versão? | respondida | Seteads, 27/12/2026: pedido novo, número desconectado ou banido e lembrete da Agenda vencendo. Mensagem nova fica fora, só no contador do Chat. |
| PER-B65-04 | Lembrete vencido avisa só o dono do lembrete, ou também o Gerente e o Admin? A spec está escrita com "só o dono", para o sino da gestão não encher com os lembretes de todos os vendedores. | respondida | Só o dono. O Seteads viu a pergunta em 27/12/2026, não escolheu e mandou implementar; vale o que a spec já dizia, e ele pode mudar depois. |
