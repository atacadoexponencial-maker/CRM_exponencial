# B65-05: Notificação de lembrete vencido

**Tipo:** Implementação
**Página:** Sino de notificações
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-notificacoes.md`

## Descrição

Quando chega a hora de um lembrete pendente da Agenda, gravar "Lembrete para agora" no sino do dono do lembrete, uma vez só, em até 5 minutos.

## Pronto quando

Um lembrete marcado para agora aparece no sino do dono dele em até 5 minutos, e o clique abre a Agenda.

## Depende de

B65-02 (o sino e a função que grava notificação).

## Critérios de aceite

- **CA-B65-31** (automática) — O dono recebe o aviso quando chega a hora. Dado um lembrete pendente da Ana, marcado para as 15h, quando passam das 15h, então a Ana recebe "Lembrete para agora" com o texto do lembrete e o nome do contato, em até 5 minutos.
- **CA-B65-32** (automática) — Cada lembrete avisa uma vez só. Dado um lembrete que já gerou notificação, quando o tempo continua passando e ele segue pendente, então nenhuma notificação nova é gravada para ele.
- **CA-B65-33** (automática) — Lembrete resolvido antes da hora não avisa. Dado um lembrete concluído ou apagado às 14h, marcado para as 15h, quando passam das 15h, então nenhuma notificação é gravada.
- **CA-B65-34** (automática) — O aviso leva à Agenda. Dado uma notificação de lembrete, quando a pessoa clica nela, então abre a Agenda.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-09 | O aviso do lembrete pode chegar com até 5 minutos de atraso em relação à hora marcada. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-03 | O que entra no sino na primeira versão? | respondida | Seteads, 27/12/2026: pedido novo, número desconectado ou banido e lembrete da Agenda vencendo. Mensagem nova fica fora, só no contador do Chat. |
| PER-B65-04 | Lembrete vencido avisa só o dono do lembrete, ou também o Gerente e o Admin? A spec está escrita com "só o dono", para o sino da gestão não encher com os lembretes de todos os vendedores. | respondida | Só o dono. O Seteads viu a pergunta em 27/12/2026, não escolheu e mandou implementar; vale o que a spec já dizia, e ele pode mudar depois. |

## Cenários

### Happy Path
1. A Ana tem um lembrete pendente para as 15h.
2. O relógio das automações (o gateway chama `/api/automacoes/relogio` a cada 15
   segundos) procura os lembretes pendentes que venceram e ainda não avisaram.
3. Passou das 15h: o relógio marca o lembrete como avisado e grava "Lembrete para agora"
   no sino da Ana, com o texto do lembrete e o nome do contato. O clique abre a Agenda.

### Edge Cases
- O lembrete que já avisou não avisa de novo, mesmo seguindo pendente.
- Duas chamadas juntas do relógio: só uma reserva o lembrete e avisa.
- Lembrete adiado (hora nova depois da marca) avisa de novo na hora nova.
- Lembrete concluído ou apagado antes da hora não avisa.
- Lembrete vencido há mais de um dia não avisa, para a primeira rodada do relógio não
  despejar avisos velhos.
- Dono desativado ou contato na lixeira: o lembrete fica marcado e ninguém é avisado.
- Na prévia da Vercel o relógio do gateway não roda, então este aviso só aparece na
  produção (ou chamando a função direto, como o teste faz).

### Cenário de Erro
- Se o aviso dos lembretes falhar, o relógio responde normalmente e as esperas das
  automações seguem. O aviso roda depois da resposta.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B65-31 | automática | `src/test/b65-05-lembrete-vencido.integration.test.ts` e `src/test/automacoes-relogio.test.ts` | antes das 15h nada; passou das 15h, a Ana recebe "Lembrete para agora" com o texto e o nome do contato, e mais ninguém; o relógio chama o aviso a cada chamada assinada |
| CA-B65-32 | automática | `src/test/b65-05-lembrete-vencido.integration.test.ts` | com o lembrete ainda pendente e o tempo passando, continua uma notificação só |
| CA-B65-33 | automática | `src/test/b65-05-lembrete-vencido.integration.test.ts` | o concluído e o apagado antes da hora não geram notificação; o pendente ao lado gera |
| CA-B65-34 | automática | `src/test/b65-05-lembrete-vencido.integration.test.ts` | o link da notificação é `/agenda` |

## Banco de Dados

Na migration da série (`supabase/migrations/20261227000001_notificacoes.sql`, já no branch):

- Tabela: `reminders`
  - `notificado_em` (timestamptz, pode ser nulo) — quando o lembrete avisou no sino

## Arquivos

- **Criar:** `src/lib/notificacoes/lembretes.ts` — procura, reserva e avisa os lembretes vencidos
- **Criar:** `src/test/b65-05-lembrete-vencido.integration.test.ts` — lembretes de verdade no banco de teste
- **Modificar:** `src/app/api/automacoes/relogio/route.ts` — o relógio chama o aviso dos lembretes, depois da resposta
- **Modificar:** `src/test/automacoes-relogio.test.ts` — o aviso entra no relógio e não o derruba

Reuso: o relógio da B28-02 (rota assinada pelo gateway), `gravarNotificacoes` e
`usuariosAtivosDaEmpresa` (B65-02).

## Checklist

- [x] Procura dos lembretes vencidos com reserva, para avisar uma vez só
- [x] Chamada no relógio, depois da resposta
- [x] Testes da tabela Prova escritos e passando
- [x] Teste do relógio atualizado
- [x] `npx tsc --noEmit` e lint limpos
