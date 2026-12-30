# B66-01: Guardar o anúncio de origem do contato

**Tipo:** Implementação
**Página:** Recebimento de mensagens e perfil do contato
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-conversao-ao-meta.md`

## Descrição

Guardar no contato o anúncio do Meta que abriu a conversa (clique, título e data) quando chega mensagem vinda de anúncio pela API Oficial, e mostrar isso no perfil.

## Depende de

—

## Pronto quando

Uma mensagem vinda de anúncio deixa o contato com a origem guardada, e o perfil mostra "Veio de anúncio do Meta".

## Critérios de aceite

- **CA-B66-13** (automática) — Mensagem vinda de anúncio guarda a origem. Dado um número da API Oficial, quando chega uma mensagem que o Meta marca como vinda de anúncio, então o contato fica com o anúncio de origem guardado (clique, título do anúncio e data).
- **CA-B66-14** (automática) — Anúncio mais novo substitui o antigo. Dado um contato com anúncio de origem guardado, quando ele chega de novo por outro anúncio, então o contato fica com o anúncio mais recente.
- **CA-B66-15** (automática) — Mensagem comum não mexe na origem. Dado um contato com anúncio de origem guardado, quando ele manda uma mensagem comum, sem anúncio, então o anúncio de origem continua o mesmo.
- **CA-B66-16** (automática) — O perfil do contato mostra que veio de anúncio. Dado um contato com anúncio de origem, quando a pessoa abre o perfil dele, então vê "Veio de anúncio do Meta", com o título do anúncio e a data.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B66-01 | O clique do anúncio só é guardado daqui para frente: contato que chegou por anúncio antes desta mudança não tem origem e cai no caso "não veio de anúncio". | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |
| SUP-B66-02 | Só número da API Oficial envia conversão. A API de conversões do Meta para WhatsApp exige a conta comercial do WhatsApp (WABA), que o número do QR Code não tem. | confirmada | Aprovada com a spec. Seteads, 30/12/2026. |

## Perguntas em aberto

Nenhuma.
