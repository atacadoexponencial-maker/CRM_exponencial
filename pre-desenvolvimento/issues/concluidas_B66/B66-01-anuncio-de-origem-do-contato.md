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

## Cenários

### Happy Path
1. A pessoa clica num anúncio de clique para o WhatsApp e manda a primeira mensagem
   para um número da API Oficial.
2. A Meta entrega a mensagem com o `referral` (clique, título do anúncio).
3. O webhook grava a mensagem como hoje e guarda no contato o clique, o título, a
   data da mensagem e o número por onde ela chegou.
4. O perfil do contato mostra "Veio de anúncio do Meta: <título> · <data>".

### Edge Cases
- Contato que chega por outro anúncio depois: fica o mais recente.
- Mensagem comum, sem `referral`: a origem guardada não muda.
- Mensagem de anúncio antigo entregue atrasada pela Meta: não passa por cima do mais novo.
- Número de outra empresa como origem: o banco recusa (trigger de mesma empresa).
- `referral` sem clique (`ctwa_clid`): não há o que devolver ao Meta, nada é guardado.
- Anúncio sem título: o perfil mostra só "Veio de anúncio do Meta · <data>".
- Reentrega da mesma mensagem pela Meta: o webhook já ignora (B22-45), a origem não muda.
- Número do QR Code (gateway): fora desta issue (SUP-B66-02).

### Cenário de Erro
- Se gravar a origem falhar, a mensagem é gravada mesmo assim: a origem nunca derruba
  o recebimento.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B66-13 | automática | `src/test/b66-01-anuncio-de-origem.integration.test.ts` | depois da mensagem com anúncio, o contato tem o clique, o título, a data da mensagem e o número por onde chegou |
| CA-B66-14 | automática | `src/test/b66-01-anuncio-de-origem.integration.test.ts` | o segundo anúncio substitui o clique, o título e a data do primeiro |
| CA-B66-15 | automática | `src/test/b66-01-anuncio-de-origem.integration.test.ts` | a origem existe antes e continua igual depois de uma mensagem comum |
| CA-B66-16 | automática | `src/test/b66-01-anuncio-no-perfil.test.tsx` e `src/test/b66-01-anuncio-no-perfil.integration.test.ts` | o servidor entrega o título e a data no fuso da empresa, sem o clique; a tela mostra "Veio de anúncio do Meta" com os dois; sem origem, não mostra |

## Banco de Dados

- Tabela: `contacts`
  - `anuncio_clique` (text) — clique do anúncio (`ctwa_clid`) da conversa mais recente vinda de anúncio
  - `anuncio_titulo` (text) — título do anúncio, como a Meta mandou
  - `anuncio_em` (timestamptz) — quando chegou a mensagem vinda do anúncio
  - `anuncio_connection_id` (uuid → `whatsapp_connections`) — número em que o contato chegou pelo anúncio

## Arquivos

- **Criar:** `supabase/migrations/20261230000001_anuncio_de_origem.sql` — as quatro colunas em `contacts`
- **Criar:** `src/lib/whatsapp/anuncio-de-origem.ts` — lê o `referral` da mensagem e grava a origem no contato
- **Criar:** `src/test/b66-01-anuncio-de-origem.integration.test.ts` — webhook de verdade no banco de teste
- **Criar:** `src/test/b66-01-anuncio-no-perfil.test.tsx` — a linha no perfil do contato
- **Criar:** `src/test/b66-01-anuncio-no-perfil.integration.test.ts` — o que a action do perfil entrega, no banco de teste
- **Modificar:** `src/lib/whatsapp/mensagem-meta.ts` — o campo `referral` no tipo da mensagem
- **Modificar:** `src/app/api/webhooks/whatsapp/route.ts` — guarda a origem depois de achar ou criar o contato
- **Modificar:** `src/app/(auth)/contatos/actions.ts` — o perfil carrega o título e a data do anúncio (o clique não sai do servidor)
- **Modificar:** `src/app/(auth)/contatos/tipos-contato.ts` — `anuncioDeOrigem` no tipo do perfil
- **Modificar:** `src/app/(auth)/contatos/[id]/components/perfil-contato.tsx` — a linha "Veio de anúncio do Meta"

Reuso: o webhook da Meta e o `MensagemMeta` (B22-23), `formatarData` com o fuso da empresa (B48-14).

## Checklist

- [x] Migration criada e aplicada no banco de teste
- [x] Leitura do `referral` e gravação da origem no webhook
- [x] Linha no perfil do contato
- [x] Testes da tabela Prova escritos e passando
- [x] Testes que renderizam o perfil e os do webhook rodados
- [x] `npx tsc --noEmit` e lint limpos
