export const focus = {
  // O timer. O nome de cada período também vai no título da aba
  timer: 'Focus timer',
  periods: { focus: 'Focus', shortBreak: 'Short break', longBreak: 'Long break' },
  statuses: {
    focus: { stopped: 'Ready to focus', running: 'Focusing', paused: 'Focus paused' },
    shortBreak: { stopped: 'Ready for a short break', running: 'Short break', paused: 'Short break paused' },
    longBreak: { stopped: 'Ready for a long break', running: 'Long break', paused: 'Long break paused' },
  },
  focusNow: 'Focus now',
  now: (step: string) => `Now: ${step}`,
  restart: 'Restart',
  skipToBreak: 'Skip to break',
  backToFocus: 'Back to focus',
  endFocus: 'End focus',
  endBreak: 'End break',
  focusFor: (minutes: number) => `Focus for ${minutes} min`,
  focusMinutes: 'Focus minutes',
  minutes: (n: number) => `${n} minutes`,
  taskCompleted: 'Task completed. Reopen it in the list to use the timer.',

  // O painel da tarefa em andamento
  stepOf: (step: number, total: number) => `Step ${step} of ${total}`,
  stepsCompleted: 'Steps completed',
  completeStep: 'Complete step',
  completeTask: 'Complete task',

  // Os pomodoros da tarefa
  pomodorosDone: (done: number, estimated: number) => `${done} of ${estimated} pomodoros`,
  estimatedPomodoros: 'Estimated pomodoros',
  decreaseEstimate: 'Decrease estimated pomodoros',
  increaseEstimate: 'Increase estimated pomodoros',
  sessionsCompleted: (done: number, estimated: number) => `${done} of ${estimated} focus sessions completed`,

  // As mensagens durante a sessão
  phoneFaceDown: 'Put your phone face down',
  phoneOutOfReach: 'Keep your phone out of reach',
  recall: 'What do you remember? Name three things without looking',
  breakIdeas: [
    'Stretch or walk a little',
    'Look out of the window',
    'Drink some water',
    'Close your eyes for a minute',
  ],
  breakSuggestion: (idea: string) => `${idea}. Leave the feeds for later.`,

  // Os avisos do fim de cada período
  focusEnded: 'Focus complete!',
  timeForBreak: {
    shortBreak: (minutes: number) => `Time for a short break: ${minutes} minutes.`,
    longBreak: (minutes: number) => `Time for a long break: ${minutes} minutes.`,
  },
  breakEnded: 'Break is over!',
  timeToFocus: (minutes: number) => `Time to focus again for ${minutes} minutes.`,

  // O ruído de fundo
  backgroundNoise: 'Background noise',
  noises: { pink: 'Pink', white: 'White', brown: 'Brown' },
  volume: 'Volume',

  // O resumo da semana
  weeklySummary: 'Weekly summary',
  previousWeek: 'Previous week',
  nextWeek: 'Next week',
  weekRange: (from: string, until: string) => `${from} to ${until}`,
  nothingRecorded: 'Nothing recorded this week.',
  focusTime: 'Focus time',
  focusTimePerDay: 'Focus time per day',
  hours: (n: number) => `${n} h`,
  tasksCompleted: (n: number): string => (n === 1 ? 'Task completed' : 'Tasks completed'),
  whatYouDid: 'What you did',
  deleted: 'Deleted',
  notCompleted: 'Not completed',
  times: (n: number) => `${n} times`,
  estimated: (n: number) => `estimated ${n}`,
  done: (n: number) => `did ${n}`,
  reviewDone: (n: number) => `Did ${n}`,
}
