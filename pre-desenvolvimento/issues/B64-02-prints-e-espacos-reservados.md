# B64-02: Prints e espaços reservados nos artigos

**Tipo:** Implementação
**Página:** Central de ajuda (página do artigo)
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-central-de-ajuda.md`

## Descrição

Marcar em cada artigo onde entra cada print. Enquanto a imagem não existe, o lugar mostra o espaço reservado com o que o print deve mostrar e o nome do arquivo; quando a imagem é posta na pasta, ela aparece com legenda. Inclui o guia de como pôr os prints e a lista dos que faltam.

## Pronto quando

Ao abrir qualquer artigo, a pessoa vê a caixa "Print a adicionar" em cada lugar de print; pondo uma imagem com o nome esperado na pasta dos prints, ela aparece no lugar da caixa. O comando da lista mostra os prints que faltam.

## Critérios de aceite

- **CA-B64-14** (automática) — Print que ainda não existe vira espaço reservado com as instruções. Dado um artigo com um print cujo arquivo de imagem ainda não foi posto, quando o usuário abre o artigo, então no lugar do print aparece a caixa "Print a adicionar", com a descrição do que o print deve mostrar e o nome do arquivo esperado, e nenhuma imagem quebrada.
- **CA-B64-15** (automática) — Print que existe aparece com legenda e descrição. Dado um artigo com um print cujo arquivo de imagem existe, quando o usuário abre o artigo, então vê a imagem com a legenda, a imagem tem texto de descrição, o clique nela abre a imagem em outra aba, e o espaço reservado não aparece.
- **CA-B64-16** (automática) — Cada print tem nome de arquivo único e descrição. Dado todos os prints previstos nos onze artigos, quando são conferidos, então nenhum nome de arquivo se repete, todo print tem descrição e legenda, e todo artigo tem ao menos um print previsto.
- **CA-B64-17** (automática) — A lista de prints que faltam bate com os artigos. Dado os prints previstos nos artigos e os arquivos de imagem que já existem, quando a lista de prints que faltam é gerada, então ela traz exatamente os prints sem arquivo, cada um com o artigo, o nome do arquivo e a descrição.
- **CA-B64-18** (manual) — A central fica bem no computador, no celular e no tema escuro. Dado a prévia da Vercel, quando o Seteads abre a página inicial e um artigo no computador e no celular, nos temas claro e escuro, então aprova o visual: mesmo estilo do resto do CRM, texto legível e espaços reservados claros (ou aponta o que corrigir).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B64-04 | Os artigos são escritos junto com o código do CRM (alternativa C); para mudar um texto, pede-se a mudança, como em qualquer tela. | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-05 | Os textos dos artigos são escritos a partir das telas como estão hoje no código; o Seteads revisa a linguagem e os passos na prévia (CA-B64-13). | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |

## Perguntas em aberto

Nenhuma.

## Depende de

- B64-01 (a central e os artigos).

## Cenários

### Happy Path
1. A pessoa abre um artigo. Abaixo do passo que pede imagem, vê a caixa tracejada "Print a adicionar", com o que o print deve mostrar e o nome do arquivo (ex.: `responder-conversa-1.png`).
2. Alguém faz o print e põe o arquivo com esse nome em `public/ajuda/prints/`. No próximo deploy, a imagem aparece no lugar da caixa, com a legenda.
3. Para trocar um print, basta substituir o arquivo, com o mesmo nome.
4. Clicar no print abre a imagem inteira em outra aba.

### Edge Cases
- Enquanto o navegador ainda está buscando a imagem, o lugar mostra uma caixa neutra do mesmo tamanho; a página não "pula" quando a imagem chega.
- Imagem que já estava carregada (ou já tinha falhado) antes de a tela ficar interativa: a tela confere o estado da imagem ao montar e mostra o print ou o espaço reservado.
- Artigo com mais de um print: cada um tem o seu arquivo e o seu espaço reservado.

### Cenário de Erro
- Arquivo que não existe ou não abre: aparece o espaço reservado, nunca o ícone de imagem quebrada.

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B64-14 | automática | `src/test/central-de-ajuda-prints.test.tsx` | quando a imagem não carrega, o artigo mostra "Print a adicionar", a descrição e o nome do arquivo, e nenhuma imagem fica à vista |
| CA-B64-15 | automática | `src/test/central-de-ajuda-prints.test.tsx` | quando a imagem carrega, aparece com a descrição e a legenda, dentro de um link que abre em outra aba, sem o espaço reservado |
| CA-B64-16 | automática | `src/test/central-de-ajuda-prints.test.tsx` | nomes de arquivo únicos, descrição e legenda em todos, e ao menos um print por artigo |
| CA-B64-17 | automática | `src/test/central-de-ajuda-prints.test.tsx` | a lista de prints que faltam traz exatamente os que não têm arquivo na pasta, com artigo, arquivo e descrição, e o guia lista todos os prints previstos |
| CA-B64-18 | manual | roteiro abaixo | o Seteads aprova o visual no computador, no celular e no tema escuro |

### Roteiro manual — CA-B64-18
1. Abra o link de prévia da Vercel do pull request e entre com a empresa "[TESTE] Automações B11".
2. No computador, abra "Central de ajuda" e um artigo. Confira o estilo, a leitura do texto e as caixas "Print a adicionar".
3. No menu do usuário, troque para o tema escuro e olhe as mesmas duas telas.
4. Repita no celular (ou com a janela estreita).

## Arquivos

- **Criar:** `src/app/(auth)/ajuda/components/print-do-artigo.tsx` — mostra o print ou o espaço reservado
- **Criar:** `public/ajuda/prints/.gitkeep` — a pasta onde os prints entram
- **Criar:** `docs/central-de-ajuda-prints.md` — guia: onde pôr, como nomear, tamanho e a lista dos prints previstos
- **Criar:** `src/test/central-de-ajuda-prints.test.tsx` — testes da tabela Prova
- **Modificar:** `src/lib/ajuda/conteudo.ts` — o print de cada passo (arquivo, descrição e legenda)
- **Modificar:** `src/lib/ajuda/central.ts` — prints previstos e prints que faltam
- **Modificar:** `src/app/(auth)/ajuda/[artigo]/page.tsx` — desenha o print abaixo do passo

Reuso: o estilo de caixa tracejada da Agenda (`border-dashed`), as cores do tema (`bg-card`, `text-muted-foreground`).

## Checklist

- [ ] Prints previstos em cada artigo (`conteudo.ts`)
- [ ] `PrintDoArtigo` com espaço reservado, carregando e imagem
- [ ] Artigo desenha o print abaixo do passo
- [ ] Prints previstos e prints que faltam em `central.ts`
- [ ] Pasta `public/ajuda/prints/` e guia em `docs/`
- [ ] Testes da tabela Prova escritos e passando
- [ ] Testes da B64-01 rodados de novo (`central-de-ajuda.test.tsx`)
- [ ] `npx tsc --noEmit` e `npm run lint` limpos

## Testes manuais

| Critério | Conferido por | Dia |
|---|---|---|
| CA-B64-18 | — | — |
