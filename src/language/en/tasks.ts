// Onde a tarefa ou a etapa está na lista. Só as tarefas têm seção
export type Place = { section?: string; position: number; total: number }

const where = ({ section, position, total }: Place) =>
  `${section === undefined ? '' : `${section}, `}position ${position} of ${total}`

export const tasks = {
  // Lista
  later: 'Later',
  doneToday: 'Done today',
  noTasks: 'No tasks yet. Add your first one above!',
  dragToToday: 'Drag a task here, or tap its sun, to do it today.',
  dropForLater: 'Drop here to do it later.',
  progress: (done: number, total: number) => (done === total ? 'All done for today' : `${done} of ${total} done`),
  yesterday: 'Yesterday',
  earlier: 'Earlier',

  // Adicionar uma tarefa
  addTask: 'Add a task',
  taskTitle: 'Task title',
  add: 'Add',
  titleMissing: 'Enter a task title.',

  // Prazo e repetição
  dueDate: 'Due date',
  noDueDate: 'No due date',
  removeDueDate: 'Remove due date',
  overdue: 'Overdue',
  dueToday: 'Due today',
  due: (date: string) => `Due ${date}`,
  repeat: 'Repeat',
  noRepeat: "Don't repeat",
  repetitions: { daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week', monthly: 'Every month' },

  // Tarefa na lista
  complete: (name: string) => `Done: ${name}`,
  doToday: 'Do today',
  moveToLater: 'Move to Later',
  fromDaysAgo: (days: number) => (days === 1 ? 'From yesterday' : `From ${days} days ago`),
  pendingFor: (days: number) => `Pending for ${days} ${days === 1 ? 'day' : 'days'}`,

  // Prioridade
  priority: 'Priority',
  priorities: { high: 'High', medium: 'Medium', low: 'Low' },
  priorityNames: { high: 'High priority', medium: 'Medium priority', low: 'Low priority' },

  // Detalhes
  editTitle: 'Edit title',
  title: 'Title',
  description: 'Description',
  addDescription: 'Add a description',
  studyTopic: 'Study this topic',
  studyTask: 'Study task',
  aboutStudy: 'Helps you recall after each focus and review it later.',
  created: (dateAndTime: string) => `Created ${dateAndTime}`,
  deleteTask: 'Delete task',
  notFound: 'Task not found',
  backToList: 'Back to the list',

  // Etapas
  stepsDone: 'Steps completed',
  stepCount: (done: number, total: number) => `${done} of ${total}`,
  noSteps: 'Break the task into steps to track your progress.',
  newStep: 'New step',
  addStep: 'Add step',
  stepMissing: 'Enter a step.',

  // Avisos com Undo
  deleted: 'Task deleted',
  movedToTomorrow: 'Moved to tomorrow',
  reviewSetForTomorrow: 'Review set for tomorrow',
  reviewSetFor: (date: string) => `Review set for ${date}`,

  // Revisão de uma tarefa de estudo. O prefixo daqui também está em `tasks/review.ts`, que o reconhece
  reviewOf: (title: string) => `Review: ${title}`,
  reviewAgain: 'Review it again?',
  reviewIn: (days: number) => (days === 1 ? 'Tomorrow' : `In ${days} days`),
  noReview: 'No review',

  // Arrastar, para leitor de tela
  drag: (name: string) => `Drag: ${name}`,
  sortable: 'sortable',
  dragInstructions:
    'To pick up a draggable item, press the space bar. While dragging, use the arrow keys to move the item. Press space again to drop the item in its new position, or press escape to cancel.',
  pickedUp: (name: string, place: Place) => `Picked up ${name}: ${where(place)}.`,
  movedOver: (name: string, place: Place) => `${name}: ${where(place)}.`,
  dropped: (name: string, place: Place) => `Dropped ${name}: ${where(place)}.`,
  staysInPlace: (name: string) => `Dropping here keeps ${name} in place.`,
  wentBack: (name: string, place: Place) => `${name} is back: ${where(place)}.`,
}
