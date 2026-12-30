import { sugestaoDaPausa } from './mensagens'
import { PAUSAS, ROTULOS, formatarMmSs, naoComecou } from './pomodoro'
import type { FocusMinutes, TimerPeriod, TimerState } from './pomodoro'

const SITUACOES = {
  foco: { parado: 'Ready to focus', rodando: 'Focusing', pausado: 'Focus paused' },
  pausaCurta: { parado: 'Ready for a short break', rodando: 'Short break', pausado: 'Short break paused' },
  pausaLonga: { parado: 'Ready for a long break', rodando: 'Long break', pausado: 'Long break paused' },
}

export function situacaoDoTimer(estado: TimerState) {
  if (estado.rodando) return SITUACOES[estado.periodo].rodando
  return SITUACOES[estado.periodo][naoComecou(estado) ? 'parado' : 'pausado']
}

export function mensagemDoAviso(
  terminado: TimerPeriod,
  proximo: TimerPeriod,
  minutos: FocusMinutes,
  focosConcluidos: number,
) {
  if (terminado === 'foco' && proximo !== 'foco') {
    return {
      titulo: 'Focus complete!',
      corpo: `Time for a ${ROTULOS[proximo].toLowerCase()}: ${PAUSAS[proximo] / 60_000} minutes. ${sugestaoDaPausa(focosConcluidos)}`,
    }
  }
  return { titulo: 'Break is over!', corpo: `Time to focus again for ${minutos} minutes.` }
}

export function tituloDaAba(restanteMs: number, periodo: TimerPeriod) {
  return `${formatarMmSs(restanteMs)} · ${ROTULOS[periodo]}`
}
