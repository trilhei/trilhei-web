import type { Texts } from '../en'

export const focus: Texts['focus'] = {
  timer: 'Timer de foco',
  periods: { focus: 'Foco', shortBreak: 'Pausa curta', longBreak: 'Pausa longa' },
  statuses: {
    focus: { stopped: 'Hora de focar', running: 'Em foco', paused: 'Foco pausado' },
    shortBreak: { stopped: 'Hora da pausa curta', running: 'Pausa curta', paused: 'Pausa curta parada' },
    longBreak: { stopped: 'Hora da pausa longa', running: 'Pausa longa', paused: 'Pausa longa parada' },
  },
  focusNow: 'Foco agora',
  now: (step) => `Agora: ${step}`,
  restart: 'Reiniciar',
  skipToBreak: 'Pular para a pausa',
  backToFocus: 'Voltar ao foco',
  endFocus: 'Encerrar foco',
  endBreak: 'Encerrar pausa',
  focusFor: (minutes) => `Focar por ${minutes} min`,
  focusMinutes: 'Minutos de foco',
  minutes: (n) => `${n} minutos`,
  taskCompleted: 'Tarefa concluída. Reabra na lista para usar o timer.',

  stepOf: (step, total) => `Etapa ${step} de ${total}`,
  stepsCompleted: 'Etapas concluídas',
  completeStep: 'Concluir etapa',
  completeTask: 'Concluir tarefa',

  pomodorosDone: (done, estimated) => `${done} de ${estimated} ${estimated === 1 ? 'pomodoro' : 'pomodoros'}`,
  estimatedPomodoros: 'Pomodoros estimados',
  decreaseEstimate: 'Diminuir pomodoros estimados',
  increaseEstimate: 'Aumentar pomodoros estimados',
  sessionsCompleted: (done, estimated) =>
    `${done} de ${estimated} ${estimated === 1 ? 'foco concluído' : 'focos concluídos'}`,

  phoneFaceDown: 'Vire a tela do celular para baixo',
  phoneOutOfReach: 'Deixe o celular longe',
  recall: 'Do que você se lembra? Diga três coisas sem olhar',
  breakIdeas: [
    'Alongue-se ou caminhe um pouco',
    'Olhe pela janela',
    'Beba um pouco de água',
    'Feche os olhos por um minuto',
  ],
  breakSuggestion: (idea) => `${idea}. Deixe as redes para depois.`,

  focusEnded: 'Foco concluído!',
  timeForBreak: {
    shortBreak: (minutes) => `Hora da pausa curta: ${minutes} minutos.`,
    longBreak: (minutes) => `Hora da pausa longa: ${minutes} minutos.`,
  },
  breakEnded: 'A pausa acabou!',
  timeToFocus: (minutes) => `Hora de focar de novo por ${minutes} minutos.`,

  backgroundNoise: 'Ruído de fundo',
  noises: { pink: 'Rosa', white: 'Branco', brown: 'Marrom' },
  volume: 'Volume',

  weeklySummary: 'Resumo da semana',
  previousWeek: 'Semana anterior',
  nextWeek: 'Próxima semana',
  weekRange: (from, until) => `${from} a ${until}`,
  nothingRecorded: 'Nada registrado nesta semana.',
  focusTime: 'Tempo de foco',
  focusTimePerDay: 'Tempo de foco por dia',
  hours: (n) => `${n} h`,
  tasksCompleted: (n) => (n === 1 ? 'Tarefa concluída' : 'Tarefas concluídas'),
  whatYouDid: 'O que você fez',
  deleted: 'Apagada',
  notCompleted: 'Não concluída',
  times: (n) => `${n} vezes`,
  estimated: (n) => (n === 1 ? '1 previsto' : `${n} previstos`),
  done: (n) => (n === 1 ? '1 feito' : `${n} feitos`),
  reviewDone: (n) => (n === 1 ? '1 foco feito' : `${n} focos feitos`),
}
