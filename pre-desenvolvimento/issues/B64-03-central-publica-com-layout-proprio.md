# B64-03: Central de ajuda pública, com layout próprio

**Tipo:** Implementação
**Página:** Central de ajuda (página inicial, artigo e link no menu do CRM)
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-central-de-ajuda.md`

## Descrição

Tirar a central de dentro do CRM: ela passa a abrir sem login, em `/ajuda`, com cabeçalho, faixa de busca e rodapé próprios, sem o menu do CRM. O item "Central de ajuda" do menu do CRM continua, abrindo a central em outra aba. Pedido do Seteads em 03/12/2026.

## Pronto quando

Qualquer pessoa abre `/ajuda` sem login e vê a central com o layout próprio; dentro do CRM, o item do menu abre essa mesma central em outra aba.

## Depende de

- B64-01 e B64-02 (a central, os artigos e os prints).

## Critérios de aceite

- **CA-B64-19** (automática) — A central e os artigos abrem sem login. Dado alguém que não está logado, quando abre o endereço da central, de um artigo ou de um print, então a página abre, sem ser levado à tela de login.
- **CA-B64-20** (automática) — A central tem cabeçalho próprio, sem o menu do CRM. Dado a central aberta, na página inicial ou em um artigo, quando a pessoa olha a página, então vê o cabeçalho com a logo, "Central de ajuda" (link para a página inicial da central) e o botão "Ir para o CRM" (link para o CRM), vê o rodapé com os links da política de privacidade e dos termos, e não vê o menu do CRM.
- **CA-B64-21** (automática) — O item do menu do CRM abre a central em outra aba. Dado um usuário logado no CRM, quando ele clica em "Central de ajuda", no menu, então a central abre em outra aba, e a tela do CRM em que ele estava continua aberta.
- **CA-B64-22** (manual) — O layout da central pública está aprovado. Dado a prévia da Vercel, sem login, quando o Seteads abre a página inicial e um artigo, no computador e no celular, então aprova o layout da central pública (ou aponta o que corrigir).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B64-01 | A central fica dentro do CRM, só para quem está logado, e todos os cargos veem os mesmos artigos. | invalidada | A central é pública e fica fora do CRM, com layout próprio; todos veem os mesmos artigos. Seteads, 03/12/2026. |

## Perguntas em aberto

Nenhuma.

## Cenários

### Happy Path
1. Alguém sem login abre `/ajuda`: vê o cabeçalho (logo, "Central de ajuda", "Ir para o CRM"), a faixa com o título e a busca, os temas e o rodapé.
2. Abre um artigo: mesmo cabeçalho e rodapé, o passo a passo no centro.
3. Clica em "Ir para o CRM": vai ao CRM; sem login, cai na tela de login.
4. Um usuário logado clica em "Central de ajuda" no menu do CRM: a central abre em outra aba.

### Edge Cases
- Usuário com tema escuro no CRM: a central continua clara, como o login e as páginas legais.
- Print que ainda não existe: o endereço do arquivo também é público e responde "não encontrado"; o artigo mostra o espaço reservado.
- Endereço de artigo que não existe: "Artigo não encontrado", dentro do layout da central.

### Cenário de Erro
- Não há erro novo: a central não lê nem grava dado nenhum.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B64-19 | automática | `src/test/central-de-ajuda-sem-login.test.ts` | sem sessão, o porteiro deixa passar `/ajuda`, um artigo e um print, sem redirecionar ao login, e continua barrando uma tela do CRM |
| CA-B64-20 | automática | `src/test/central-de-ajuda-publica.test.tsx` | cabeçalho com logo, "Central de ajuda" para `/ajuda` e "Ir para o CRM" para `/dashboard`; rodapé com os dois links legais; sem o "Menu principal" do CRM |
| CA-B64-21 | automática | `src/test/central-de-ajuda-publica.test.tsx` | o item do menu do CRM leva a `/ajuda` e abre em outra aba |
| CA-B64-22 | manual | roteiro abaixo | o Seteads aprova o layout público no computador e no celular |

### Roteiro manual — CA-B64-22
1. Abra a prévia da Vercel do pull request no endereço `/ajuda`, em uma janela anônima (sem login).
2. Olhe a página inicial: cabeçalho, faixa de busca, temas e rodapé.
3. Abra um artigo e olhe o passo a passo.
4. Repita no celular.

## Arquivos

- **Criar:** `src/app/ajuda/layout.tsx` — cabeçalho, rodapé e tema claro da central pública
- **Criar:** `src/app/ajuda/page.tsx` — a página inicial, movida de `(auth)/ajuda`
- **Criar:** `src/app/ajuda/central-client.tsx` — movido de `(auth)/ajuda`, com a faixa de abertura e a busca em destaque
- **Criar:** `src/app/ajuda/[artigo]/page.tsx` — movido de `(auth)/ajuda`, com a largura do layout novo
- **Criar:** `src/app/ajuda/[artigo]/not-found.tsx` — movido de `(auth)/ajuda`
- **Criar:** `src/app/ajuda/components/print-do-artigo.tsx` — movido de `(auth)/ajuda`, sem mudança
- **Criar:** `src/test/central-de-ajuda-publica.test.tsx` — testes de tela do layout e do item do menu
- **Criar:** `src/test/central-de-ajuda-sem-login.test.ts` — o porteiro deixa a central passar sem login
- **Apagar:** `src/app/(auth)/ajuda/loading.tsx` — o esqueleto é exigido só das telas logadas
- **Apagar:** `src/app/(auth)/ajuda/[artigo]/loading.tsx` — idem
- **Apagar:** `src/test/central-de-ajuda-login.test.ts` — o critério do login obrigatório foi retirado
- **Modificar:** `src/middleware.ts` — `/ajuda` entra nas rotas públicas
- **Modificar:** `src/components/shared/sidebar-nav.tsx` — o item abre em outra aba e não é mais marcado como página atual
- **Modificar:** `src/test/central-de-ajuda.test.tsx` — caminhos novos; sai o teste do item destacado
- **Modificar:** `src/test/central-de-ajuda-prints.test.tsx` — caminhos novos
- **Modificar:** `docs/central-de-ajuda-prints.md` — avisa que a central e os prints são públicos

Reuso: `TemaClaro` e `LogoDaMarca` (`src/components/shared`), a lista `PREFIXOS_PUBLICOS` do porteiro.

## Checklist

- [x] Central movida para `src/app/ajuda`, com layout próprio
- [x] `/ajuda` nas rotas públicas do porteiro
- [x] Item do menu do CRM abre em outra aba
- [x] Spec e issues B64-01 e B64-02 atualizadas
- [x] Testes da tabela Prova escritos e passando
- [x] Testes da B64-01 e da B64-02 e os que renderizam o menu rodados de novo
- [x] `npx tsc --noEmit` e `npm run lint` limpos

## Testes manuais

| Critério | Conferido por | Dia |
|---|---|---|
| CA-B64-22 | — | — |
