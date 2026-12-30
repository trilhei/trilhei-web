import { yearIfDifferent, dayOf, monthAndDay, msOfDay, addDays } from '../lib/dates'

import type { Task } from './model'

export const REPETICOES = {
  diaria: 'Every day',
  uteis: 'Weekdays',
  semanal: 'Every week',
  mensal: 'Every month',
}

export type Repetition = keyof typeof REPETICOES

const diaDoMes = (day: string) => Number(day.slice(8, 10))

const diaDaSemana = (day: string) => new Date(msOfDay(day)).getUTCDay()

// O dia em que a rotina acontece. Adiar muda só o prazo, e a próxima volta a este dia
export function diaDaRotina(repeat: Repetition | null, dueDate: string | null) {
  return {
    repeatDay: repeat === 'mensal' && dueDate !== null ? diaDoMes(dueDate) : null,
    repeatWeekday: repeat === 'semanal' && dueDate !== null ? diaDaSemana(dueDate) : null,
  }
}

export function venceAteHoje(task: Pick<Task, 'dueDate'>, today: string) {
  return task.dueDate !== null && task.dueDate <= today
}

export function textoDoPrazo(day: string, today: string) {
  return day === today ? 'Due today' : `Due ${monthAndDay(day)}${yearIfDifferent(day, today)}`
}

export function seloDePrazo(task: Pick<Task, 'dueDate' | 'iscompleted'>, today: string) {
  if (!task.dueDate || task.iscompleted) return null
  if (task.dueDate < today) return { texto: 'Overdue', urgente: true }
  return { texto: textoDoPrazo(task.dueDate, today), urgente: task.dueDate === today }
}

function proximoDiaUtil(day: string): string {
  const seguinte = addDays(day, 1)
  const noFimDeSemana = [0, 6].includes(diaDaSemana(seguinte))
  return noFimDeSemana ? proximoDiaUtil(seguinte) : seguinte
}

function proximoMes(referencia: string, diaDesejado: number) {
  const ano = Number(referencia.slice(0, 4))
  const mes = Number(referencia.slice(5, 7))
  const noMes = (deslocamento: number) => {
    const ultimo = new Date(Date.UTC(ano, mes + deslocamento, 0)).getUTCDate()
    return dayOf(Date.UTC(ano, mes - 1 + deslocamento, Math.min(diaDesejado, ultimo)))
  }
  return noMes(0) > referencia ? noMes(0) : noMes(1)
}

type Routine = Pick<Task, 'dueDate' | 'repeat'> & Partial<Pick<Task, 'repeatDay' | 'repeatWeekday'>>

export function proximaData({ dueDate, repeat, repeatDay, repeatWeekday }: Routine, today: string) {
  if (dueDate === null) return null
  const referencia = dueDate > today ? dueDate : today
  switch (repeat) {
    case 'diaria':
      return addDays(referencia, 1)
    case 'uteis':
      return proximoDiaUtil(referencia)
    case 'semanal': {
      const faltam = (repeatWeekday ?? diaDaSemana(dueDate)) - diaDaSemana(referencia)
      return addDays(referencia, faltam > 0 ? faltam : faltam + 7)
    }
    case 'mensal':
      return proximoMes(referencia, repeatDay ?? diaDoMes(dueDate))
    default:
      return null
  }
}
