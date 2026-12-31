import type { Texts } from '../en'
import type { Place } from '../en/tasks'

const where = ({ section, position, total }: Place) =>
  `${section === undefined ? '' : `${section}, `}posição ${position} de ${total}`

export const tasks: Texts['tasks'] = {
  // Lista
  later: 'Depois',
  doneToday: 'Concluídas hoje',
  noTasks: 'Nenhuma tarefa ainda. Adicione a primeira aqui em cima!',
  dragToToday: 'Arraste uma tarefa para cá, ou toque no sol dela, para fazer hoje.',
  dropForLater: 'Solte aqui para fazer depois.',
  progress: (done, total) =>
    done === total ? 'Tudo feito por hoje' : `${done} de ${total} ${total === 1 ? 'concluída' : 'concluídas'}`,
  yesterday: 'Ontem',
  earlier: 'Antes',

  // Adicionar uma tarefa
  addTask: 'Nova tarefa',
  taskTitle: 'Título da tarefa',
  add: 'Adicionar',
  titleMissing: 'Escreva o título da tarefa.',

  // Prazo e repetição
  dueDate: 'Prazo',
  noDueDate: 'Sem prazo',
  removeDueDate: 'Tirar o prazo',
  overdue: 'Atrasada',
  dueToday: 'Para hoje',
  due: (date) => `Para ${date}`,
  repeat: 'Repetição',
  noRepeat: 'Não repetir',
  repetitions: { daily: 'Todo dia', weekdays: 'Dias úteis', weekly: 'Toda semana', monthly: 'Todo mês' },

  // Tarefa na lista
  complete: (name) => `Concluída: ${name}`,
  doToday: 'Fazer hoje',
  moveToLater: 'Mover para Depois',
  fromDaysAgo: (days) => (days === 1 ? 'De ontem' : `De ${days} dias atrás`),
  pendingFor: (days) => `Pendente há ${days} ${days === 1 ? 'dia' : 'dias'}`,

  // Prioridade
  priority: 'Prioridade',
  priorities: { high: 'Alta', medium: 'Média', low: 'Baixa' },
  priorityNames: { high: 'Prioridade alta', medium: 'Prioridade média', low: 'Prioridade baixa' },

  // Detalhes
  editTitle: 'Editar título',
  title: 'Título',
  description: 'Descrição',
  addDescription: 'Adicionar uma descrição',
  studyTopic: 'Estudar este assunto',
  studyTask: 'Tarefa de estudo',
  aboutStudy: 'Ajuda a lembrar depois de cada foco e a revisar mais tarde.',
  created: (dateAndTime) => `Criada em ${dateAndTime}`,
  deleteTask: 'Apagar tarefa',
  notFound: 'Tarefa não encontrada',
  backToList: 'Voltar para a lista',

  // Etapas
  stepsDone: 'Etapas feitas',
  stepCount: (done, total) => `${done} de ${total}`,
  noSteps: 'Divida a tarefa em etapas para acompanhar o andamento.',
  newStep: 'Nova etapa',
  // Curto, para o convite do campo ao lado caber em 320 px
  addStep: 'Adicionar',
  stepMissing: 'Escreva a etapa.',

  // Avisos com Desfazer
  deleted: 'Tarefa apagada',
  movedToTomorrow: 'Adiada para amanhã',
  reviewSetForTomorrow: 'Revisão marcada para amanhã',
  reviewSetFor: (date) => `Revisão marcada para ${date}`,

  // Revisão de uma tarefa de estudo. O prefixo daqui também está em `tasks/review.ts`, que o reconhece
  reviewOf: (title) => `Revisão: ${title}`,
  reviewAgain: 'Revisar de novo?',
  reviewIn: (days) => (days === 1 ? 'Amanhã' : `Em ${days} dias`),
  noReview: 'Sem revisão',

  // Arrastar, para leitor de tela
  drag: (name) => `Arrastar: ${name}`,
  sortable: 'arrastável',
  dragInstructions:
    'Para pegar um item, aperte espaço. Com ele na mão, use as setas para mover. Aperte espaço de novo para soltar no lugar novo, ou Esc para cancelar.',
  pickedUp: (name, place) => `Você pegou ${name}: ${where(place)}.`,
  movedOver: (name, place) => `${name}: ${where(place)}.`,
  dropped: (name, place) => `Você soltou ${name}: ${where(place)}.`,
  staysInPlace: (name) => `Soltar aqui deixa ${name} no mesmo lugar.`,
  wentBack: (name, place) => `${name} voltou: ${where(place)}.`,
}
