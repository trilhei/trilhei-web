import { yearIfDifferent, dayOf, monthAndDay, msOfDay, addDays } from '../lib/dates'

export const REPETICOES = {
  diaria: 'Every day',
  uteis: 'Weekdays',
  semanal: 'Every week',
  mensal: 'Every month',
}

const diaDoMes = (day) => Number(day.slice(8, 10))

const diaDaSemana = (day) => new Date(msOfDay(day)).getUTCDay()

// O dia em que a rotina acontece. Adiar muda só o prazo, e a próxima volta a este dia
export function diaDaRotina(repeat, dueDate) {
  return {
    repeatDay: repeat === 'mensal' ? diaDoMes(dueDate) : null,
    repeatWeekday: repeat === 'semanal' ? diaDaSemana(dueDate) : null,
  }
}

export function venceAteHoje(task, today) {
  return Boolean(task.dueDate) && task.dueDate <= today
}

export function textoDoPrazo(day, today) {
  return day === today ? 'Due today' : `Due ${monthAndDay(day)}${yearIfDifferent(day, today)}`
}

export function seloDePrazo(task, today) {
  if (!task.dueDate || task.iscompleted) return null
  if (task.dueDate < today) return { texto: 'Overdue', urgente: true }
  return { texto: textoDoPrazo(task.dueDate, today), urgente: task.dueDate === today }
}

function proximoDiaUtil(day) {
  const seguinte = addDays(day, 1)
  const noFimDeSemana = [0, 6].includes(diaDaSemana(seguinte))
  return noFimDeSemana ? proximoDiaUtil(seguinte) : seguinte
}

function proximoMes(referencia, diaDesejado) {
  const [ano, mes] = referencia.split('-').map(Number)
  const noMes = (deslocamento) => {
    const ultimo = new Date(Date.UTC(ano, mes + deslocamento, 0)).getUTCDate()
    return dayOf(Date.UTC(ano, mes - 1 + deslocamento, Math.min(diaDesejado, ultimo)))
  }
  return noMes(0) > referencia ? noMes(0) : noMes(1)
}

export function proximaData({ dueDate, repeat, repeatDay, repeatWeekday }, today) {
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
