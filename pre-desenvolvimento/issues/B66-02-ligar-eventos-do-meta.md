# B66-02: Ligar os eventos do Meta no número da API Oficial

**Tipo:** Implementação
**Página:** Configurações > WhatsApp
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-conversao-ao-meta.md`

## Descrição

O Admin liga e desliga os eventos do Meta no cartão de cada número da API Oficial; o CRM passa a ter o conjunto de dados daquele número para enviar conversões.

## Depende de

—

## Pronto quando

O cartão do número mostra "Eventos do Meta: ligados/desligados", com o botão para o Admin e a frase explicativa no número do QR Code.

## Critérios de aceite

- **CA-B66-17** (automática) — Admin liga os eventos do Meta. Dado um Admin e um número da API Oficial conectado, quando ele clica em "Ligar eventos do Meta", então o cartão passa a mostrar "Eventos do Meta: ligados" e o bloco deixa de mostrar o aviso.
- **CA-B66-18** (automática) — Falha ao ligar é explicada. Dado um número cuja conexão não tem a permissão de eventos, quando o Admin tenta ligar, então vê a mensagem "A conexão deste número não tem permissão para eventos. Reconecte o número" e o estado continua desligado.
- **CA-B66-19** (automática) — Só Admin liga e desliga. Dado um Gerente ou Atendente, quando tenta ligar ou desligar os eventos do Meta (pela tela ou direto no servidor), então o servidor recusa e o estado não muda.
- **CA-B66-20** (automática) — Número do QR Code não oferece a opção. Dado um número conectado por QR Code, quando a pessoa olha o cartão dele, então não há botão de eventos do Meta, e sim a frase "Conversões ao Meta funcionam só em número da API Oficial".

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B66-02 | Só número da API Oficial envia conversão. A API de conversões do Meta para WhatsApp exige a conta comercial do WhatsApp (WABA), que o número do QR Code não tem. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B66-01 | Como a empresa liga o CRM ao Meta? (a) Pelo próprio número da API Oficial, um clique, sem colar nada; exige pedir ao Meta a permissão de eventos (`whatsapp_business_manage_events`, com análise do app) e reconectar os números. (b) A empresa cola o código do conjunto de dados e um token gerados por ela no Gerenciador de Eventos; não depende de análise, mas é mais difícil para o cliente. A spec foi escrita com a (a). | respondida | (a): sem código e sem token, "para ele não é fácil isso". Seteads, 30/12/2026. |
