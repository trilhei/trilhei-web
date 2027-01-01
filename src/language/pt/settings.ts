import type { Texts } from '../en'

const tasks = (n: number) => `${n} ${n === 1 ? 'tarefa' : 'tarefas'}`

export const settings: Texts['settings'] = {
  // Barra do app e cabeçalho
  main: 'Principal',
  tasks: 'Tarefas',
  summary: 'Resumo',
  back: 'Voltar',

  // Menu
  settings: 'Configurações',
  about: 'Sobre o app',
  language: 'Idioma',
  languageFailed: 'Não deu para trocar o idioma. Confira a internet e tente de novo.',
  colors: 'Cores',
  themes: { default: 'Cinza', light: 'Claro', dark: 'Escuro', dracula: 'Dracula' },

  // Cópia dos dados
  exportFile: 'Exportar',
  merge: 'Juntar',
  replace: 'Substituir',
  replaceAll: 'Sim, substituir tudo',
  backupHas: (total, newItems) => `Esta cópia tem ${tasks(total)}, ${newItems} ${newItems === 1 ? 'nova' : 'novas'}.`,
  withGoals: (n) => `Ela também tem ${n} ${n === 1 ? 'meta' : 'metas'}.`,
  withOwnCards: (n) => `Ela também tem ${n} ${n === 1 ? 'cartão seu' : 'cartões seus'}.`,
  withReviewedCards: (n) => `Ela também tem ${n} ${n === 1 ? 'cartão já revisado' : 'cartões já revisados'}.`,
  confirmReplace: (current, inBackup) =>
    `Isto troca a sua lista atual (${tasks(current)}) pela cópia (${tasks(inBackup)}). Quer mesmo trocar?`,
  downloaded: 'Cópia baixada.',
  importResults: {
    imported: 'Cópia importada.',
    'nothing-changed': 'Falta espaço neste aparelho. Nada foi alterado.',
  },
  leftOut: (parts, button) =>
    `Não houve espaço para: ${parts.join(', ')}. O resto foi importado. Libere espaço e importe o mesmo arquivo de novo nas configurações, com "${button}".`,
  parts: {
    focusSessions: 'histórico de focos',
    goals: 'metas',
    cards: 'seus cartões',
    cardReviews: 'revisões',
    reviewAnswers: 'histórico de respostas',
    reviewPreferences: 'preferências da revisão',
  },
  backupErrors: {
    'not-a-backup': 'Este arquivo não é uma cópia do Task Manager.',
    'newer-version': 'Este arquivo é de uma versão mais nova do app.',
  },

  // O app vazio, para quem já tem dados em outro lugar
  bringTitle: 'Já usa o app em outro endereço ou aparelho?',
  bringHow: 'Lá, exporte seus dados nas configurações. Depois, importe o arquivo aqui.',
  chooseFile: 'Escolher arquivo',
  fileHasTitle: 'Este arquivo tem:',
  fileHas: {
    tasks,
    goals: (n) => `${n} ${n === 1 ? 'meta' : 'metas'}`,
    cards: (n) => `${n} ${n === 1 ? 'cartão seu' : 'cartões seus'}`,
    cardReviews: (n) => `${n} ${n === 1 ? 'cartão revisado' : 'cartões revisados'}`,
    focusSessions: (n) => `${n} ${n === 1 ? 'foco' : 'focos'}`,
  },

  // Avisos
  newVersion: 'Há uma nova versão do app.',
  update: 'Atualizar',
  notSaved: 'Sua última mudança não foi salva. O espaço deste navegador pode ter acabado.',
  testSite: 'Site de teste. O que você salvar aqui pode ser apagado.',

  // Sobre o app
  purpose: 'Este app ajuda você a decidir onde pôr a atenção agora e a fazer uma coisa por vez, com pausas.',
  stages: [
    ['Escreva a tarefa', 'Um título curto basta. A descrição pode vir depois, nos detalhes da tarefa.'],
    [
      'Planeje o dia',
      'Uma tarefa nova fica para hoje e se repete todo dia, se você não mudar. Arraste as tarefas entre Hoje e Depois, ou use o botão de cada uma. O que ficar aberto continua lá amanhã.',
    ],
    [
      'Alcance uma meta maior',
      'Abra Metas, no alto, e cole as etapas de um curso ou projeto. Nos dias que você escolher, a próxima etapa vai para Hoje.',
    ],
    ['Divida em etapas', 'Liste as etapas nos detalhes da tarefa. O app sempre destaca a próxima.'],
    [
      'Comece o foco',
      'Escolha de 5 a 30 minutos para uma só tarefa. O tempo continua mesmo se você sair da página. Você também pode ligar um ruído de fundo.',
    ],
    ['Faça uma pausa', 'Depois de cada foco vem uma pausa de 5 minutos e, a cada 4 focos, uma de 15 minutos.'],
    [
      'Termine',
      'Conclua as etapas e a tarefa no próprio painel. Terminou antes? Pule para a pausa, e o foco ainda conta.',
    ],
    [
      'Revise o que você estuda',
      'Abra Revisão, no alto, escolha um assunto e um nível e responda alguns cartões. Cada um volta depois, para você lembrar por mais tempo. Para estudar com as suas anotações, importe-as em Seus cartões. Em uma tarefa sem cartões, ligue Tarefa de estudo nos detalhes dela.',
    ],
  ],
  aboutData:
    'Suas tarefas, metas e revisões ficam só neste navegador. Abra as configurações e exporte uma cópia para guardar em segurança ou levar para outro aparelho.',
  aboutInstall:
    'Para usar como um aplicativo, abra o menu do navegador e escolha Instalar ou Adicionar à tela inicial. Depois da primeira visita, ele abre até sem internet.',
}
