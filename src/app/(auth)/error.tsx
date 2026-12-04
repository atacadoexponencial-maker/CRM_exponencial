"use client"

import * as Sentry from "@sentry/nextjs"
import { useEffect } from "react"
import Link from "next/link"
import { CLASSE_DA_PAGINA } from "@/lib/pagina"

// Check-up 02/12: erro em uma tela logada fica só na área da tela. O menu continua
// ali, e a pessoa tenta de novo ou vai para outra tela. Antes, qualquer falha caía no
// `global-error.tsx`, que troca a página inteira, menu incluído.
export default function ErroDaTela({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <div className={CLASSE_DA_PAGINA}>
      <div className="mx-auto max-w-md py-16 text-center" role="alert">
        <p className="text-sm text-muted-foreground">Algo deu errado</p>
        <h1 className="my-2 text-[26px] font-semibold leading-tight tracking-tight">Não foi possível abrir esta tela</h1>
        <p className="text-sm text-muted-foreground">
          O erro já foi registrado. Tente de novo em instantes ou siga para outra tela pelo menu.
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Tentar de novo
          </button>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center rounded-lg border px-4 text-sm font-medium hover:bg-muted"
          >
            Ir para o início
          </Link>
        </div>
      </div>
    </div>
  )
}
