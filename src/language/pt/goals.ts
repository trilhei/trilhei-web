import type { Texts } from '../en'

const steps = (n: number) => `${n} ${n === 1 ? 'etapa' : 'etapas'}`
const modules = (n: number) => `${n} ${n === 1 ? 'módulo' : 'módulos'}`

export const goals: Texts['goals'] = {
  noGoals: 'Nenhuma meta ainda. Adicione um curso ou um projeto e faça um pouco por dia.',
  corrupted:
    'Não foi possível abrir suas metas. Uma cópia dos dados com defeito ficou neste navegador. Suas tarefas estão seguras.',
  newGoal: 'Nova meta',
  notFinished: 'Não terminadas',

  steps,
  progress: (done, total) => `${done} de ${steps(total)}`,
  moduleProgress: (done, total) => `${done} de ${total}`,
  until: (date) => `Até ${date}`,
  endsAround: (date) => `Termina por volta de ${date}`,
  endsLate: (date, deadline) => `Termina por volta de ${date}, depois do prazo de ${deadline}`,
  thisWeek: (end, n) => `${end}, ${steps(n)} nesta semana`,

  noPace: 'Sem ritmo diário',
  pace: (perDay, days) => `${steps(perDay)} por dia, ${days}`,
  everyDay: 'todos os dias',
  workdays: (first, last) => `de ${first} a ${last}`,
  stepsPerDay: 'Etapas por dia',
  noSteps: 'Nenhuma',
  days: 'Dias',
  goesToToday: 'A próxima etapa vai para Hoje nesses dias.',
  staysOutOfToday: 'As etapas não vão para Hoje sozinhas.',

  period: 'Período',
  periods: { week: 'Semana', month: 'Mês', year: 'Ano' },
  thisPeriod: { week: 'Esta semana', month: 'Este mês', year: 'Este ano' },
  nextPeriod: { week: 'Próxima semana', month: 'Próximo mês', year: 'Próximo ano' },
  untilDate: (date) => `até ${date}`,
  periodUntil: (period, date) => `${period}, até ${date}`,

  name: 'Nome',
  nameMissing: 'Escreva o nome da meta.',
  stepsExample: '# Módulo 1\nPrimeira etapa\nSegunda etapa',
  stepsHelp: 'Uma etapa por linha. Comece com # para dar nome a um módulo.',
  preview: (moduleCount, stepCount) =>
    moduleCount === 0 ? steps(stepCount) : `${modules(moduleCount)}, ${steps(stepCount)}`,
  lineTooLong: (line, limit) => `A linha ${line} tem mais de ${limit} caracteres.`,
  listTooLong: (total, limit) => `A lista tem ${total} etapas. O limite é ${limit}.`,
  goalTooLong: (total, limit) => `A meta ficaria com ${total} etapas. O limite é ${limit}.`,

  goalProgress: 'Andamento da meta',
  ended: (date) => `Esta meta terminou em ${date}. Edite para escolher outro período, conclua ou apague.`,
  complete: 'Concluir meta',
  reopen: 'Reabrir meta',
  oneMoreStep: 'Mais uma etapa',
  edit: 'Editar meta',
  delete: 'Apagar meta',
  deleted: 'Meta apagada',
  notFound: 'Meta não encontrada',
  backToGoals: 'Voltar para as metas',

  breakIntoSteps: 'Dividir em etapas',
  editSteps: 'Editar etapas',
  finishEditing: 'Terminar edição',
  newSteps: 'Novas etapas',
  addSteps: 'Adicionar etapas',
  moduleName: (name) => `Módulo: ${name}`,
  stepName: (name) => `Etapa: ${name}`,
  moveUp: (name) => `Mover para cima: ${name}`,
  moveDown: (name) => `Mover para baixo: ${name}`,
  deleteModule: (name) => `Apagar módulo: ${name}`,
  moduleDeleted: 'Módulo apagado',
  stepDeleted: 'Etapa apagada',

  calendar: 'Calendário',
  previousMonth: 'Mês anterior',
  nextMonth: 'Próximo mês',
  done: 'Feita',
  planned: 'Planejada',
  daySteps: (date, done, planned) =>
    date +
    (done > 0 ? `, ${done} ${done === 1 ? 'feita' : 'feitas'}` : '') +
    (planned > 0 ? `, ${planned} ${planned === 1 ? 'planejada' : 'planejadas'}` : ''),
  doneFor: (goal) => `${goal}, feita`,
  plannedFor: (goal) => `${goal}, planejada`,
  emptyDay: 'Nenhuma etapa neste dia.',
}
