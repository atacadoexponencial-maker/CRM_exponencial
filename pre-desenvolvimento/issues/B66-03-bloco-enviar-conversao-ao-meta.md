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

## Cenários

### Happy Path
1. No editor, a pessoa clica no "+" da saída de um bloco e escolhe "Enviar conversão ao
   Meta" (grupo "Anúncios"). O bloco entra ligado ao anterior e o painel pede o "Tipo de
   evento": Compra, Lead qualificado, Lead enviado, Pedido criado ou Início de compra.
2. Com "Compra" escolhido, o bloco mostra "Enviar conversão ao Meta: Compra".
3. A automação roda para um contato que veio de anúncio. O servidor lê o clique e o
   número em que ele chegou, a compra mais recente dos últimos 7 dias, e manda o evento
   ao conjunto de dados daquele número, com o valor em reais.
4. O histórico mostra, no passo, "Conversão enviada ao Meta", e o fluxo segue.

### Edge Cases
- Contato sem anúncio de origem: nada é enviado; o passo conta como feito e mostra "Não
  enviada: o contato não veio de anúncio". Se a empresa nem ligou os eventos, o motivo
  mostrado é "Não enviada: os eventos do Meta não estão ligados".
- Número do anúncio sem os eventos ligados, removido ou trocado para o QR Code: "Não
  enviada: os eventos do Meta não estão ligados".
- Sem compra nos últimos 7 dias: o evento sai sem valor e o passo mostra "Conversão
  enviada ao Meta: enviada sem valor".
- Empresa com os eventos desligados: o painel do bloco avisa, com link para
  Configurações > WhatsApp, e a automação salva mesmo assim.
- O mesmo envio repetido (mesma regra, bloco, contato e venda) leva o mesmo
  identificador de evento: o Meta conta uma vez.
- Contato de outra empresa: a busca é sempre filtrada pela empresa da automação; não
  acha o contato nem a conexão de fora.
- "Testar com um contato" (simulação) não envia nada ao Meta, como as outras ações.
- Ponto de produto anotado pelo revisor, sem mudança aqui: "Não enviada" conta como ação
  feita, como toda ação sem efeito no motor. Numa regra "uma vez por contato", o contato
  que passou com os eventos desligados não passa de novo. Por isso o modelo da B66-05
  usa a repetição "sempre"; o identificador do evento já impede a venda em dobro.

### Cenário de Erro
- Meta fora do ar ou sem resposta em 10 segundos: "Falhou: o Meta não respondeu"; o
  fluxo segue.
- O banco falha ao ler a compra: a ação falha com "Erro ao consultar o banco" e nada
  vai ao Meta (não sai sem valor uma venda que tem valor).
- O Meta recusa (conexão vencida, permissão retirada, dados recusados, limite): o passo
  falha com "Falhou: o Meta recusou a conversão (motivo em português)", sem nova
  tentativa (SUP-B66-04), e o fluxo segue para o próximo bloco.
- Bloco sem tipo de evento, ou com evento fora da lista: pendência no bloco; o editor
  não salva e o servidor recusa.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B66-01 | automática | `src/test/b66-03-bloco-conversao-meta.test.tsx` | a ação está no menu de novo bloco; escolhida pelo "+", o que vai ao Salvar tem o bloco ligado ao gatilho; o tipo de evento oferece os cinco eventos |
| CA-B66-02 | automática | `src/test/b66-03-bloco-conversao-meta.test.tsx` | sem evento o bloco tem pendência e o Salvar não manda nada; o `salvarRegra` do servidor recusa sem evento e com evento inventado |
| CA-B66-03 | automática | `src/test/b66-03-bloco-conversao-meta.test.tsx` e `src/test/b66-03-envio-da-conversao.integration.test.ts` | o painel mostra o aviso exato com o link; ligado, não mostra; o fluxo não ganha pendência; o servidor informa ao editor o estado real da empresa |
| CA-B66-04 | automática | `src/test/b66-03-bloco-conversao-meta.test.tsx` | a frase do bloco com "Compra" e com outro evento |
| CA-B66-05 | automática | `src/test/b66-03-envio-da-conversao.integration.test.ts` e `src/test/b66-03-bloco-conversao-meta.test.tsx` | o Meta recebe o evento escolhido com o clique do contato, no conjunto de dados e com o token do número; o passo gravado e a tela do histórico mostram "Conversão enviada ao Meta" |
| CA-B66-06 | automática | `src/test/b66-03-envio-da-conversao.integration.test.ts` | vai o valor da compra mais recente dos últimos 7 dias, em BRL; com compra só de 8 dias atrás, sai sem valor e com "enviada sem valor" |
| CA-B66-07 | automática | `src/test/b66-03-envio-da-conversao.integration.test.ts` e `src/test/b66-03-bloco-conversao-meta.test.tsx` | nada vai ao Meta, o passo traz a frase, a execução conclui e o bloco seguinte roda; a tela mostra a frase sem cor de erro |
| CA-B66-08 | automática | `src/test/b66-03-envio-da-conversao.integration.test.ts` | com os eventos desligados nada vai ao Meta, o passo traz a frase e o bloco seguinte roda |
| CA-B66-09 | automática | `src/test/b66-03-envio-da-conversao.integration.test.ts` e `src/test/b66-03-bloco-conversao-meta.test.tsx` | a recusa vira falha com o motivo em português (sem o texto em inglês do Meta), o bloco seguinte roda; a tela mostra em vermelho |
| CA-B66-10 | automática | `src/test/b66-03-envio-da-conversao.integration.test.ts` | dois envios iguais levam o mesmo `event_id`; outra venda leva outro |
| CA-B66-11 | automática | `src/test/b66-03-envio-da-conversao.integration.test.ts` | o envio da empresa A usa só o conjunto de dados e o token da A; nada da B aparece no pedido; contato da B não é enviado pela automação da A |
| CA-B66-12 | manual | roteiro abaixo | o evento aparece no Gerenciador de Eventos do Meta |

### Roteiro manual — CA-B66-12

Depende de o Meta aprovar a permissão `whatsapp_business_manage_events` para o app.

1. Em Configurações > WhatsApp, num número da API Oficial reconectado depois da
   aprovação, clicar em "Ligar eventos do Meta".
2. Publicar um anúncio de clique para o WhatsApp apontando para esse número e mandar
   uma mensagem por ele, de um telefone de teste. No perfil do contato deve aparecer
   "Veio de anúncio do Meta".
3. Ativar o modelo "Avisar o Meta quando a venda fechar" e mover o card do contato para
   Ganho, registrando a compra.
4. No histórico da automação, o passo deve mostrar "Conversão enviada ao Meta".
5. No Gerenciador de Eventos do Meta, no conjunto de dados do número, conferir que o
   evento "Compra" (Purchase) apareceu, com o valor.
6. Repetir com um contato de anúncio sem compra nos últimos 7 dias (card levado ao Ganho
   por outra automação): conferir se o Meta aceita a "Compra" sem valor. Se recusar, o
   histórico mostra a falha e o caso volta para decisão.

## Banco de Dados

Nenhuma mudança. Lê `contacts.anuncio_clique` e `anuncio_connection_id` (B66-01),
`whatsapp_connections.meta_dataset_id` (B66-02) e `contact_purchases`.

## Arquivos

- **Criar:** `src/lib/automacoes/conversao-meta.ts` — a ação: decide, monta e envia o evento
- **Criar:** `src/lib/compra-recente.ts` — a compra mais recente do contato nos últimos 7 dias (a B66-04 reusa)
- **Criar:** `src/test/b66-03-bloco-conversao-meta.test.tsx` — editor, painel, frase e histórico
- **Criar:** `src/test/b66-03-envio-da-conversao.integration.test.ts` — o envio no banco de teste, com a Meta espiada
- **Modificar:** `src/lib/fluxo-automacao.ts` — a ação nova, os eventos, a pendência do evento e a nota da ação feita
- **Modificar:** `src/lib/automacoes/acoes.ts` — chama a ação nova
- **Modificar:** `src/lib/automacoes/execucoes.ts` — o passo gravado guarda a nota
- **Modificar:** `src/app/(auth)/configuracoes/automacoes/components/catalogo.ts` — a ação no catálogo e no menu, a fonte dos eventos, `eventosDoMetaLigados`
- **Modificar:** `src/app/(auth)/configuracoes/automacoes/components/frases-fluxo.ts` — a frase com o evento
- **Modificar:** `src/app/(auth)/configuracoes/automacoes/components/painel-bloco.tsx` — o texto do valor e o aviso
- **Modificar:** `src/app/(auth)/configuracoes/automacoes/opcoes-editor.ts` — informa se a empresa ligou os eventos
- **Modificar:** `src/app/(auth)/configuracoes/automacoes/historico/historico-client.tsx` — mostra a nota do passo

Reuso: `GRAPH`, `empresaTemEventosDoMeta` (B66-02), o padrão de ação em arquivo próprio do
`lembrete.ts`, `CampoSelecao` e as fontes de opções do catálogo, `problemasDoFluxo` no
`salvarRegra`.

## Checklist

- [x] Ação registrada no formato do fluxo, com a pendência do tipo de evento
- [x] Envio ao Meta com clique, valor da compra recente, identificador estável e recusa em português
- [x] Bloco no menu, frase, texto do valor e aviso no painel
- [x] Nota da ação feita gravada no passo e mostrada no histórico
- [x] Testes da tabela Prova escritos e passando
- [x] Testes vizinhos das automações rodados
- [x] `npx tsc --noEmit` e lint limpos
