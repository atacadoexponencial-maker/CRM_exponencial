# Spec: Conversão ao Meta nas automações

> série: B66
> estado: aprovada em 30/12/2026

## Visão Geral

Quem anuncia no Meta com anúncio de clique para o WhatsApp só consegue ensinar o
algoritmo a buscar compradores se avisar o Meta de que aquela conversa virou venda.
Hoje o CRM não avisa: o Meta enxerga a conversa começar e nada mais.

Esta mudança põe nas automações um bloco de ação novo, **"Enviar conversão ao Meta"**,
que a empresa encaixa onde quiser no fluxo (o caso típico é depois do gatilho "card
movido para Ganho"). Nada é enviado sozinho: só sai conversão de automação que a
empresa montou e ativou. A galeria ganha um **modelo pronto** com esse desenho, para a
pessoa clicar, conferir e salvar.

Para o bloco funcionar, a mudança traz duas peças que ainda não existem: a empresa
**liga os eventos do Meta** a um número da API Oficial, e o CRM passa a **guardar o
anúncio de origem** do contato (o clique que abriu a conversa), que é o que permite ao
Meta atribuir a venda ao anúncio certo.

## Páginas / Módulos

### Bloco de ação "Enviar conversão ao Meta" (editor de automações)

**Descrição:** ação nova no menu de blocos do editor, ao lado das ações que já existem.

**Componentes:**
- Item "Enviar conversão ao Meta" no menu de novo bloco, no grupo das ações.
- Painel do bloco com: tipo de evento (lista), a explicação de que o valor enviado é o
  da compra registrada no Ganho, e aviso quando a empresa ainda não ligou os eventos do
  Meta.
- Frase do bloco no desenho do fluxo (ex.: "Enviar conversão ao Meta: Compra").

**Comportamentos:**
- Adicionar o bloco a um fluxo, depois de qualquer gatilho, condição, espera ou ação.
- Escolher o tipo de evento: Compra, Lead qualificado, Lead enviado, Pedido criado,
  Início de compra (nomes do Meta: Purchase, QualifiedLead, LeadSubmitted, OrderCreated,
  InitiateCheckout).
- Salvar a automação com o bloco.
- Ver o aviso de que falta ligar os eventos do Meta, com link para a tela de WhatsApp.

**Critérios de aceite:**

#### CA-B66-01 — O bloco aparece no menu de ações · prova: automática

- **Dado** o editor de uma automação aberto
- **Quando** a pessoa abre o menu de novo bloco
- **Então** vê a ação "Enviar conversão ao Meta" e, ao escolher, o bloco entra no fluxo ligado ao bloco anterior

#### CA-B66-02 — O bloco exige o tipo de evento · prova: automática

- **Dado** um bloco "Enviar conversão ao Meta" sem tipo de evento
- **Quando** a pessoa clica em Salvar
- **Então** o bloco fica marcado como incompleto e a automação não pode ser ativada (o servidor recusa ativar, mesmo se a tela for burlada)

#### CA-B66-03 — O bloco avisa quando o Meta não está ligado · prova: automática

- **Dado** uma empresa que não ligou os eventos do Meta
- **Quando** a pessoa abre o painel do bloco
- **Então** vê o aviso "Ligue os eventos do Meta em Configurações > WhatsApp para esta ação funcionar", com link, e consegue salvar a automação mesmo assim

#### CA-B66-04 — A frase do bloco mostra o evento escolhido · prova: automática

- **Dado** um bloco com o evento "Compra"
- **Quando** a pessoa olha o fluxo
- **Então** o bloco mostra "Enviar conversão ao Meta: Compra"

### Envio da conversão (quando a automação roda)

**Descrição:** o que acontece quando uma automação ativa chega ao bloco.

**Comportamentos:**
- Enviar ao Meta o evento escolhido, com o anúncio de origem do contato e o valor.
- Registrar no histórico da automação o que aconteceu com o envio.
- Seguir o fluxo para o bloco seguinte, com envio ou sem.

**Critérios de aceite:**

#### CA-B66-05 — Contato que veio de anúncio tem a conversão enviada · prova: automática

- **Dado** uma empresa com os eventos do Meta ligados e um contato com anúncio de origem guardado
- **Quando** uma automação ativa chega ao bloco com o evento "Compra"
- **Então** o Meta recebe um evento "Compra" com o clique do anúncio daquele contato, e o histórico da automação mostra "Conversão enviada ao Meta"

#### CA-B66-06 — O valor da venda vai junto, em reais · prova: automática

- **Dado** um contato com compra nos últimos 7 dias (a registrada ou confirmada no movimento para Ganho)
- **Quando** a conversão é enviada
- **Então** o evento leva o valor dessa compra e a moeda Real (BRL); sem compra nos últimos 7 dias, o evento sai sem valor e o histórico diz "enviada sem valor"

#### CA-B66-07 — Contato que não veio de anúncio não trava o fluxo · prova: automática

- **Dado** um contato sem anúncio de origem
- **Quando** a automação chega ao bloco
- **Então** nada é enviado ao Meta, o histórico mostra "Não enviada: o contato não veio de anúncio" e o fluxo segue para o próximo bloco

#### CA-B66-08 — Empresa sem o Meta ligado não trava o fluxo · prova: automática

- **Dado** uma empresa que não ligou os eventos do Meta (ou desligou depois)
- **Quando** a automação chega ao bloco
- **Então** nada é enviado, o histórico mostra "Não enviada: os eventos do Meta não estão ligados" e o fluxo segue

#### CA-B66-09 — Recusa do Meta aparece no histórico · prova: automática

- **Dado** uma conversão que o Meta recusou (permissão retirada, conexão vencida)
- **Quando** a pessoa abre o histórico da automação
- **Então** vê "Falhou: o Meta recusou a conversão" com o motivo em português, e o fluxo seguiu para o próximo bloco

#### CA-B66-10 — A mesma venda não é contada duas vezes · prova: automática

- **Dado** uma conversão já enviada para um contato por uma execução da automação
- **Quando** o mesmo envio é tentado de novo (repetição da mesma execução)
- **Então** o Meta recebe o mesmo identificador de evento e conta uma venda só

#### CA-B66-11 — A conversão de uma empresa nunca sai pela conexão de outra · prova: automática

- **Dado** duas empresas, cada uma com os eventos do Meta ligados
- **Quando** a automação da empresa A envia uma conversão
- **Então** o evento vai para o conjunto de dados da empresa A, e nenhum dado da empresa B é lido ou enviado

#### CA-B66-12 — A conversão aparece no Gerenciador de Eventos do Meta · prova: manual

- **Dado** um número da API Oficial com os eventos ligados e um contato que chegou por anúncio de clique para o WhatsApp
- **Quando** o card dele é movido para Ganho, com o modelo ativo
- **Então** o evento "Compra" aparece no Gerenciador de Eventos do Meta, no conjunto de dados daquele número

### Registrar a compra ao mover o card para Ganho (Pipeline)

**Descrição:** hoje, mover um card para Ganho não pede nada, então o CRM não sabe de
quanto foi a venda. Com a mudança, ao mover para Ganho a pessoa registra a compra, na
mesma janela de "Registrar compra" que já existe no perfil do contato. É dessa compra
que sai o valor da conversão.

**Comportamentos:**
- Mover um card para Ganho (arrastando ou pelo painel do card) e ver a janela de registrar compra.
- Preencher e salvar a compra: o card vai para Ganho e a compra fica no contato.
- Cancelar: o card volta para a etapa em que estava.
- Confirmar uma compra recente que já existe (pedido do catálogo fechado ou compra lançada à mão), em vez de registrar de novo.

**Critérios de aceite:**

#### CA-B66-25 — Mover para Ganho abre o registro de compra · prova: automática

- **Dado** um card do funil Entrada fora do Ganho
- **Quando** a pessoa o move para Ganho
- **Então** a janela "Registrar compra" abre antes de o movimento valer

#### CA-B66-26 — Salvar a compra conclui o movimento · prova: automática

- **Dado** a janela de registrar compra aberta pelo movimento para Ganho
- **Quando** a pessoa preenche o valor e salva
- **Então** o card fica em Ganho e a compra aparece no perfil do contato, com o valor informado

#### CA-B66-27 — Cancelar desfaz o movimento · prova: automática

- **Dado** a janela de registrar compra aberta pelo movimento para Ganho
- **Quando** a pessoa cancela
- **Então** o card continua na etapa de antes e nenhuma compra é registrada

#### CA-B66-28 — A automação só roda depois da compra registrada · prova: automática

- **Dado** uma automação ativa com o gatilho "card movido para Ganho" e o bloco de conversão
- **Quando** a pessoa move o card e salva a compra de R$ 500,00
- **Então** a conversão enviada ao Meta leva R$ 500,00 (a automação não dispara antes de a compra existir)

#### CA-B66-29 — Não dá para ir a Ganho sem registrar a compra · prova: automática

- **Dado** a janela de registrar compra aberta pelo movimento para Ganho
- **Quando** a pessoa tenta salvar sem valor, ou tenta mover o card direto no servidor sem compra
- **Então** a janela pede o valor, o servidor recusa o movimento e o card continua na etapa de antes

#### CA-B66-30 — Compra que já existe não é registrada duas vezes · prova: automática

- **Dado** um contato com compra recente já registrada (pedido do catálogo fechado, ou compra lançada à mão), dentro do prazo da PER-B66-06
- **Quando** a pessoa move o card dele para Ganho
- **Então** a janela mostra essa compra com o valor e o botão "É esta venda"; ao confirmar, o card vai para Ganho, nenhuma compra nova é criada e a conversão leva o valor dessa compra

#### CA-B66-31 — Dá para registrar outra compra mesmo havendo uma recente · prova: automática

- **Dado** a janela mostrando uma compra recente do contato
- **Quando** a pessoa escolhe "Registrar outra compra" e salva
- **Então** a compra nova é criada, o card vai para Ganho e a conversão leva o valor da compra nova

### Anúncio de origem do contato (recebimento de mensagens)

**Descrição:** quando alguém clica num anúncio e manda a primeira mensagem, o Meta
informa de qual anúncio veio. O CRM passa a guardar isso no contato.

**Comportamentos:**
- Guardar o anúncio de origem quando chega mensagem vinda de anúncio.
- Atualizar o anúncio de origem quando o mesmo contato chega por um anúncio mais novo.
- Mostrar no perfil do contato que ele veio de anúncio.

**Critérios de aceite:**

#### CA-B66-13 — Mensagem vinda de anúncio guarda a origem · prova: automática

- **Dado** um número da API Oficial
- **Quando** chega uma mensagem que o Meta marca como vinda de anúncio
- **Então** o contato fica com o anúncio de origem guardado (clique, título do anúncio e data)

#### CA-B66-14 — Anúncio mais novo substitui o antigo · prova: automática

- **Dado** um contato com anúncio de origem guardado
- **Quando** ele chega de novo por outro anúncio
- **Então** o contato fica com o anúncio mais recente

#### CA-B66-15 — Mensagem comum não mexe na origem · prova: automática

- **Dado** um contato com anúncio de origem guardado
- **Quando** ele manda uma mensagem comum, sem anúncio
- **Então** o anúncio de origem continua o mesmo

#### CA-B66-16 — O perfil do contato mostra que veio de anúncio · prova: automática

- **Dado** um contato com anúncio de origem
- **Quando** a pessoa abre o perfil dele
- **Então** vê "Veio de anúncio do Meta", com o título do anúncio e a data

### Ligar os eventos do Meta (Configurações > WhatsApp)

**Descrição:** a empresa autoriza o CRM a enviar conversões pelo número da API Oficial.

**Componentes:**
- No cartão de cada número da API Oficial: estado "Eventos do Meta: ligados/desligados"
  e botão para ligar ou desligar.

**Comportamentos:**
- Ligar os eventos do Meta em um número da API Oficial (Admin).
- Desligar os eventos do Meta (Admin).
- Ver o estado atual (Admin e Gerente).

**Critérios de aceite:**

#### CA-B66-17 — Admin liga os eventos do Meta · prova: automática

- **Dado** um Admin e um número da API Oficial conectado
- **Quando** ele clica em "Ligar eventos do Meta"
- **Então** o cartão passa a mostrar "Eventos do Meta: ligados" e o bloco deixa de mostrar o aviso

#### CA-B66-18 — Falha ao ligar é explicada · prova: automática

- **Dado** um número cuja conexão não tem a permissão de eventos
- **Quando** o Admin tenta ligar
- **Então** vê a mensagem "A conexão deste número não tem permissão para eventos. Reconecte o número" e o estado continua desligado

#### CA-B66-19 — Só Admin liga e desliga · prova: automática

- **Dado** um Gerente ou Atendente
- **Quando** tenta ligar ou desligar os eventos do Meta (pela tela ou direto no servidor)
- **Então** o servidor recusa e o estado não muda

#### CA-B66-20 — Número do QR Code não oferece a opção · prova: automática

- **Dado** um número conectado por QR Code
- **Quando** a pessoa olha o cartão dele
- **Então** não há botão de eventos do Meta, e sim a frase "Conversões ao Meta funcionam só em número da API Oficial"

### Modelo "Avisar o Meta quando a venda fechar" (galeria de modelos)

**Descrição:** sexto modelo da galeria: gatilho "card movido para Ganho" no funil
Entrada, seguido do bloco "Enviar conversão ao Meta" com o evento "Compra", com
anotações que explicam o que o modelo faz e o que precisa estar ligado.

**Comportamentos:**
- Ver o modelo na galeria, com título e descrição.
- Clicar em "Usar modelo" e abrir o editor com o fluxo pronto.
- Salvar e ativar, como em qualquer modelo (usar o modelo não grava nada sozinho).

**Critérios de aceite:**

#### CA-B66-21 — O modelo aparece na galeria · prova: automática

- **Dado** a tela de automações
- **Quando** a pessoa abre a galeria de modelos
- **Então** vê o modelo "Avisar o Meta quando a venda fechar", com a descrição

#### CA-B66-22 — Usar o modelo abre o fluxo pronto, sem gravar · prova: automática

- **Dado** a galeria aberta
- **Quando** a pessoa clica em "Usar modelo"
- **Então** o editor abre com o gatilho "card movido para Ganho", o bloco "Enviar conversão ao Meta: Compra" e as anotações, e nenhuma automação nova existe até ela salvar

#### CA-B66-23 — O modelo passa na validação do editor · prova: automática

- **Dado** o modelo aberto no editor, sem nenhuma alteração
- **Quando** a pessoa clica em Salvar e ativar
- **Então** a automação é salva e ativada, sem pendência em nenhum bloco

#### CA-B66-24 — O desenho do modelo está legível · prova: manual

- **Dado** o modelo aberto no editor
- **Quando** a Marcelle olha o desenho
- **Então** aprova a posição dos blocos e o texto das anotações

## Fora de escopo

- Envio de conversão sem automação (botão no card, envio em massa, reenvio de vendas antigas).
- Conversão para Google Ads, TikTok ou qualquer outro destino.
- Conversão de número conectado por QR Code (ver SUP-B66-02).
- Conversão de contato que não veio de anúncio (ver PER-B66-02).
- Relatório de conversões por anúncio dentro do CRM; o resultado se vê no Gerenciador de Anúncios do Meta.
- Pixel de site e eventos da loja pública do catálogo.
- Escolher a moeda: sempre Real.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B66-01 | O clique do anúncio só é guardado daqui para frente: contato que chegou por anúncio antes desta mudança não tem origem e cai no caso "não veio de anúncio". | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-02 | Só número da API Oficial envia conversão. A API de conversões do Meta para WhatsApp exige a conta comercial do WhatsApp (WABA), que o número do QR Code não tem. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-03 | Empresa com mais de um número da API Oficial: a conversão sai pelo número em que o contato chegou pelo anúncio. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-04 | O envio que falha não é tentado de novo sozinho; fica no histórico como falha. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-05 | O Meta aceita o evento com o clique guardado mesmo que a venda feche semanas depois; a documentação não informa prazo de validade do clique. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-07 | Card que chega ao Ganho sem a janela (movido por outra automação, ou por pedido do catálogo): a conversão usa a compra mais recente do contato nos últimos 7 dias, se houver; sem compra, sai sem valor. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-08 | A janela de compra abre só no Ganho do funil Entrada. O Recompra e os funis criados pela empresa continuam como hoje. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-06 | A lista de eventos do bloco tem cinco opções (Compra, Lead qualificado, Lead enviado, Pedido criado, Início de compra), das catorze que o Meta aceita. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B66-01 | Como a empresa liga o CRM ao Meta? (a) Pelo próprio número da API Oficial, um clique, sem colar nada; exige pedir ao Meta a permissão de eventos (`whatsapp_business_manage_events`, com análise do app) e reconectar os números. (b) A empresa cola o código do conjunto de dados e um token gerados por ela no Gerenciador de Eventos; não depende de análise, mas é mais difícil para o cliente. A spec foi escrita com a (a). | respondida | (a): sem código e sem token, "para ele não é fácil isso". Seteads, 30/12/2026. |
| PER-B66-02 | Contato que não veio de anúncio: (a) não envia e registra no histórico (como está escrito); ou (b) envia assim mesmo, com o telefone codificado, para o Meta tentar casar com um clique dos últimos 7 dias (o Meta não garante o casamento e exige a página do Facebook da empresa). | respondida | (a) não envia e registra no histórico. Aprovada com a spec. Seteads, 30/12/2026. |
| PER-B66-03 | Qual valor vai na conversão? (a) o valor da última compra registrada no contato; (b) um valor fixo digitado no bloco; (c) as duas opções no bloco, à escolha; (d) sem valor. | respondida | Nenhuma das quatro: ao mover para Ganho a pessoa registra a compra, e o valor da conversão é o dessa compra. Valor fixo não faz sentido. Seteads, 30/12/2026. |
| PER-B66-04 | O modelo da galeria nasce com o gatilho "card movido para Ganho" só do funil Entrada, ou também do Recompra? | respondida | Só o funil Entrada. Seteads, 30/12/2026. |
| PER-B66-05 | Ao mover para Ganho, registrar a compra é obrigatório ou dá para pular? (a) dá para pular, e a conversão sai sem valor; (b) obrigatório: sem compra, o card não vai para Ganho. | respondida | (b) obrigatório: a janela abre sozinha e "não tem como ela não preencher". Seteads, 30/12/2026. |
| PER-B66-06 | Compra de até quantos dias atrás a janela oferece como "É esta venda"? Sugestão: 7 dias. | respondida | 7 dias. Seteads, 30/12/2026. |
