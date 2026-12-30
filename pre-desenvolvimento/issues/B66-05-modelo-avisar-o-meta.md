# B66-05: Modelo "Avisar o Meta quando a venda fechar"

**Tipo:** Implementação
**Página:** Galeria de modelos de automação
**Repositório:** `crm-exponencial`
**Spec:** `pre-desenvolvimento/spec-conversao-ao-meta.md`

## Descrição

Sexto modelo da galeria: gatilho "card movido para Ganho" (funil Entrada) e o bloco "Enviar conversão ao Meta: Compra", com anotações.

## Depende de

B66-03

## Pronto quando

O modelo aparece na galeria, abre pronto no editor e é salvo e ativado sem pendência.

## Critérios de aceite

- **CA-B66-21** (automática) — O modelo aparece na galeria. Dado a tela de automações, quando a pessoa abre a galeria de modelos, então vê o modelo "Avisar o Meta quando a venda fechar", com a descrição.
- **CA-B66-22** (automática) — Usar o modelo abre o fluxo pronto, sem gravar. Dado a galeria aberta, quando a pessoa clica em "Usar modelo", então o editor abre com o gatilho "card movido para Ganho", o bloco "Enviar conversão ao Meta: Compra" e as anotações, e nenhuma automação nova existe até ela salvar.
- **CA-B66-23** (automática) — O modelo passa na validação do editor. Dado o modelo aberto no editor, sem nenhuma alteração, quando a pessoa clica em Salvar e ativar, então a automação é salva e ativada, sem pendência em nenhum bloco.
- **CA-B66-24** (manual) — O desenho do modelo está legível. Dado o modelo aberto no editor, quando a Marcelle olha o desenho, então aprova a posição dos blocos e o texto das anotações.

## Suposições

Nenhuma.

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| PER-B66-04 | O modelo da galeria nasce com o gatilho "card movido para Ganho" só do funil Entrada, ou também do Recompra? | respondida | Só o funil Entrada. Seteads, 30/12/2026. |

## Cenários

### Happy Path
1. Em Configurações > Automações, a pessoa abre "Modelos" e vê "Avisar o Meta quando a
   venda fechar", com a descrição e a prévia "Card movido para etapa → Enviar conversão
   ao Meta".
2. Clica em "Usar modelo". O editor abre com o gatilho "card entrar em Ganho (Funil de
   Entrada)", o bloco "Enviar conversão ao Meta: Compra" e três anotações. Nada é gravado.
3. Clica em "Salvar e ativar". A automação é salva e ligada, sem pendência.

### Edge Cases
- Empresa com os eventos do Meta desligados: o modelo salva e ativa mesmo assim; a
  anotação geral e o painel do bloco avisam para ligar em Configurações > WhatsApp.
- Repetição "sempre": cada venda do contato conta; o identificador do evento impede a
  mesma venda em dobro. "Uma vez por contato" gastaria a vez de quem passou antes de os
  eventos serem ligados (anotado na B66-03).
- Só o funil de Entrada (PER-B66-04).

### Cenário de Erro
- Gerente e Atendente não abrem o editor nem salvam (regra da galeria, B59-02).

## Prova

| Critério | Prova | Onde | O que confere |
|---|---|---|---|
| CA-B66-21 | automática | `src/test/automacoes-modelos.test.tsx` | a galeria mostra o título, a descrição, a prévia e o botão "Usar modelo" do modelo |
| CA-B66-22 | automática | `src/test/automacoes-modelos.test.tsx` e `src/test/b66-05-modelo-avisar-o-meta.integration.test.ts` | o editor abre com o gatilho do Ganho, o bloco "Compra" e as três anotações; nada é inserido, no banco falso e no banco de teste |
| CA-B66-23 | automática | `src/test/automacoes-modelos.test.tsx` e `src/test/b66-05-modelo-avisar-o-meta.integration.test.ts` | o modelo não tem pendência, o "Salvar e ativar" manda o fluxo como veio, e no banco de teste a automação fica salva e ligada |
| CA-B66-24 | manual | roteiro abaixo | a Marcelle aprova o desenho |

### Roteiro manual — CA-B66-24

1. No preview, entrar como Admin em Configurações > Automações > Modelos.
2. Clicar em "Usar modelo" em "Avisar o Meta quando a venda fechar".
3. Conferir que os blocos e as três anotações estão legíveis, sem um cobrir o outro, e
   que o texto das anotações está claro para quem nunca usou a conversão.

## Banco de Dados

Nenhuma mudança.

## Arquivos

- **Modificar:** `src/lib/automacoes/modelos.ts` — o modelo novo, com as anotações
- **Modificar:** `src/test/automacoes-modelos.test.tsx` — o modelo entra nos testes gerais da galeria (lista, prévia, coerência do desenho) e ganha os testes dos critérios desta issue
- **Criar:** `src/test/b66-05-modelo-avisar-o-meta.integration.test.ts` — salvar e ativar no banco de teste

Reuso: a galeria e o "Usar modelo" da B59-02, os ajudantes `nota` e `ligar`.

## Checklist

- [x] Modelo na lista, com gatilho, bloco e anotações
- [x] Testes da tabela Prova escritos e passando
- [x] Testes gerais da galeria (coerência do desenho, salvar pelo servidor) passando com o modelo novo
- [x] `npx tsc --noEmit` e lint limpos
