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

## Cenários

### Happy Path
1. A cliente fecha o pedido na loja. O pedido é gravado como hoje.
2. Logo depois, o servidor lê o pedido e o vendedor do contato e grava "Novo pedido"
   para quem deve saber, com o número, o nome da cliente e o total.
3. O sino de cada um mostra o aviso na hora. O clique abre o pedido na tela de Pedidos
   (`/catalogo/pedidos?pedido=<id>`, que a tela já entende).

### Edge Cases
- Contato com vendedor: recebem o vendedor, os Gerentes e os Admins. Os outros
  atendentes não.
- Contato sem vendedor, ou cliente que virou contato agora: recebem todos os ativos.
- Vendedor desativado: recebem só os Gerentes e os Admins.
- O mesmo pedido nunca avisa duas vezes a mesma pessoa.
- A tela de Pedidos e o contador de "Pedidos" no menu não mudam.

### Cenário de Erro
- Se gravar o aviso falhar, o pedido já está gravado e a cliente recebe a resposta
  normal. O aviso nunca derruba o pedido.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B65-22 | automática | `src/test/b65-03-pedido-novo.integration.test.ts` | a Ana, o Gerente e o Admin recebem "Novo pedido"; o Bruno, ativo, não recebe e o sino dele fica vazio |
| CA-B65-23 | automática | `src/test/b65-03-pedido-novo.integration.test.ts` | com contato sem vendedor, e com cliente nova, todos os ativos recebem |
| CA-B65-24 | automática | `src/test/b65-03-pedido-novo.integration.test.ts` | a linha traz o número, o nome e "R$ 350,00", e o link abre aquele pedido na tela de Pedidos |
| CA-B65-25 | automática | `src/test/b65-03-pedido-novo.integration.test.ts` | o desativado existe e não ganha notificação, nem quando é o vendedor do contato |
| CA-B65-26 | automática | `src/test/b65-03-pedido-novo.integration.test.ts` | o Bruno não foi avisado, mas vê o pedido na lista e o mesmo contador de novos |

## Arquivos

- **Criar:** `src/lib/notificacoes/pedido-novo.ts` — decide quem recebe e grava "Novo pedido"
- **Criar:** `src/test/b65-03-pedido-novo.integration.test.ts` — pedidos de verdade no banco de teste
- **Modificar:** `src/lib/catalogo/pedidos.ts` — chama o aviso depois de gravar o pedido

Reuso: `gravarNotificacoes` e `usuariosAtivosDaEmpresa` (B65-02), `contacts.atendente_id`
(o dono do contato, B45-02) e o `?pedido=<id>` que a tela de Pedidos já abre.

## Checklist

- [x] Aviso de pedido novo com os destinatários certos
- [x] Chamada depois de o pedido ser gravado, sem derrubar o pedido
- [x] Testes da tabela Prova escritos e passando
- [x] Testes que já fazem pedido rodados (`catalogo-pedido*`, `pedido-*`, `pedidos-*`)
- [x] `npx tsc --noEmit` e lint limpos
