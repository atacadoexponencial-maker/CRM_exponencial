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

// Animação de entrada: logo, saudação, vídeo e botão aparecem em sequência (tw-animate-css).
// Só com `motion-safe`: quem pede menos movimento no aparelho vê a tela parada.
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
          <div className="mb-5 text-center">
            <LogoDaMarca className="mx-auto mb-4 h-12 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:zoom-in-75" />
            <h1 className="text-2xl font-semibold tracking-tight motion-safe:animate-in motion-safe:fade-in-0 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:slide-in-from-bottom-4 motion-safe:delay-200">
              {primeiroNome ? `Boas-vindas, ${primeiroNome}!` : "Boas-vindas!"}
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground motion-safe:animate-in motion-safe:fade-in-0 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:slide-in-from-bottom-4 motion-safe:delay-300">
              Sua conta está criada. Antes de começar, assista à visão geral do crmatacado exp:
              em poucos minutos você conhece o chat, o funil de vendas, os contatos e as campanhas.
            </p>
          </div>

          {/* A largura acompanha a altura da janela, para o botão aparecer sem rolar a tela */}
          <video
            src={enderecoDoVideoDeBoasVindas()}
            controls
            playsInline
            preload="metadata"
            aria-label="Vídeo de visão geral do CRM"
            className="mx-auto block aspect-video w-[min(100%,calc(46svh*16/9))] rounded-xl border bg-muted motion-safe:animate-in motion-safe:fade-in-0 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:slide-in-from-bottom-6 motion-safe:delay-500"
          />

          <form action={concluirBoasVindas} className="mt-5 flex flex-col items-center gap-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:slide-in-from-bottom-4 motion-safe:delay-700">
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
