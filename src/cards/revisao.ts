import { addDays } from '../lib/dates'

export const PASSOS = [1, 3, 7, 15, 30, 60] as const

export type ReviewInterval = (typeof PASSOS)[number]

export type CardFormat = 'alternativas' | 'verdadeiro-falso' | 'flashcards'

export type CardReview = { passo: number; proxima: string; ultima: string; vezes: number; erros: number }

export type ReviewStatus = 'novo' | 'vencido' | 'treino'

const ULTIMO_PASSO = PASSOS.length - 1
// Metade dos chutes acerta em verdadeiro ou falso, então ele não leva o cartão além de 7 dias
const LIMITE_VERDADEIRO_FALSO = 2

export function situacao(registro: CardReview | undefined, today: string): ReviewStatus {
  if (registro === undefined) return 'novo'
  return registro.proxima <= today ? 'vencido' : 'treino'
}

function proximoPasso(passo: number, certo: boolean, formato: CardFormat) {
  if (!certo) return 0
  const limit = formato === 'verdadeiro-falso' ? Math.max(LIMITE_VERDADEIRO_FALSO, passo) : ULTIMO_PASSO
  return Math.min(passo + 1, limit)
}

export function responder(
  registro: CardReview | undefined,
  { certo, formato, today }: { certo: boolean; formato: CardFormat; today: string },
) {
  if (situacao(registro, today) === 'treino') return registro
  const { passo: atual, vezes, erros } = registro ?? { passo: 0, vezes: 0, erros: 0 }
  const passo = proximoPasso(atual, certo, formato)
  return {
    passo,
    proxima: addDays(today, PASSOS[passo] ?? PASSOS[0]),
    ultima: today,
    vezes: vezes + 1,
    erros: erros + (certo ? 0 : 1),
  }
}

// Ler devagar não é esquecer: o passo fica. Volta só amanhã porque a pessoa acabou de ler a resposta
export function esgotarTempo(registro: CardReview | undefined, today: string) {
  if (situacao(registro, today) !== 'vencido') return registro
  return { ...registro, proxima: addDays(today, 1), ultima: today }
}
