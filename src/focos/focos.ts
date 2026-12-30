import { minutosDeFoco } from '../pomodoro/pomodoro'
import type { FocusMinutes } from '../pomodoro/pomodoro'

export type FocusSession = { id: string; taskId: string; title: string; em: string; minutos: FocusMinutes }

const ehTexto = (value: unknown) => typeof value === 'string' && value !== ''

type FinishedFocus = { taskId: string; title: string; instante: number; minutos: FocusMinutes }

export function criarFoco({ taskId, title, instante, minutos }: FinishedFocus): FocusSession {
  return { id: `${taskId}:${instante}`, taskId, title, em: new Date(instante).toISOString(), minutos }
}

export function normalizarFocos(raw: unknown): FocusSession[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (foco) =>
        typeof foco === 'object' &&
        foco !== null &&
        ehTexto(foco.id) &&
        ehTexto(foco.taskId) &&
        typeof foco.title === 'string' &&
        typeof foco.em === 'string' &&
        !Number.isNaN(Date.parse(foco.em)),
    )
    .map(({ id, taskId, title, em, minutos }) => ({ id, taskId, title, em, minutos: minutosDeFoco(minutos) }))
}

export function juntarFocos(atuais: FocusSession[], novos: FocusSession[]) {
  const porId = new Map(atuais.map((foco) => [foco.id, foco]))
  for (const foco of novos) {
    if (!porId.has(foco.id)) porId.set(foco.id, foco)
  }
  return porId.size === atuais.length ? atuais : [...porId.values()]
}
