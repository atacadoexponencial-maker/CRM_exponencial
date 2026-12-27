# B65-04: Notificação de número desconectado ou banido

**Tipo:** Implementação
**Página:** Sino de notificações
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-notificacoes.md`

## Descrição

Quando um número de WhatsApp da empresa é desconectado ou banido, gravar o aviso no sino dos Admins e dos Gerentes, uma vez por problema.

## Pronto quando

Um número que cai aparece no sino do Admin e do Gerente, com o telefone, e o clique abre a tela de WhatsApp das configurações.

## Depende de

B65-02 (o sino e a função que grava notificação).

## Critérios de aceite

- **CA-B65-27** (automática) — Número desconectado avisa Admin e Gerente. Dado uma empresa com um número conectado, quando o número é desconectado, então os Admins e os Gerentes recebem "Número desconectado" com o telefone, e os atendentes não recebem.
- **CA-B65-28** (automática) — Número banido avisa Admin e Gerente. Dado uma empresa com um número conectado, quando o número é banido, então os Admins e os Gerentes recebem "Número banido" com o telefone.
- **CA-B65-29** (automática) — O mesmo problema não avisa duas vezes. Dado um número já avisado como desconectado, ainda sem reconectar, quando o mesmo aviso de desconexão chega de novo, então nenhuma notificação nova é gravada.
- **CA-B65-30** (automática) — O aviso leva à tela do número. Dado uma notificação de número desconectado, quando o Admin clica nela, então abre a tela de WhatsApp das configurações.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-03 | Número desconectado ou banido avisa só Admin e Gerente. O atendente não recebe, porque não pode reconectar. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-01 | Quem recebe o que no sino e no contador? | respondida | Seteads, 27/12/2026: vendedor recebe só o que é dele; Gerente e Admin recebem tudo. |
| PER-B65-03 | O que entra no sino na primeira versão? | respondida | Seteads, 27/12/2026: pedido novo, número desconectado ou banido e lembrete da Agenda vencendo. Mensagem nova fica fora, só no contador do Chat. |

## Cenários

### Happy Path
1. O estado do número muda para desconectado ou banido (evento do gateway, ou desconexão
   pelo celular). A central de alertas abre o alerta do número, como já fazia.
2. Se o alerta acabou de nascer, o servidor grava "Número desconectado" ou "Número
   banido", com o telefone, para os Admins e os Gerentes ativos.
3. O sino deles mostra o aviso na hora. O clique do Admin abre a tela de WhatsApp das
   configurações.

### Edge Cases
- O mesmo evento reentregue, com o alerta ainda aberto, não avisa de novo.
- O número reconectou e caiu outra vez: é outro problema, e avisa de novo.
- Desconectado e depois banido são dois avisos.
- Só o Admin abre a tela de WhatsApp das configurações. O aviso do Gerente leva à
  central de alertas, que mostra o mesmo número.
- Atendente e usuário de outra empresa não recebem.

### Cenário de Erro
- Se gravar o aviso falhar, o alerta da central e o tratamento do evento seguem
  normalmente. O aviso nunca derruba quem chamou.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B65-27 | automática | `src/test/b65-04-numero-desconectado.integration.test.ts` | os dois Admins e o Gerente recebem "Número desconectado" com o telefone; a atendente, ativa, tem o sino vazio |
| CA-B65-28 | automática | `src/test/b65-04-numero-desconectado.integration.test.ts` | os Admins e o Gerente recebem "Número banido" com o telefone |
| CA-B65-29 | automática | `src/test/b65-04-numero-desconectado.integration.test.ts` | com o alerta ainda aberto, o mesmo aviso chegando de novo não grava notificação nem avisa o sino |
| CA-B65-30 | automática | `src/test/b65-04-numero-desconectado.integration.test.ts` | o aviso do Admin leva a `/configuracoes/whatsapp` |

## Arquivos

- **Criar:** `src/lib/notificacoes/numero.ts` — grava o aviso do número para a gestão
- **Criar:** `src/test/b65-04-numero-desconectado.integration.test.ts` — mudanças de estado no banco de teste
- **Modificar:** `src/lib/whatsapp/alertas-de-numero.ts` — o alerta de desconectado ou banido que nasce avisa o sino

Reuso: `refletirEstadoNaCentral` e `abrirAlertaDeNumero` (já dizem se o alerta é novo),
`gravarNotificacoes` e `usuariosAtivosDaEmpresa` (B65-02).

## Checklist

- [x] Aviso do número para Admins e Gerentes, uma vez por problema
- [x] Ligado ao alerta da central, sem mudar o que ela já fazia
- [x] Testes da tabela Prova escritos e passando
- [x] Testes que já mexem no estado do número rodados
- [x] `npx tsc --noEmit` e lint limpos
