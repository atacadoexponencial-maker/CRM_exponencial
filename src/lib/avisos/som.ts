// B65-06: o toque dos avisos. Só roda no navegador.
//
// O som é gerado na hora (duas notas curtas), sem arquivo de áudio para baixar.
// O navegador só deixa tocar depois que a pessoa clicou em algo na página: até lá o
// toque não sai, e nada fica guardado para tocar atrasado.

/** Chegadas dentro deste intervalo tocam uma vez só. */
export const INTERVALO_ENTRE_TOQUES_MS = 3000

const NOTAS = [
  { frequencia: 880, comeca: 0, dura: 0.16 },
  { frequencia: 1174.66, comeca: 0.12, dura: 0.28 },
]
const VOLUME = 0.12

type JanelaComAudio = Window & { webkitAudioContext?: typeof AudioContext }

let contexto: AudioContext | null = null

function tocarNotas(ctx: AudioContext) {
  const agora = ctx.currentTime
  for (const nota of NOTAS) {
    const oscilador = ctx.createOscillator()
    const ganho = ctx.createGain()
    oscilador.type = "sine"
    oscilador.frequency.value = nota.frequencia
    const inicio = agora + nota.comeca
    ganho.gain.setValueAtTime(0.0001, inicio)
    ganho.gain.exponentialRampToValueAtTime(VOLUME, inicio + 0.015)
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + nota.dura)
    oscilador.connect(ganho).connect(ctx.destination)
    oscilador.start(inicio)
    oscilador.stop(inicio + nota.dura + 0.02)
  }
}

/** Toca o som curto de aviso. Nunca lança: som que não sai não pode quebrar a tela. */
export function tocarSomDeAviso(): void {
  try {
    if (typeof window === "undefined") return
    // Antes do primeiro clique o navegador segura o som; não deixa nada na fila
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return
    const Contexto = window.AudioContext ?? (window as JanelaComAudio).webkitAudioContext
    if (!Contexto) return
    contexto ??= new Contexto()
    const ctx = contexto
    if (ctx.state === "running") {
      tocarNotas(ctx)
      return
    }
    const pedido = Date.now()
    ctx
      .resume()
      .then(() => {
        // Se o navegador demorou a liberar, o aviso já ficou velho
        if (ctx.state === "running" && Date.now() - pedido < 1000) tocarNotas(ctx)
      })
      .catch(() => {})
  } catch {
    // sem som
  }
}

/**
 * Devolve a função que toca respeitando o intervalo: várias chegadas seguidas tocam uma
 * vez só.
 */
export function criarToque(tocar: () => void = tocarSomDeAviso, agora: () => number = Date.now): () => void {
  let ultimo = Number.NEGATIVE_INFINITY
  return () => {
    const instante = agora()
    if (instante - ultimo < INTERVALO_ENTRE_TOQUES_MS) return
    ultimo = instante
    tocar()
  }
}
