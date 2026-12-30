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
