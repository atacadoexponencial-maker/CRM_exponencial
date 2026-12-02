import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ChevronRight, Lightbulb } from "lucide-react"
import { CLASSE_DA_PAGINA } from "@/lib/pagina"
import { PrintDoArtigo } from "../components/print-do-artigo"
import { artigoPorSlug, artigosDoTema, temaPorId } from "@/lib/ajuda/central"

type Props = { params: Promise<{ artigo: string }> }

export async function generateMetadata({ params }: Props) {
  const { artigo: slug } = await params
  return { title: artigoPorSlug(slug)?.titulo ?? "Artigo não encontrado" }
}

// B64-01: um artigo da central de ajuda, em passos numerados. B64-02: o print de cada passo.
export default async function ArtigoDeAjudaPage({ params }: Props) {
  const { artigo: slug } = await params
  const artigo = artigoPorSlug(slug)
  if (!artigo) notFound()

  const tema = temaPorId(artigo.tema)
  const outros = artigosDoTema(artigo.tema).filter((a) => a.slug !== artigo.slug)

  return (
    <div className={CLASSE_DA_PAGINA}>
      <article className="flex max-w-3xl flex-col gap-7">
        <header className="flex flex-col gap-3">
          <nav aria-label="Você está em" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <Link href="/ajuda" className="underline-offset-4 hover:text-foreground hover:underline">
              Central de ajuda
            </Link>
            <ChevronRight className="size-3.5" aria-hidden />
            <span>{tema?.nome}</span>
          </nav>
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{artigo.titulo}</h1>
          <p className="text-base leading-relaxed text-muted-foreground">{artigo.abertura}</p>
        </header>

        <ol aria-label="Passo a passo" className="flex flex-col gap-6">
          {artigo.passos.map((passo, i) => (
            <li key={i} className="flex gap-3.5">
              <span
                aria-hidden
                className="numero mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-semibold text-primary-foreground"
              >
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <p className="text-base leading-relaxed">{passo.texto}</p>
                {passo.dica && (
                  <p role="note" className="flex gap-2.5 rounded-md border border-info/25 bg-info-fundo px-3.5 py-2.5 text-sm leading-relaxed text-info">
                    <Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span>
                      <span className="font-semibold">Dica: </span>
                      {passo.dica}
                    </span>
                  </p>
                )}
                {passo.print && <PrintDoArtigo print={passo.print} />}
              </div>
            </li>
          ))}
        </ol>

        <footer className="flex flex-col gap-5 border-t border-border pt-6">
          {outros.length > 0 && (
            <nav aria-labelledby="outros-artigos" className="flex flex-col gap-2">
              <h2 id="outros-artigos" className="text-[15px] font-semibold">
                Outros artigos deste tema
              </h2>
              <ul className="flex flex-col gap-1.5">
                {outros.map((a) => (
                  <li key={a.slug}>
                    <Link href={`/ajuda/${a.slug}`} className="text-sm underline underline-offset-4 hover:text-muted-foreground">
                      {a.titulo}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <Link href="/ajuda" className="inline-flex items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden />
            Voltar para a central de ajuda
          </Link>
        </footer>
      </article>
    </div>
  )
}
