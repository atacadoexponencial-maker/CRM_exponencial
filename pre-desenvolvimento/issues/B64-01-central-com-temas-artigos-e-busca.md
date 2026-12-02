# B64-01: Central de ajuda com temas, artigos e busca

**Tipo:** Implementação
**Página:** Central de ajuda (menu, página inicial e página do artigo)
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-central-de-ajuda.md`

## Descrição

Criar a central de ajuda dentro do CRM: o link "Central de ajuda" no pé do menu, a página inicial com os quatro temas e a busca por palavra, e a página do artigo com os onze artigos escritos em passos curtos. Os prints ficam para a B64-02.

## Pronto quando

Um usuário logado clica em "Central de ajuda" no menu, vê os temas, busca por uma palavra, abre um artigo, lê o passo a passo e vai para outro artigo do mesmo tema ou volta à central.

## Critérios de aceite

- **CA-B64-01** (automática) — O menu tem o link "Central de ajuda" para todos os cargos. Dado um usuário logado, com cargo Admin, Gerente ou Atendente, quando ele olha o menu do CRM, então vê o item "Central de ajuda", e o link dele leva à página inicial da central.
- **CA-B64-02** (automática) — Com o menu recolhido, o item continua lá, só com o ícone. Dado o menu lateral recolhido, quando o usuário olha o pé do menu, então vê o ícone da central de ajuda, que tem o nome "Central de ajuda" e leva à página inicial da central.
- **CA-B64-03** (automática) — Dentro da central, o item do menu fica destacado. Dado um usuário na página inicial da central ou em um artigo, quando ele olha o menu, então o item "Central de ajuda" aparece marcado como a página atual.
- **CA-B64-04** (automática) — A página inicial mostra todos os temas com os artigos. Dado um usuário logado na página inicial da central, quando a página carrega, então ele vê os quatro temas da tabela, cada um com a descrição e com o título e o resumo de cada artigo, e cada título é um link para o artigo.
- **CA-B64-05** (automática) — A busca mostra só os artigos que têm a palavra. Dado a página inicial da central, quando o usuário digita "etiqueta" no campo de busca, então a lista mostra o artigo "Como usar etiquetas" e deixa de mostrar os artigos que não têm essa palavra no título, no resumo nem no corpo.
- **CA-B64-06** (automática) — A busca não liga para acento nem para maiúscula. Dado a página inicial da central, quando o usuário digita "AUDIO", então a lista mostra o artigo "Como enviar foto, áudio e arquivo".
- **CA-B64-07** (automática) — Busca sem resultado avisa e deixa limpar. Dado a página inicial da central, quando o usuário digita um texto que não existe em nenhum artigo, então a página mostra "Nenhum artigo encontrado" com o texto buscado e um botão "Limpar busca"; ao clicar nele, o campo esvazia e todos os temas voltam.
- **CA-B64-08** (automática) — O artigo mostra título, abertura, passos e caminho de volta. Dado um usuário logado, quando ele abre o artigo "Como responder uma conversa", então vê o título, a frase de abertura, os passos numerados e o caminho "Central de ajuda › Atendimento no WhatsApp (Chat)", em que "Central de ajuda" leva à página inicial da central.
- **CA-B64-09** (automática) — O artigo lista os outros artigos do mesmo tema. Dado o artigo "Como responder uma conversa" aberto, quando o usuário chega ao fim do texto, então vê os links dos outros três artigos do tema Chat, não vê link para o próprio artigo, e vê o link "Voltar para a central de ajuda".
- **CA-B64-10** (automática) — Endereço de artigo que não existe mostra "não encontrado". Dado um usuário logado, quando ele abre o endereço de um artigo que não existe, então a página avisa que o artigo não foi encontrado, em vez de abrir um artigo vazio.
- **CA-B64-11** (automática) — Sem login, a central leva ao login. Dado alguém que não está logado, quando abre o endereço da central ou de um artigo, então é levado à tela de login.
- **CA-B64-12** (automática) — Todo artigo da primeira versão está completo. Dado os onze artigos da tabela de temas, quando cada um é conferido, então todos têm título, resumo, frase de abertura e ao menos três passos; nenhum endereço de artigo se repete; e todo artigo pertence a um tema que existe.
- **CA-B64-13** (manual) — Os textos estão fáceis de ler e batem com as telas do CRM. Dado a prévia da Vercel com a central aberta, quando o Seteads lê os artigos, então aprova a linguagem e confirma que os passos descrevem as telas como elas são (ou aponta o que corrigir).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B64-01 | A central fica dentro do CRM, só para quem está logado, e todos os cargos veem os mesmos artigos. | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-02 | A primeira versão tem os quatro temas e os onze artigos da tabela (Primeiros passos, Chat, Pipeline e Contatos). | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-03 | O link fica no pé do menu lateral, acima do nome do usuário, com ícone de interrogação e o texto "Central de ajuda". | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-04 | Os artigos são escritos junto com o código do CRM (alternativa C); para mudar um texto, pede-se a mudança, como em qualquer tela. | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-05 | Os textos dos artigos são escritos a partir das telas como estão hoje no código; o Seteads revisa a linguagem e os passos na prévia (CA-B64-13). | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-06 | A busca é simples: procura a palavra digitada no título, no resumo e no corpo dos artigos, sem ordenar por relevância. | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |

## Perguntas em aberto

Nenhuma.

## Cenários

### Happy Path
1. O usuário logado (qualquer cargo) vê "Central de ajuda" no pé do menu lateral, acima do nome dele, e clica.
2. Abre `/ajuda`: título, frase de apoio, campo "Buscar na ajuda" e os quatro temas, cada um com a descrição e os artigos (título e resumo).
3. Ele digita "etiqueta": ficam só os artigos que têm a palavra, dentro do tema deles. Apaga o texto e todos voltam.
4. Clica em "Como responder uma conversa": abre `/ajuda/responder-conversa`, com o caminho "Central de ajuda › Atendimento no WhatsApp (Chat)", o título, a frase de abertura e os passos numerados.
5. No fim, vê "Outros artigos deste tema" e "Voltar para a central de ajuda".

### Edge Cases
- Menu recolhido: fica só o ícone, com o nome "Central de ajuda" no `title` e no `aria-label`.
- Celular: o item aparece no pé do menu que abre pelo botão de menu, e o menu fecha ao clicar.
- Busca com maiúscula ou sem acento ("AUDIO") acha o artigo com "áudio".
- Busca só com espaços conta como busca vazia: todos os temas aparecem.
- Tema sem nenhum artigo na busca some da lista; os outros continuam.
- Dentro de um artigo (`/ajuda/...`), o item do menu continua marcado como a página atual.

### Cenário de Erro
- Busca sem resultado: "Nenhum artigo encontrado para "[texto]"." e o botão "Limpar busca".
- Endereço de artigo que não existe (`/ajuda/nao-existe`): "Artigo não encontrado", com o link de volta para a central.
- Sem login: o porteiro (`src/middleware.ts`, sem mudança) leva ao `/login`.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B64-01 | automática | `src/test/central-de-ajuda.test.tsx` | para Admin, Gerente e Atendente, o menu tem o link "Central de ajuda" que leva a `/ajuda` |
| CA-B64-02 | automática | `src/test/central-de-ajuda.test.tsx` | com o menu recolhido, o link continua, com o nome "Central de ajuda" e o destino `/ajuda` |
| CA-B64-03 | automática | `src/test/central-de-ajuda.test.tsx` | em `/ajuda` e em `/ajuda/responder-conversa`, o link está marcado como página atual |
| CA-B64-04 | automática | `src/test/central-de-ajuda.test.tsx` | os quatro temas, com descrição, e o título e o resumo dos onze artigos, cada título com link para o artigo |
| CA-B64-05 | automática | `src/test/central-de-ajuda.test.tsx` | "etiqueta" mostra "Como usar etiquetas" e esconde os artigos sem a palavra |
| CA-B64-06 | automática | `src/test/central-de-ajuda.test.tsx` | "AUDIO" mostra "Como enviar foto, áudio e arquivo" |
| CA-B64-07 | automática | `src/test/central-de-ajuda.test.tsx` | texto que não existe mostra o aviso com o texto e "Limpar busca"; o clique esvazia o campo e devolve os temas |
| CA-B64-08 | automática | `src/test/central-de-ajuda.test.tsx` | o artigo mostra título, abertura, passos numerados e o caminho com link para `/ajuda` |
| CA-B64-09 | automática | `src/test/central-de-ajuda.test.tsx` | os outros três artigos do tema Chat, sem o próprio, e o link de volta |
| CA-B64-10 | automática | `src/test/central-de-ajuda.test.tsx` | endereço desconhecido cai no "não encontrado", que avisa e tem o link para a central |
| CA-B64-11 | automática | `src/test/central-de-ajuda-login.test.ts` | sem sessão, `/ajuda` e `/ajuda/responder-conversa` redirecionam para `/login` |
| CA-B64-12 | automática | `src/test/central-de-ajuda.test.tsx` | onze artigos completos, endereços únicos, todos em tema que existe |
| CA-B64-13 | manual | roteiro abaixo | o Seteads aprova a linguagem e confirma que os passos batem com as telas |

### Roteiro manual — CA-B64-13
1. Abra o link de prévia da Vercel do pull request e entre com a empresa "[TESTE] Automações B11" (banco de teste).
2. Clique em "Central de ajuda", no pé do menu.
3. Leia cada um dos onze artigos. Em cada um, confira com a tela do CRM se os nomes dos botões e a ordem dos passos estão certos, e se a linguagem está fácil.
4. Anote o que precisa mudar; o que estiver certo, aprove.

## Arquivos

- **Criar:** `src/lib/ajuda/conteudo.ts` — os tipos e o conteúdo fixo: quatro temas e onze artigos (título, resumo, abertura e passos)
- **Criar:** `src/lib/ajuda/central.ts` — achar artigo pelo endereço, artigos de um tema e a busca sem acento nem maiúscula
- **Criar:** `src/app/(auth)/ajuda/page.tsx` — página inicial da central
- **Criar:** `src/app/(auth)/ajuda/central-client.tsx` — campo de busca e lista de temas e artigos
- **Criar:** `src/app/(auth)/ajuda/[artigo]/page.tsx` — página do artigo
- **Criar:** `src/app/(auth)/ajuda/[artigo]/not-found.tsx` — "Artigo não encontrado"
- **Criar:** `src/app/(auth)/ajuda/loading.tsx` e `src/app/(auth)/ajuda/[artigo]/loading.tsx` — esqueleto de carregamento, exigido de toda tela logada (`toda-tela-tem-esqueleto.test.ts`; faltou no primeiro push e o CI acusou)
- **Criar:** `src/test/central-de-ajuda.test.tsx` — testes de tela e de conteúdo
- **Criar:** `src/test/central-de-ajuda-login.test.ts` — o porteiro leva ao login
- **Modificar:** `src/components/shared/sidebar-nav.tsx` — item "Central de ajuda" no pé do menu

Reuso: `ItemLink` e `ehAtivo` do próprio `sidebar-nav.tsx`; `CLASSE_DA_PAGINA` (`src/lib/pagina.ts`); `Input` e `Button` de `src/components/ui`; o porteiro de `src/middleware.ts` como está. O item fica fora do `<nav aria-label="Menu principal">`, no pé, para não mudar os grupos que `menu-lateral.test.tsx` confere.

## Checklist

- [x] Conteúdo: quatro temas e onze artigos em `conteudo.ts`
- [x] Busca e consultas em `central.ts`
- [x] Página inicial com busca
- [x] Página do artigo e "Artigo não encontrado"
- [x] Item "Central de ajuda" no pé do menu (aberto, recolhido e celular)
- [x] Testes da tabela Prova escritos e passando
- [x] Testes que renderizam o menu rodados (`menu-lateral`, `permissoes-tela`, `relatorios-tela`, `campos-personalizados-tela`, `fim-das-sequencias`)
- [x] `npx tsc --noEmit` e `npm run lint` limpos

## Testes manuais

| Critério | Conferido por | Dia |
|---|---|---|
| CA-B64-13 | — | — |
