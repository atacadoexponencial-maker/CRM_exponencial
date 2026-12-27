# B65-02: Sino de notificações com lista

**Tipo:** Implementação
**Página:** Menu do CRM
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-notificacoes.md`

## Descrição

Criar o sino no alto do menu, com contador de novas, lista das 30 mais recentes, destaque de não lida, "Marcar todas como lidas" e chegada na hora. Cada pessoa só lê e só marca as próprias notificações. Esta issue cria o lugar onde as notificações ficam guardadas e a função de servidor que as outras issues usam para gravar uma notificação para uma lista de pessoas.

## Pronto quando

Uma notificação gravada para a pessoa aparece no sino na hora, com o contador; ela abre a lista, clica e vai para o item; outra pessoa não vê nem marca essa notificação.

## Depende de

Nenhuma.

## Critérios de aceite

- **CA-B65-11** (automática) — O sino aparece para todos os cargos. Dado um usuário logado, Admin, Gerente ou Atendente, quando ele abre qualquer tela do CRM, então o sino aparece no alto do menu.
- **CA-B65-12** (automática) — O sino mostra quantas notificações são novas. Dado um usuário com 2 notificações que chegaram depois da última vez que ele abriu o sino, quando ele abre qualquer tela, então aparece "2" no sino.
- **CA-B65-13** (automática) — Abrir o sino mostra a lista e zera o contador. Dado um usuário com "2" no sino, quando ele clica no sino, então a lista abre com as duas notificações em destaque no alto, e o número do sino some.
- **CA-B65-14** (automática) — Clicar na notificação leva ao item e tira o destaque. Dado a lista aberta com uma notificação de pedido novo em destaque, quando o usuário clica nela, então ele vai para o pedido, e ao abrir o sino de novo a linha está sem destaque.
- **CA-B65-15** (automática) — "Marcar todas como lidas" tira o destaque de todas. Dado a lista aberta com 3 notificações em destaque, quando o usuário clica em "Marcar todas como lidas", então nenhuma linha fica em destaque, e continua assim depois de recarregar.
- **CA-B65-16** (automática) — Sem notificação, a lista diz que está vazia. Dado um usuário que nunca recebeu notificação, quando ele abre o sino, então aparece "Nenhuma notificação por aqui.".
- **CA-B65-17** (automática) — A notificação chega na hora. Dado um usuário no Dashboard, com o sino sem número, quando nasce uma notificação para ele, então aparece "1" no sino sem recarregar a página.
- **CA-B65-18** (automática) — A lista mostra as 30 mais recentes. Dado um usuário com 35 notificações, quando ele abre o sino, então aparecem 30 linhas, da mais nova para a mais antiga.
- **CA-B65-19** (automática) — Ninguém lê a notificação de outra pessoa. Dado uma notificação gravada para a atendente Ana (confirmado antes que ela existe), quando o atendente Bruno, da mesma empresa, abre o sino, e um usuário de outra empresa abre o dele, então nenhum dos dois vê a notificação da Ana.
- **CA-B65-20** (automática) — Uma pessoa não marca como lida a notificação de outra. Dado uma notificação da Ana em destaque, quando o Bruno tenta marcá-la como lida, então a ação é recusada e a notificação continua em destaque para a Ana.
- **CA-B65-21** (manual) — O sino no celular e no computador. Dado o CRM aberto no computador e no celular, quando a Marcelle ou o Seteads olham o sino, o contador e a lista aberta, então aprovam o lugar e o desenho nos dois tamanhos.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B65-01 | No computador não existe barra de cima (saiu na B36-03), então o sino fica no alto do menu lateral, ao lado da logo. No celular, na barra de cima. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-02 | "Gerente recebe tudo" segue a tela de Permissões (B63): se o Admin limitou o que o Gerente ou o Atendente veem, a pessoa só é avisada e só conta o que ela pode ver. Ninguém recebe aviso de conversa que não consegue abrir. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |
| SUP-B65-05 | O sino mostra as 30 notificações mais recentes, e as com mais de 30 dias são apagadas sozinhas. | confirmada | Seteads, 27/12/2026: viu a lista de suposições e mandou implementar. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B65-01 | Quem recebe o que no sino e no contador? | respondida | Seteads, 27/12/2026: vendedor recebe só o que é dele; Gerente e Admin recebem tudo. |

## Cenários

### Happy Path
1. O servidor grava uma notificação para a Ana (`gravarNotificacoes`) e avisa o tópico
   pessoal dela no tempo real.
2. O sino da Ana, em qualquer tela, pergunta ao servidor quantas são novas e mostra o
   número.
3. Ela clica no sino. A lista abre com as 30 mais recentes, as não lidas em destaque, e
   o número some (o servidor grava a hora em que ela abriu).
4. Ela clica numa linha: vai para o item, e a notificação fica lida. "Marcar todas como
   lidas" tira o destaque de todas.

### Edge Cases
- Com a lista aberta, a notificação que chega faz a lista ser relida e aparece no alto.
- A mesma origem (mesma `chave`) não avisa a mesma pessoa duas vezes.
- Notificação com mais de 30 dias sai do sino e é apagada na gravação seguinte.
- Sem notificação, a lista mostra "Nenhuma notificação por aqui."
- No menu recolhido, o sino fica abaixo do botão de expandir. No celular, na barra de
  cima. O menu que abre no celular não repete o sino.

### Cenário de Erro
- Se a lista não carregar, o sino mostra "Não foi possível carregar as notificações."
- Se "Marcar todas como lidas" falhar, o destaque volta e a tela avisa.
- Marcar como lida a notificação de outra pessoa devolve "Notificação não encontrada."
  e nada muda.
- Se gravar ou transmitir falhar, quem chamou (pedido, evento do número, relógio)
  segue normalmente.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B65-11 | automática | `src/test/b65-02-sino.test.tsx` | o sino aparece no alto do menu para Admin, Gerente e Atendente, também com o menu recolhido |
| CA-B65-12 | automática | `src/test/b65-02-sino.test.tsx` e `src/test/b65-02-sino.integration.test.ts` | o sino mostra "2"; no banco, o número conta só o que chegou depois de a pessoa abrir o sino |
| CA-B65-13 | automática | `src/test/b65-02-sino.test.tsx` e `src/test/b65-02-sino.integration.test.ts` | a lista abre com as duas em destaque no alto e o número some; no banco, continua zerado |
| CA-B65-14 | automática | `src/test/b65-02-sino.test.tsx` e `src/test/b65-02-sino.integration.test.ts` | o clique leva ao pedido e, ao abrir de novo, a linha está sem destaque; no banco, só aquela fica lida |
| CA-B65-15 | automática | `src/test/b65-02-sino.test.tsx` e `src/test/b65-02-sino.integration.test.ts` | nenhuma linha fica em destaque; no banco, todas as da pessoa ficam lidas e as de outra pessoa não |
| CA-B65-16 | automática | `src/test/b65-02-sino.test.tsx` e `src/test/b65-02-sino.integration.test.ts` | aparece "Nenhuma notificação por aqui." |
| CA-B65-17 | automática | `src/test/b65-02-sino.test.tsx`, `src/test/b65-01-canais-de-avisos.test.ts` e `src/test/b65-02-sino.integration.test.ts` | aparece "1" no sino sem recarregar; o aviso chega pelo tópico pessoal; o servidor avisa só quem recebeu |
| CA-B65-18 | automática | `src/test/b65-02-sino.integration.test.ts` e `src/test/b65-02-sino.test.tsx` | com 35 no banco, o servidor entrega 30, da mais nova para a mais antiga, e a lista mostra as 30 nessa ordem |
| CA-B65-19 | automática | `src/test/b65-02-sino.integration.test.ts` | a notificação da Ana existe, e o Bruno e o usuário de outra empresa não a veem, nem pedindo pelo id |
| CA-B65-20 | automática | `src/test/b65-02-sino.integration.test.ts` | o Bruno recebe "Notificação não encontrada." e a notificação da Ana continua não lida |
| CA-B65-21 | manual | roteiro abaixo | a Marcelle ou o Seteads aprovam o lugar e o desenho no computador e no celular |

### Roteiro manual — CA-B65-21
1. Abra a prévia no computador, entre com a conta da empresa `[TESTE] Automações B11` e
   olhe o alto do menu lateral: o sino fica ao lado da logo.
2. Recolha o menu: o sino fica abaixo do botão de expandir.
3. Clique no sino e veja a lista (com e sem notificações).
4. Abra a mesma prévia no celular: o sino fica na barra de cima, ao lado do botão de
   menu. Clique e veja a lista caber na tela.
5. Diga se aprova o lugar e o desenho nos dois tamanhos.

## Banco de Dados

A migration `supabase/migrations/20261227000001_notificacoes.sql` vale para a série
inteira e já está no branch (commit 88e42e0). Aplicada no banco de teste em 27/12/2026.

- Tabela nova: `notifications`
  - `id` (uuid), `workspace_id` (uuid), `user_id` (uuid) — quem recebe
  - `tipo` (text) — `pedido_novo`, `numero_desconectado`, `numero_banido` ou `lembrete_vencido`
  - `titulo` (text), `detalhe` (text), `link` (text) — o que a linha mostra e para onde leva
  - `chave` (text) — a origem; única com `user_id`
  - `created_at` (timestamptz), `read_at` (timestamptz, pode ser nulo)
  - RLS: cada um lê as dele e só grava `read_at` das dele; inserir, só o servidor
- Tabela: `profiles`
  - `notificacoes_vistas_em` (timestamptz) — última vez que a pessoa abriu o sino

## Arquivos

- **Criar:** `src/lib/notificacoes/tipos.ts` — tipos da notificação, limites e "há quanto tempo"
- **Criar:** `src/lib/notificacoes/index.ts` — gravar, listar, contar as novas e marcar como lida
- **Criar:** `src/components/shared/sino-de-notificacoes.tsx` — o sino e a lista
- **Criar:** `src/test/b65-02-sino.test.tsx` — testes de tela do sino
- **Criar:** `src/test/b65-02-sino.integration.test.ts` — o sino no banco de teste
- **Modificar:** `src/lib/whatsapp/realtime.ts` — `transmitirNotificacao`, no tópico pessoal
- **Modificar:** `src/lib/avisos/canais.ts` — todo mundo ouve o tópico pessoal, pelas notificações
- **Modificar:** `src/app/(auth)/actions.ts` — ações do sino
- **Modificar:** `src/components/shared/avisos-em-tempo-real.tsx` — número do sino e chegada na hora
- **Modificar:** `src/components/shared/sidebar-nav.tsx` — o sino no alto do menu e na barra do celular
- **Modificar:** `src/app/(auth)/layout.tsx` — número inicial do sino
- **Modificar:** `src/test/b65-01-canais-de-avisos.test.ts` — o tópico pessoal e a notificação
- **Modificar:** `src/test/b65-01-contador-do-chat.test.tsx` — as ações simuladas ganham as do sino

Reuso: `enviarAoRealtime` e o tópico `usuario:<id>` (`src/lib/whatsapp/realtime.ts`), o
provedor e a conexão da B65-01, o `Popover` do Base UI e as cores de aviso do menu.

`src/integrations/supabase/types.ts` não foi regenerado: as consultas novas passam por um
cliente sem os tipos gerados (`semTipos`, em `src/lib/notificacoes/index.ts`).

## Checklist

- [x] Migration aplicada no banco de teste
- [x] Biblioteca das notificações no servidor e transmissão no tópico pessoal
- [x] Ações do sino
- [x] Sino no menu do computador e na barra do celular
- [x] Testes da tabela Prova escritos e passando
- [x] Testes que renderizam o menu e o layout rodados
- [x] `npx tsc --noEmit` e lint limpos

## Testes manuais

| Critério | Conferido por | Dia |
|---|---|---|
| CA-B65-21 | Seteads | 27/12/2026 |
