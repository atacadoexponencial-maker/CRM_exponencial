import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TemaClaro } from "@/components/shared/tema-claro"
import { LogoDaMarca } from "@/components/shared/logo-da-marca"
import { sessaoAtual, LOGIN_SEM_PERFIL } from "@/lib/sessao"
import { enderecoDoVideoDeBoasVindas } from "@/lib/boas-vindas"
import { concluirBoasVindas } from "./actions"

export const metadata: Metadata = { title: "Boas-vindas" }

// Tela cheia, fora do menu do CRM: é a primeira coisa que quem cria a empresa pelo
// convite vê. O layout de (auth) manda para cá enquanto a pendência estiver ligada.
export default async function BoasVindasPage() {
  const { user, perfil } = await sessaoAtual()
  if (!user) redirect("/login")
  if (!perfil) redirect(LOGIN_SEM_PERFIL)

  const primeiroNome = perfil.name.trim().split(/\s+/)[0]

  return (
    <TemaClaro>
      <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-3xl">
          <div className="mb-6 text-center">
            <LogoDaMarca className="mx-auto mb-6 h-14" />
            <h1 className="text-2xl font-semibold tracking-tight">
              {primeiroNome ? `Boas-vindas, ${primeiroNome}!` : "Boas-vindas!"}
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
              Sua conta está criada. Antes de começar, assista à visão geral do crmatacado exp:
              em poucos minutos você conhece o chat, o funil de vendas, os contatos e as campanhas.
            </p>
          </div>

          <video
            src={enderecoDoVideoDeBoasVindas()}
            controls
            playsInline
            preload="metadata"
            aria-label="Vídeo de visão geral do CRM"
            className="aspect-video w-full rounded-xl border bg-muted"
          />

          <form action={concluirBoasVindas} className="mt-6 flex flex-col items-center gap-3">
            <Button type="submit" size="lg">
              Começar a usar
              <ArrowRight className="size-4" />
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Ficou com dúvida? A{" "}
              <Link href="/ajuda" target="_blank" className="underline underline-offset-4 hover:text-foreground">
                central de ajuda
              </Link>{" "}
              explica cada parte do CRM.
            </p>
          </form>
        </div>
      </div>
    </TemaClaro>
  )
}
