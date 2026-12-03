"use client"

// B64-02: o print de um passo do artigo. O arquivo fica em `public/ajuda/prints/`.
// Enquanto ele não existe, aparece o espaço reservado, que diz o que o print deve
// mostrar e com que nome salvar. Para pôr ou trocar um print, basta pôr o arquivo
// na pasta com esse nome: o texto do artigo não muda (docs/central-de-ajuda-prints.md).

import { useEffect, useRef, useState } from "react"
import { ImagePlus } from "lucide-react"
import { cn } from "@/lib/utils"
import { enderecoDoPrint } from "@/lib/ajuda/central"
import type { PrintDeAjuda } from "@/lib/ajuda/conteudo"

type Estado = "carregando" | "pronto" | "faltando"

export function PrintDoArtigo({ print }: { print: PrintDeAjuda }) {
  const [estado, setEstado] = useState<Estado>("carregando")
  const imagem = useRef<HTMLImageElement>(null)
  const endereco = enderecoDoPrint(print.arquivo)

  // A imagem pode terminar de carregar (ou de falhar) antes de a tela ficar interativa;
  // aí os eventos já passaram, e o estado é lido direto dela.
  useEffect(() => {
    const img = imagem.current
    if (img?.complete) setEstado(img.naturalWidth > 0 ? "pronto" : "faltando")
  }, [])

  if (estado === "faltando") {
    return (
      <div
        role="note"
        aria-label="Print a adicionar"
        data-print-faltando={print.arquivo}
        className="flex min-h-52 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-card/60 px-5 py-8 text-center"
      >
        <ImagePlus className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Print a adicionar</p>
        <p className="max-w-md text-sm leading-relaxed text-foreground">{print.descricao}</p>
        <p className="text-xs text-muted-foreground">
          Arquivo: <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">{print.arquivo}</code>
        </p>
      </div>
    )
  }

  return (
    <figure className="flex flex-col gap-2">
      <a
        href={endereco}
        target="_blank"
        rel="noreferrer"
        title="Abrir a imagem em tamanho cheio"
        // Enquanto a imagem não chega, uma caixa neutra do tamanho de um print segura o lugar.
        className={cn(
          "block overflow-hidden rounded-lg border border-border bg-card",
          estado === "carregando" && "aspect-[16/10] animate-pulse bg-muted"
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- o arquivo pode não existir; o next/image não deixa cair no espaço reservado */}
        <img
          ref={imagem}
          src={endereco}
          alt={print.descricao}
          onLoad={() => setEstado("pronto")}
          onError={() => setEstado("faltando")}
          className={cn("h-auto w-full", estado === "carregando" && "opacity-0")}
        />
      </a>
      {estado === "pronto" && <figcaption className="text-center text-xs text-muted-foreground">{print.legenda}</figcaption>}
    </figure>
  )
}
