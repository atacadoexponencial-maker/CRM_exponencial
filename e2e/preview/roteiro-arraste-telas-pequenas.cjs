/* eslint-disable @typescript-eslint/no-require-imports */
// Arrastar card no Pipeline em telas de notebook (pedido de 01/12/2026, card que
// não ia para a etapa no notebook da Silvia). Pela tela, com a empresa de teste.
//  - Em cada tamanho de tela, soltar o card na parte vazia de uma coluna, abaixo
//    dos cards, move o card para essa etapa (antes, a coluna acabava no último
//    card e ali aparecia o cursor de bloqueio).
//  - A faixa Ganho / Perdido / Excluir lead fica baixa em tela curta, e o vão
//    entre os botões dela deixa o arraste passar para a coluna que está embaixo.
// Move o card da "Teste B11 Ana" e o devolve para Lead no fim.
// Uso: node e2e/preview/roteiro-arraste-telas-pequenas.cjs <endereço do preview>

const { abrirPreview, bancoDeServico, conferirEmpresaDeTeste, criarRelatorio, esperarAutomacoes, lerEnv } = require("./comum.cjs")

const URL_PREVIEW = process.argv[2]
const DESTINO = "catalogo_enviado"
// Área útil do navegador (sem as barras dele) nas telas mais comuns
const TELAS = [
  ["monitor 1920x1080", 1920, 960],
  ["notebook 1366x768", 1366, 650],
  ["notebook 1920x1080 com zoom 125%", 1536, 730],
  ["notebook 1366x768 com zoom 125%", 1092, 515],
  ["notebook 1366x768 com zoom 150%", 910, 430],
]

;(async () => {
  if (!URL_PREVIEW) throw new Error("passe o endereço do preview (veja endereco-preview.cjs)")
  const env = lerEnv(URL_PREVIEW)
  const db = bancoDeServico(env)
  const { browser, page, erros, workspaceId: ws } = await abrirPreview(URL_PREVIEW)
  await conferirEmpresaDeTeste(db, ws)
  const r = criarRelatorio()

  const { data: ana } = await db.from("contacts").select("id").eq("workspace_id", ws).eq("name", "Teste B11 Ana").single()
  const { data: card } = await db
    .from("pipeline_cards")
    .select("id")
    .eq("workspace_id", ws)
    .eq("contact_id", ana.id)
    .eq("funil", "entrada")
    .single()
  const voltarParaLead = () => db.from("pipeline_cards").update({ etapa: "lead" }).eq("workspace_id", ws).eq("id", card.id)

  try {
    for (const [nome, largura, altura] of TELAS) {
      await voltarParaLead()
      await page.setViewportSize({ width: largura, height: altura })
      await page.goto(`${URL_PREVIEW}/pipeline`, { waitUntil: "networkidle" })
      const origem = page.locator(`[data-etapa="lead"] [data-card="${card.id}"]`)
      await origem.waitFor({ timeout: 30000 })

      const coluna = await page.locator(`[data-etapa="${DESTINO}"]`).boundingBox()
      // Fim do conteúdo da coluna: o último card ou o "Nenhum lead nesta etapa"
      const fimDoConteudo = await page.evaluate((etapa) => {
        const lista = document.querySelector(`[data-etapa="${etapa}"] .overflow-y-auto`)
        return Math.max(...[...lista.children].map((c) => c.getBoundingClientRect().bottom))
      }, DESTINO)

      const b = await origem.boundingBox()
      await page.mouse.move(b.x + b.width / 2, b.y + 15)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width / 2 + 30, b.y + 40, { steps: 5 })
      await page.mouse.move(coluna.x + coluna.width / 2, fimDoConteudo + 10, { steps: 10 })

      // Com o card no ar, a faixa de ação rápida aparece no rodapé
      const faixa = await page.evaluate(() => {
        const zonas = document.querySelectorAll("[data-zona]")
        if (!zonas.length) return null
        const painel = zonas[0].parentElement
        const caixa = painel.getBoundingClientRect()
        // Ponto no vão entre o primeiro e o segundo botão: o que está ali não pode ser a faixa
        const vao = (zonas[0].getBoundingClientRect().right + zonas[1].getBoundingClientRect().left) / 2
        const noVao = document.elementFromPoint(vao, caixa.top + caixa.height / 2)
        return {
          topo: caixa.top,
          altura: caixa.height,
          vaoPassaAdiante: !!noVao && !painel.contains(noVao),
        }
      })
      r.confere(`${nome}: a faixa Ganho / Perdido / Excluir aparece no arraste`, !!faixa)
      if (altura <= 720) {
        r.confere(`${nome}: a faixa fica baixa em tela curta`, !!faixa && faixa.altura <= 64, faixa ? `${Math.round(faixa.altura)} px` : "")
      }
      r.confere(`${nome}: o vão entre os botões da faixa deixa o arraste passar para a coluna de baixo`, !!faixa?.vaoPassaAdiante)

      // Meio da parte vazia da coluna, entre o fim do conteúdo e a faixa
      const limite = faixa ? faixa.topo : altura
      const y = Math.round(fimDoConteudo + (limite - fimDoConteudo) / 2)
      r.confere(`${nome}: há área vazia de verdade abaixo dos cards da coluna`, limite - fimDoConteudo >= 40, `${Math.round(limite - fimDoConteudo)} px`)

      const moveu = page
        .waitForResponse(
          (res) =>
            res.request().method() === "POST" &&
            new URL(res.url()).pathname === "/pipeline" &&
            (res.request().postData() ?? "").includes(`"${DESTINO}"`),
          { timeout: 15000 }
        )
        .then(() => true)
        .catch(() => false)
      await page.mouse.move(coluna.x + coluna.width / 2, y, { steps: 8 })
      await page.mouse.move(coluna.x + coluna.width / 2 + 2, y + 1)
      await page.mouse.up()

      const chegou = await moveu
      if (chegou) await esperarAutomacoes(db, ws)
      const { data: depois } = await db.from("pipeline_cards").select("etapa").eq("id", card.id).single()
      r.confere(
        `${nome}: soltar na parte vazia da coluna move o card para Catálogo Enviado`,
        chegou && depois.etapa === DESTINO,
        `etapa no banco: ${depois.etapa}`
      )
    }
  } finally {
    await voltarParaLead()
    await browser.close()
  }

  r.confere("sem erro de JavaScript nas páginas", erros.length === 0, erros.join("; "))
  process.exit(r.imprimir() ? 1 : 0)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
