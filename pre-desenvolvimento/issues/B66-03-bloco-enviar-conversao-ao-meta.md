# B66-03: Bloco "Enviar conversão ao Meta" e o envio

**Tipo:** Implementação
**Página:** Editor de automações e motor das automações
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-conversao-ao-meta.md`

## Descrição

Ação nova no editor de automações, com tipo de evento, e o envio da conversão ao Meta quando a automação roda, com registro no histórico.

## Depende de

B66-01, B66-02

## Pronto quando

Uma automação com o bloco, ao rodar para um contato que veio de anúncio, envia o evento ao Meta com o valor da compra, e o histórico mostra o que aconteceu.

## Critérios de aceite

- **CA-B66-01** (automática) — O bloco aparece no menu de ações. Dado o editor de uma automação aberto, quando a pessoa abre o menu de novo bloco, então vê a ação "Enviar conversão ao Meta" e, ao escolher, o bloco entra no fluxo ligado ao bloco anterior.
- **CA-B66-02** (automática) — O bloco exige o tipo de evento. Dado um bloco "Enviar conversão ao Meta" sem tipo de evento, quando a pessoa clica em Salvar, então o bloco fica marcado como incompleto e a automação não pode ser ativada (o servidor recusa ativar, mesmo se a tela for burlada).
- **CA-B66-03** (automática) — O bloco avisa quando o Meta não está ligado. Dado uma empresa que não ligou os eventos do Meta, quando a pessoa abre o painel do bloco, então vê o aviso "Ligue os eventos do Meta em Configurações > WhatsApp para esta ação funcionar", com link, e consegue salvar a automação mesmo assim.
- **CA-B66-04** (automática) — A frase do bloco mostra o evento escolhido. Dado um bloco com o evento "Compra", quando a pessoa olha o fluxo, então o bloco mostra "Enviar conversão ao Meta: Compra".
- **CA-B66-05** (automática) — Contato que veio de anúncio tem a conversão enviada. Dado uma empresa com os eventos do Meta ligados e um contato com anúncio de origem guardado, quando uma automação ativa chega ao bloco com o evento "Compra", então o Meta recebe um evento "Compra" com o clique do anúncio daquele contato, e o histórico da automação mostra "Conversão enviada ao Meta".
- **CA-B66-06** (automática) — O valor da venda vai junto, em reais. Dado um contato com compra nos últimos 7 dias (a registrada ou confirmada no movimento para Ganho), quando a conversão é enviada, então o evento leva o valor dessa compra e a moeda Real (BRL); sem compra nos últimos 7 dias, o evento sai sem valor e o histórico diz "enviada sem valor".
- **CA-B66-07** (automática) — Contato que não veio de anúncio não trava o fluxo. Dado um contato sem anúncio de origem, quando a automação chega ao bloco, então nada é enviado ao Meta, o histórico mostra "Não enviada: o contato não veio de anúncio" e o fluxo segue para o próximo bloco.
- **CA-B66-08** (automática) — Empresa sem o Meta ligado não trava o fluxo. Dado uma empresa que não ligou os eventos do Meta (ou desligou depois), quando a automação chega ao bloco, então nada é enviado, o histórico mostra "Não enviada: os eventos do Meta não estão ligados" e o fluxo segue.
- **CA-B66-09** (automática) — Recusa do Meta aparece no histórico. Dado uma conversão que o Meta recusou (permissão retirada, conexão vencida), quando a pessoa abre o histórico da automação, então vê "Falhou: o Meta recusou a conversão" com o motivo em português, e o fluxo seguiu para o próximo bloco.
- **CA-B66-10** (automática) — A mesma venda não é contada duas vezes. Dado uma conversão já enviada para um contato por uma execução da automação, quando o mesmo envio é tentado de novo (repetição da mesma execução), então o Meta recebe o mesmo identificador de evento e conta uma venda só.
- **CA-B66-11** (automática) — A conversão de uma empresa nunca sai pela conexão de outra. Dado duas empresas, cada uma com os eventos do Meta ligados, quando a automação da empresa A envia uma conversão, então o evento vai para o conjunto de dados da empresa A, e nenhum dado da empresa B é lido ou enviado.
- **CA-B66-12** (manual) — A conversão aparece no Gerenciador de Eventos do Meta. Dado um número da API Oficial com os eventos ligados e um contato que chegou por anúncio de clique para o WhatsApp, quando o card dele é movido para Ganho, com o modelo ativo, então o evento "Compra" aparece no Gerenciador de Eventos do Meta, no conjunto de dados daquele número.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B66-03 | Empresa com mais de um número da API Oficial: a conversão sai pelo número em que o contato chegou pelo anúncio. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-04 | O envio que falha não é tentado de novo sozinho; fica no histórico como falha. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-05 | O Meta aceita o evento com o clique guardado mesmo que a venda feche semanas depois; a documentação não informa prazo de validade do clique. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-06 | A lista de eventos do bloco tem cinco opções (Compra, Lead qualificado, Lead enviado, Pedido criado, Início de compra), das catorze que o Meta aceita. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-07 | Card que chega ao Ganho sem a janela (movido por outra automação, ou por pedido do catálogo): a conversão usa a compra mais recente do contato nos últimos 7 dias, se houver; sem compra, sai sem valor. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B66-02 | Contato que não veio de anúncio: (a) não envia e registra no histórico (como está escrito); ou (b) envia assim mesmo, com o telefone codificado, para o Meta tentar casar com um clique dos últimos 7 dias (o Meta não garante o casamento e exige a página do Facebook da empresa). | respondida | (a) não envia e registra no histórico. Aprovada com a spec. Seteads, 30/12/2026. |
| PER-B66-03 | Qual valor vai na conversão? (a) o valor da última compra registrada no contato; (b) um valor fixo digitado no bloco; (c) as duas opções no bloco, à escolha; (d) sem valor. | respondida | Nenhuma das quatro: ao mover para Ganho a pessoa registra a compra, e o valor da conversão é o dessa compra. Valor fixo não faz sentido. Seteads, 30/12/2026. |
