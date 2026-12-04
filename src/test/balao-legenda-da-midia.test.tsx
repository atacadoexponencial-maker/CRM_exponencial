// 02/12/2026 (relato da Shallon): o contato mandou um print com um texto grande junto,
// e o CRM mostrou só a imagem. A legenda era gravada em `media_caption`, mas a tela
// nunca a lia. Vale para imagem, vídeo e documento, e para a resposta com mídia.

import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { BalaoMensagem } from "@/app/(auth)/chat/components/balao-mensagem"
import type { Mensagem } from "@/app/(auth)/chat/tipos-mensagem"

const LEGENDA = "Bom dia! Queria saber se ainda tem esse modelo\nno tamanho 44 e no 46, e o preço no atacado."

function midia(tipo: Mensagem["tipo"], extra: Partial<Mensagem> = {}): Mensagem {
  return {
    id: `msg-${tipo}`,
    conversaId: "conv-1",
    tipo,
    direcao: "recebida",
    conteudo: `https://exemplo.supabase.co/storage/v1/object/sign/arquivo-${tipo}?token=x`,
    horario: "10:00",
    legenda: LEGENDA,
    ...extra,
  }
}

const textoDaLegenda = () => screen.getByTestId("legenda-da-midia").textContent

describe("legenda da mídia no balão", () => {
  it.each(["imagem", "video", "documento"] as const)("mostra o texto que veio junto do(a) %s, com as quebras de linha", (tipo) => {
    render(<BalaoMensagem mensagem={midia(tipo, tipo === "documento" ? { nomeDoArquivo: "pedido.pdf" } : {})} />)
    expect(textoDaLegenda()).toBe(LEGENDA)
    expect(screen.getByTestId("legenda-da-midia").className).toContain("whitespace-pre-wrap")
  })

  it("vídeo respondendo outra mensagem, com texto: mostra a citação, o vídeo e o texto", () => {
    const { container } = render(
      <BalaoMensagem mensagem={midia("video", { replyDe: { id: "m-0", texto: "Tem a saia midi?" }, legenda: "Tem sim, olha ela aqui" })} />
    )
    expect(screen.getByText("Tem a saia midi?")).toBeTruthy()
    expect(container.querySelector("video")).toBeTruthy()
    expect(textoDaLegenda()).toBe("Tem sim, olha ela aqui")
  })

  it("enviada pelo celular com legenda também mostra o texto", () => {
    render(<BalaoMensagem mensagem={midia("imagem", { direcao: "enviada", enviadaPeloCelular: true, legenda: "Catálogo novo" })} />)
    expect(textoDaLegenda()).toBe("Catálogo novo")
  })

  it("sem legenda, nada embaixo da mídia", () => {
    render(<BalaoMensagem mensagem={midia("imagem", { legenda: undefined })} />)
    expect(screen.queryByTestId("legenda-da-midia")).toBeNull()
  })

  it("mídia que não chegou, com o conteúdo já sendo a legenda: não repete o texto", () => {
    render(<BalaoMensagem mensagem={midia("imagem", { conteudo: LEGENDA })} />)
    expect(screen.queryByTestId("legenda-da-midia")).toBeNull()
  })

  it("destaca o termo da busca dentro da legenda", () => {
    const { container } = render(<BalaoMensagem mensagem={midia("imagem")} termoBusca="atacado" />)
    expect(container.querySelector("mark")?.textContent).toBe("atacado")
  })
})
