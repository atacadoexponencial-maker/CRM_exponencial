import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TemaClaro } from "@/components/shared/tema-claro"
import { LogoDaMarca } from "@/components/shared/logo-da-marca"
import { sessaoAtual, LOGIN_SEM_PERFIL } from "@/lib/sessao"
import { PLAYER_DE_BOAS_VINDAS } from "@/lib/boas-vindas"
import { concluirBoasVindas } from "./actions"
import { Confete } from "./confete"

export const metadata: Metadata = { title: "Boas-vindas" }

// Animação de entrada: logo, saudação, vídeo e botão aparecem em sequência (tw-animate-css).
// Só com `motion-safe`: quem pede menos movimento no aparelho vê a tela parada.
// Tela cheia, fora do menu do CRM: é a primeira coisa que quem cria a empresa pelo
// convite vê. O layout de (auth) manda para cá enquanto a pendência estiver ligada.
export default async function BoasVindasPage() {
  const { supabase, user, perfil } = await sessaoAtual()
  if (!user) redirect("/login")
  if (!perfil) redirect(LOGIN_SEM_PERFIL)

  const primeiroNome = perfil.name.trim().split(/\s+/)[0]
  // O nome da empresa entra na saudação; o RLS só mostra a empresa da própria pessoa.
  const { data: empresa } = await supabase.from("workspaces").select("name").eq("id", perfil.workspace_id).maybeSingle()
  const nomeEmpresa = ((empresa as { name?: string } | null)?.name ?? "").trim()

  return (
    <TemaClaro>
      <Confete />
      <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-3xl">
          <div className="mb-5 text-center">
            <LogoDaMarca className="mx-auto mb-4 h-12 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:zoom-in-75" />
            <h1 className="text-2xl font-semibold tracking-tight motion-safe:animate-in motion-safe:fade-in-0 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:slide-in-from-bottom-4 motion-safe:delay-200">
              {primeiroNome ? `Boas-vindas, ${primeiroNome}!` : "Boas-vindas!"}
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground motion-safe:animate-in motion-safe:fade-in-0 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:slide-in-from-bottom-4 motion-safe:delay-300">
              {nomeEmpresa ? (
                <>
                  A conta da <strong className="font-semibold text-foreground">{nomeEmpresa}</strong> está criada.
                </>
              ) : (
                "Sua conta está criada."
              )}{" "}
              Antes de começar, assista à visão geral do crmatacado exp: em poucos minutos você conhece o chat, o
              funil de vendas, os contatos e as campanhas.
            </p>
          </div>

          {/* A largura acompanha a altura da janela, para o botão aparecer sem rolar a tela.
              Atrás do vídeo, um brilho nas cores do tema que pulsa devagar. */}
          <div className="relative mx-auto w-[min(100%,calc(44svh*16/9))] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-90 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:delay-500">
            <div
              aria-hidden
              className="absolute -inset-2 rounded-3xl bg-gradient-to-r from-chart-2/40 via-chart-3/40 to-chart-4/40 blur-2xl motion-safe:animate-pulse"
            />
            <iframe
              src={PLAYER_DE_BOAS_VINDAS}
              title="Vídeo de visão geral do CRM"
              allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture"
              allowFullScreen
              className="relative block aspect-video w-full rounded-xl border bg-muted"
            />
          </div>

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
