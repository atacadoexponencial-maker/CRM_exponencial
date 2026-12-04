"use client"

import { useEffect, useRef } from "react"

// Chuva curta de confete na entrada da tela de boas-vindas. Só enfeite: não recebe
// clique, some sozinha em poucos segundos e não roda para quem pede menos movimento
// no aparelho. As cores vêm do tema (variáveis do CSS), não ficam escritas aqui.
const CORES_DO_TEMA = ["--chart-2", "--chart-3", "--chart-4", "--primary", "--sucesso"]
const DURACAO_MS = 4200

type Pedaco = { x: number; y: number; vx: number; vy: number; giro: number; vGiro: number; largura: number; altura: number; cor: string }

export function Confete() {
  const tela = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = tela.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const estilo = getComputedStyle(canvas)
    const cores = CORES_DO_TEMA.map((v) => estilo.getPropertyValue(v).trim()).filter(Boolean)
    if (cores.length === 0) return

    const escala = Math.min(window.devicePixelRatio || 1, 2)
    const largura = window.innerWidth
    const altura = window.innerHeight
    canvas.width = largura * escala
    canvas.height = altura * escala
    ctx.scale(escala, escala)

    // Dois jatos, um de cada canto de baixo, apontados para o meio da tela.
    const quantidade = largura < 640 ? 70 : 140
    const pedacos: Pedaco[] = Array.from({ length: quantidade }, (_, i) => {
      const daEsquerda = i % 2 === 0
      const angulo = (daEsquerda ? -60 : -120) + (Math.random() * 40 - 20)
      const forca = (altura / 55) * (0.6 + Math.random() * 0.7)
      const rad = (angulo * Math.PI) / 180
      return {
        x: daEsquerda ? 0 : largura,
        y: altura,
        vx: Math.cos(rad) * forca,
        vy: Math.sin(rad) * forca,
        giro: Math.random() * Math.PI,
        vGiro: (Math.random() - 0.5) * 0.3,
        largura: 6 + Math.random() * 6,
        altura: 4 + Math.random() * 4,
        cor: cores[i % cores.length],
      }
    })

    const inicio = performance.now()
    let quadro = 0
    const desenhar = (agora: number) => {
      const passado = agora - inicio
      ctx.clearRect(0, 0, largura, altura)
      if (passado > DURACAO_MS) return
      // Some aos poucos no último segundo.
      ctx.globalAlpha = Math.min(1, (DURACAO_MS - passado) / 1000)
      for (const p of pedacos) {
        p.vy += 0.22
        p.vx *= 0.99
        p.x += p.vx
        p.y += p.vy
        p.giro += p.vGiro
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.giro)
        ctx.fillStyle = p.cor
        ctx.fillRect(-p.largura / 2, -p.altura / 2, p.largura, p.altura * Math.abs(Math.cos(p.giro * 2)) + 1)
        ctx.restore()
      }
      quadro = requestAnimationFrame(desenhar)
    }
    quadro = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(quadro)
  }, [])

  return <canvas ref={tela} aria-hidden className="pointer-events-none fixed inset-0 z-10 size-full" />
}
