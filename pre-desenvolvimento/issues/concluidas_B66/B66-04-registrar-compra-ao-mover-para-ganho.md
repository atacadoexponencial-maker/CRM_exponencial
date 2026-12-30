# B66-04: Registrar a compra ao mover o card para Ganho

**Tipo:** Implementação
**Página:** Pipeline (funil Entrada)
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-conversao-ao-meta.md`

## Descrição

Mover um card do funil Entrada para Ganho abre a janela de registrar compra, obrigatória; compra recente (7 dias) é confirmada em vez de registrada de novo; a automação só dispara depois da compra.

## Depende de

B66-03 (para o critério da conversão com o valor, CA-B66-28)

## Pronto quando

Arrastar um card para Ganho abre a janela; salvar ou confirmar a compra conclui o movimento; cancelar devolve o card.

## Critérios de aceite

- **CA-B66-25** (automática) — Mover para Ganho abre o registro de compra. Dado um card do funil Entrada fora do Ganho, quando a pessoa o move para Ganho, então a janela "Registrar compra" abre antes de o movimento valer.
- **CA-B66-26** (automática) — Salvar a compra conclui o movimento. Dado a janela de registrar compra aberta pelo movimento para Ganho, quando a pessoa preenche o valor e salva, então o card fica em Ganho e a compra aparece no perfil do contato, com o valor informado.
- **CA-B66-27** (automática) — Cancelar desfaz o movimento. Dado a janela de registrar compra aberta pelo movimento para Ganho, quando a pessoa cancela, então o card continua na etapa de antes e nenhuma compra é registrada.
- **CA-B66-28** (automática) — A automação só roda depois da compra registrada. Dado uma automação ativa com o gatilho "card movido para Ganho" e o bloco de conversão, quando a pessoa move o card e salva a compra de R$ 500,00, então a conversão enviada ao Meta leva R$ 500,00 (a automação não dispara antes de a compra existir).
- **CA-B66-29** (automática) — Não dá para ir a Ganho sem registrar a compra. Dado a janela de registrar compra aberta pelo movimento para Ganho, quando a pessoa tenta salvar sem valor, ou tenta mover o card direto no servidor sem compra, então a janela pede o valor, o servidor recusa o movimento e o card continua na etapa de antes.
- **CA-B66-30** (automática) — Compra que já existe não é registrada duas vezes. Dado um contato com compra recente já registrada (pedido do catálogo fechado, ou compra lançada à mão), dentro do prazo da PER-B66-06, quando a pessoa move o card dele para Ganho, então a janela mostra essa compra com o valor e o botão "É esta venda"; ao confirmar, o card vai para Ganho, nenhuma compra nova é criada e a conversão leva o valor dessa compra.
- **CA-B66-31** (automática) — Dá para registrar outra compra mesmo havendo uma recente. Dado a janela mostrando uma compra recente do contato, quando a pessoa escolhe "Registrar outra compra" e salva, então a compra nova é criada, o card vai para Ganho e a conversão leva o valor da compra nova.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B66-07 | Card que chega ao Ganho sem a janela (movido por outra automação, ou por pedido do catálogo): a conversão usa a compra mais recente do contato nos últimos 7 dias, se houver; sem compra, sai sem valor. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-08 | A janela de compra abre só no Ganho do funil Entrada. O Recompra e os funis criados pela empresa continuam como hoje. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B66-03 | Qual valor vai na conversão? (a) o valor da última compra registrada no contato; (b) um valor fixo digitado no bloco; (c) as duas opções no bloco, à escolha; (d) sem valor. | respondida | Nenhuma das quatro: ao mover para Ganho a pessoa registra a compra, e o valor da conversão é o dessa compra. Valor fixo não faz sentido. Seteads, 30/12/2026. |
| PER-B66-05 | Ao mover para Ganho, registrar a compra é obrigatório ou dá para pular? (a) dá para pular, e a conversão sai sem valor; (b) obrigatório: sem compra, o card não vai para Ganho. | respondida | (b) obrigatório: a janela abre sozinha e "não tem como ela não preencher". Seteads, 30/12/2026. |
| PER-B66-06 | Compra de até quantos dias atrás a janela oferece como "É esta venda"? Sugestão: 7 dias. | respondida | 7 dias. Seteads, 30/12/2026. |

## Cenários

### Happy Path
1. No funil de Entrada, a pessoa solta o card em Ganho (na coluna ou no atalho do
   rodapé), ou escolhe Ganho em "Mover para etapa..." no painel do card.
2. Abre a janela "Registrar compra", com a data de hoje e o atendente da venda já
   marcados. O card continua na etapa de antes.
3. Ela preenche o valor e clica em "Salvar e mover para Ganho". O servidor valida a
   compra, muda a etapa, grava a compra e só então roda as automações do Ganho.
4. O card aparece em Ganho, a compra aparece na ficha do contato e a conversão ao Meta
   leva o valor dela.

### Edge Cases
- Contato com compra nos últimos 7 dias (pedido do catálogo fechado ou compra lançada
  à mão): a janela mostra o valor, o dia e a origem, com "É esta venda" e "Registrar
  outra compra". "É esta venda" move o card sem criar compra; o servidor confere que a
  compra é daquele contato e ainda é recente.
- "Registrar outra compra" abre o formulário; a compra nova é criada e é a que a
  conversão leva. O movimento diz à automação qual é a compra da venda, então vale
  mesmo se a data digitada for anterior à de outra compra recente. Depois de um bloco
  "esperar", a automação volta a usar a compra mais recente dos últimos 7 dias.
- Dois pedidos seguidos para o mesmo card (duas abas, duas pessoas): só o primeiro
  move e registra; o outro recebe "o card já mudou de etapa".
- Sem conseguir conferir as compras do contato, a janela avisa e oferece "Tentar de
  novo", sem abrir o formulário.
- Enquanto a compra está sendo salva, a janela não fecha.
- Limite que já existia: a exigência vale nas ações do servidor. Quem tem sessão e vê
  o card ainda consegue mudar a etapa direto pela API do banco, como antes desta série;
  fechar isso pede um gatilho no banco, fora desta issue.
- Cancelar, ou fechar a janela: nada é pedido ao servidor e o card fica onde estava.
- Funil de Recompra, funis da empresa e as outras etapas do funil de Entrada: movem
  como antes, sem janela (SUP-B66-08).
- Card que chega a Ganho por automação ("Mover card") não passa pela janela
  (SUP-B66-07).
- Card sem contato: não há onde registrar a compra; move como antes.
- Atendente: fora desta janela só Admin e Gerente registram compra. Aqui, quem pode
  mover o card registra a compra da venda dele (o servidor grava depois de a etapa
  mudar pela permissão de quem move). Decisão levada à Seteads em 30/12/2026; se a
  resposta for "só Admin e Gerente ganham", entra a recusa por papel.

### Cenário de Erro
- Salvar sem valor: a janela mostra "Valor é obrigatório" e nada é pedido.
- Pedido direto ao servidor para mover a Ganho sem compra: recusado com "Registre a
  compra para mover o card para Ganho"; o card fica na etapa de antes.
- Compra indicada que não é do contato ou tem mais de 7 dias: "Essa compra não está
  mais entre as recentes do contato. Registre a compra de novo."
- Quem não pode mover o card: recusado, sem compra gravada.
- A compra não grava depois de a etapa mudar: o card volta para a etapa de antes e a
  janela mostra o erro.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B66-25 | automática | `src/test/b66-04-compra-ao-ganhar-tela.test.tsx` | soltar em Ganho e escolher Ganho no painel abrem a janela sem pedir movimento; outras etapas e a Recompra movem direto |
| CA-B66-26 | automática | `src/test/b66-04-compra-ao-ganhar.integration.test.ts` e `src/test/b66-04-compra-ao-ganhar-tela.test.tsx` | com a compra, o card vai a Ganho e a compra fica no contato com o valor; a tela manda o valor, a data e o atendente e fecha |
| CA-B66-27 | automática | `src/test/b66-04-compra-ao-ganhar-tela.test.tsx` e `src/test/b66-04-compra-ao-ganhar.integration.test.ts` | cancelar não chama o servidor e o card segue na coluna; sem o pedido da janela não há compra |
| CA-B66-28 | automática | `src/test/b66-04-compra-ao-ganhar.integration.test.ts` | com a automação do Ganho ligada, o Meta recebe R$ 500,00, o valor da compra registrada no movimento |
| CA-B66-29 | automática | `src/test/b66-04-compra-ao-ganhar.integration.test.ts` e `src/test/b66-04-compra-ao-ganhar-tela.test.tsx` | o servidor recusa o Ganho sem compra, sem valor e com valor zero, e o card não muda; a janela pede o valor |
| CA-B66-30 | automática | `src/test/b66-04-compra-ao-ganhar.integration.test.ts` e `src/test/b66-04-compra-ao-ganhar-tela.test.tsx` | a compra recente é oferecida; confirmar move sem compra nova e a conversão leva o valor dela; compra antiga ou de outro contato é recusada; a tela mostra valor, dia, origem e "É esta venda" |
| CA-B66-31 | automática | `src/test/b66-04-compra-ao-ganhar.integration.test.ts` e `src/test/b66-04-compra-ao-ganhar-tela.test.tsx` | com compra recente, a compra nova é criada, o card vai a Ganho e a conversão leva o valor novo |

## Banco de Dados

Nenhuma mudança.

## Arquivos

- **Criar:** `src/app/(auth)/pipeline/components/dialogo-compra-do-ganho.tsx` — a janela do movimento para Ganho
- **Criar:** `src/app/(auth)/contatos/[id]/components/formulario-compra.tsx` — o formulário da compra, tirado do diálogo para os dois usarem
- **Criar:** `src/test/b66-04-compra-ao-ganhar-tela.test.tsx`
- **Criar:** `src/test/b66-04-compra-ao-ganhar.integration.test.ts`
- **Modificar:** `src/app/(auth)/pipeline/actions.ts` — `moverCard` recusa o Ganho da Entrada sem compra; `moverParaGanho` e `compraRecenteDoCard`
- **Modificar:** `src/lib/compra-recente.ts` — o tipo da venda do Ganho e as mensagens
- **Modificar:** `src/app/(auth)/pipeline/components/funil-entrada.tsx` — soltar em Ganho abre a janela
- **Modificar:** `src/app/(auth)/pipeline/components/painel-card.tsx` — Ganho em "Mover para etapa..." abre a janela
- **Modificar:** `src/app/(auth)/contatos/[id]/components/registrar-compra-dialog.tsx` — usa o formulário compartilhado
- **Modificar:** `src/test/pipeline-ganho-recompra.test.ts` — os testes do Ganho passam a levar a compra
- **Modificar:** `src/lib/automacoes/contexto.ts` — o gatilho "card movido" leva a compra da venda
- **Modificar:** `src/lib/automacoes/conversao-meta.ts` — a conversão usa a compra da venda, quando o gatilho a traz
- **Modificar:** `e2e/preview/tela.cjs` — o auxiliar dos roteiros preenche a janela ao mover para Ganho (não rodado aqui: precisa do preview)

Reuso: `esquemaCompra` e `atendenteSugerido` (B30-01), `compraRecenteDoContato` (B66-03), o
movimento que já existia em `moverCard` (histórico, automações, card da Recompra).

## Checklist

- [x] Servidor recusa o Ganho da Entrada sem compra e move com a venda
- [x] Janela com compra nova, "É esta venda" e "Registrar outra compra"
- [x] Funil de Entrada e painel do card abrem a janela
- [x] Testes da tabela Prova escritos e passando
- [x] Testes vizinhos do funil, do painel e das compras rodados
- [x] `npx tsc --noEmit` e lint limpos
