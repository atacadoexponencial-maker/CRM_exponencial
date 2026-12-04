"use client"

// B64-01: a busca e a lista de temas da central de ajuda. B64-03: faixa de abertura.

import { useState } from "react"
import Link from "next/link"
import { ChevronRight, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TEMAS_DE_AJUDA } from "@/lib/ajuda/conteudo"
import { buscarArtigos } from "@/lib/ajuda/central"

export function CentralClient() {
  const [termo, setTermo] = useState("")
  const encontrados = buscarArtigos(termo)
  const temas = TEMAS_DE_AJUDA.map((tema) => ({ tema, artigos: encontrados.filter((a) => a.tema === tema.id) })).filter(
    (t) => t.artigos.length > 0
  )

  return (
    <>
      {/* B64-03: faixa de abertura, com o título e a busca em destaque. */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-4 py-12 text-center sm:px-6 sm:py-16">
          <div className="flex flex-col gap-2">
            <h1 className="text-[30px] font-semibold leading-tight tracking-tight sm:text-[36px]">Central de ajuda</h1>
            <p className="text-base text-muted-foreground">
              Passo a passo para usar o CRM no dia a dia. Escolha um assunto ou procure por uma palavra.
            </p>
          </div>
          <div className="relative w-full max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="Buscar na ajuda"
              aria-label="Buscar na ajuda"
              className="h-12 rounded-xl bg-background pl-12 text-base md:text-base"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-12">
      {temas.length === 0 ? (
        <div role="status" className="flex flex-col items-center gap-3 rounded-md border border-dashed bg-card/60 px-4 py-12 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhum artigo encontrado para “{termo.trim()}”. Tente outra palavra.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => setTermo("")}>
            Limpar busca
          </Button>
        </div>
      ) : (
        temas.map(({ tema, artigos }) => (
          <section key={tema.id} aria-labelledby={`tema-${tema.id}`} className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <h2 id={`tema-${tema.id}`} className="text-[17px] font-semibold leading-snug">
                {tema.nome}
              </h2>
              <p className="text-sm text-muted-foreground">{tema.descricao}</p>
            </div>
            <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {artigos.map((artigo) => (
                <li key={artigo.slug} className="group relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    {/* O link cobre a linha inteira; o nome dele é só o título do artigo. */}
                    <Link
                      href={`/ajuda/${artigo.slug}`}
                      className="text-sm font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
                    >
                      {artigo.titulo}
                    </Link>
                    <p className="text-sm text-muted-foreground">{artigo.resumo}</p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" aria-hidden />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      </div>
    </>
  )
}
