import Link from "next/link"
import { CLASSE_DA_PAGINA } from "@/lib/pagina"

// B64-01: endereço de artigo que não existe. Fica dentro do CRM, com o menu ao lado.
export default function ArtigoNaoEncontrado() {
  return (
    <div className={CLASSE_DA_PAGINA}>
      <div className="flex max-w-3xl flex-col items-start gap-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight">Artigo não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          O endereço pode estar errado, ou o artigo mudou de lugar. Procure o assunto na central de ajuda.
        </p>
        <Link
          href="/ajuda"
          className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Ir para a central de ajuda
        </Link>
      </div>
    </div>
  )
}
