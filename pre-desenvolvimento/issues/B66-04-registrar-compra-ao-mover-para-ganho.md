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
