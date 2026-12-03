import Link from "next/link"

// B64-01: endereço de artigo que não existe. Fica dentro do layout da central.
export default function ArtigoNaoEncontrado() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-col items-start gap-3">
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
