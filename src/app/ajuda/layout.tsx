import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { TemaClaro } from "@/components/shared/tema-claro"
import { LogoDaMarca } from "@/components/shared/logo-da-marca"

export const metadata = {
  title: { default: "Central de ajuda", template: "%s · Central de ajuda · crmatacado exp" },
  description: "Passo a passo para usar o crmatacado exp no dia a dia: Chat, Pipeline, Contatos e mais.",
}

// B64-03: a central de ajuda é pública e fica fora do CRM, com cabeçalho e rodapé
// próprios. Como as outras páginas públicas, é sempre clara.
export default function LayoutDaCentralDeAjuda({ children }: { children: React.ReactNode }) {
  return (
    <TemaClaro className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/ajuda" className="flex min-w-0 items-center gap-3" aria-label="Central de ajuda, página inicial">
            <LogoDaMarca className="h-8" />
            <span className="border-l border-border pl-3 text-sm font-medium text-muted-foreground">Central de ajuda</span>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-input bg-card px-3 text-sm font-medium transition-colors hover:bg-muted"
          >
            Ir para o CRM
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col">{children}</main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-xs text-muted-foreground sm:px-6">
          <span>crmatacado exp · Central de ajuda</span>
          <nav aria-label="Páginas legais" className="flex gap-4">
            <Link href="/politica-de-privacidade" className="hover:text-foreground">
              Política de privacidade
            </Link>
            <Link href="/termos-de-servico" className="hover:text-foreground">
              Termos de serviço
            </Link>
          </nav>
        </div>
      </footer>
    </TemaClaro>
  )
}
