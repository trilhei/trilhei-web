const steps = (n: number) => `${n} ${n === 1 ? 'step' : 'steps'}`
const modules = (n: number) => `${n} ${n === 1 ? 'module' : 'modules'}`

export const goals = {
  // Lista
  noGoals: 'No goals yet. Add a course or a project, and do a little every day.',
  corrupted:
    'Your goals could not be opened. A copy of the damaged data was kept in this browser. Your tasks are safe.',
  newGoal: 'New goal',
  notFinished: 'Not finished',

  // Andamento e previsão
  steps,
  progress: (done: number, total: number) => `${done} of ${steps(total)}`,
  moduleProgress: (done: number, total: number) => `${done} of ${total}`,
  until: (date: string) => `Until ${date}`,
  endsAround: (date: string) => `Ends around ${date}`,
  endsLate: (date: string, deadline: string) => `Ends around ${date}, after ${deadline}`,
  thisWeek: (end: string, n: number) => `${end}, ${steps(n)} this week`,

  // Ritmo. `days` já vem escrito, como "Mon, Sat" ou um dos dois textos abaixo
  noPace: 'No daily pace',
  pace: (perDay: number, days: string) => `${steps(perDay)} a day, ${days}`,
  everyDay: 'every day',
  workdays: (first: string, last: string) => `${first} to ${last}`,
  stepsPerDay: 'Steps per day',
  noSteps: 'None',
  days: 'Days',
  goesToToday: 'The next step goes to Today on these days.',
  staysOutOfToday: 'Steps will not go to Today by themselves.',

  // Período
  period: 'Period',
  periods: { week: 'Week', month: 'Month', year: 'Year' },
  thisPeriod: { week: 'This week', month: 'This month', year: 'This year' },
  nextPeriod: { week: 'Next week', month: 'Next month', year: 'Next year' },
  untilDate: (date: string) => `until ${date}`,
  periodUntil: (period: string, date: string) => `${period}, until ${date}`,

  // Formulário
  name: 'Name',
  nameMissing: 'Enter a goal name.',
  stepsExample: '# Module 1\nFirst step\nSecond step',
  stepsHelp: 'One step per line. Start a line with # to name a module.',
  preview: (moduleCount: number, stepCount: number) =>
    moduleCount === 0 ? steps(stepCount) : `${modules(moduleCount)}, ${steps(stepCount)}`,
  lineTooLong: (line: number, limit: number) => `Line ${line} is longer than ${limit} characters.`,
  listTooLong: (total: number, limit: number) => `The list has ${total} steps. The limit is ${limit}.`,
  goalTooLong: (total: number, limit: number) => `The goal would have ${total} steps. The limit is ${limit}.`,

  // Uma meta
  goalProgress: 'Goal progress',
  ended: (date: string) => `This goal ended on ${date}. Edit it to choose a new period, complete it, or delete it.`,
  complete: 'Complete goal',
  reopen: 'Reopen goal',
  oneMoreStep: 'One more step',
  edit: 'Edit goal',
  delete: 'Delete goal',
  deleted: 'Goal deleted',
  notFound: 'Goal not found',
  backToGoals: 'Back to goals',

  // Editar etapas
  breakIntoSteps: 'Break into steps',
  editSteps: 'Edit steps',
  finishEditing: 'Finish editing',
  newSteps: 'New steps',
  addSteps: 'Add steps',
  moduleName: (name: string) => `Module: ${name}`,
  stepName: (name: string) => `Step: ${name}`,
  moveUp: (name: string) => `Move up: ${name}`,
  moveDown: (name: string) => `Move down: ${name}`,
  deleteModule: (name: string) => `Delete module: ${name}`,
  moduleDeleted: 'Module deleted',
  stepDeleted: 'Step deleted',

  // Calendário
  calendar: 'Calendar',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  done: 'Done',
  planned: 'Planned',
  daySteps: (date: string, done: number, planned: number) =>
    date + (done > 0 ? `, ${done} done` : '') + (planned > 0 ? `, ${planned} planned` : ''),
  doneFor: (goal: string) => `${goal}, done`,
  plannedFor: (goal: string) => `${goal}, planned`,
  emptyDay: 'No steps on this day.',
}
