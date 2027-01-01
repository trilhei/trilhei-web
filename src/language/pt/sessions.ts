import type { Texts } from '../en'

const cards = (n: number) => `${n} ${n === 1 ? 'cartão' : 'cartões'}`

export const sessions: Texts['sessions'] = {
  // A sessão, com cartões ou com exercícios
  progress: (done, total) => `${done} de ${total} ${total === 1 ? 'feito' : 'feitos'}`,
  result: 'Resultado',
  correct: 'Certo',
  notQuite: 'Não é bem isso',
  practice: 'Treino: a data da revisão não muda.',
  showAnswer: 'Mostrar resposta',
  answer: 'Resposta',
  yourAnswer: 'Sua resposta',
  source: 'Fonte:',
  next: 'Próximo',
  endSession: 'Encerrar sessão',
  notSaved: 'Sua última resposta não foi salva. Libere espaço neste navegador antes de continuar.',

  // O cartão
  timeLeft: 'Tempo restante',
  secondsLeft: (n) => `Faltam ${n} segundos`,
  timeIsUp: 'O tempo acabou',
  true: 'Verdadeiro',
  false: 'Falso',
  statementResult: (result, statement) => `${result}. A afirmação é ${statement ? 'verdadeira' : 'falsa'}`,
  forgot: 'Esqueci',
  knewIt: 'Eu sabia',
  cardLevel: 'Nível do cartão',
  noLevel: 'Sem nível',
  why: 'Por quê',
  right: 'Certa',
  wrong: 'Errada',
  noExplanation: 'Ainda sem explicação',
  whatIsTrue: 'O que é verdade',

  // O exercício
  fillInTheBlank: (topic) => `${topic}, Complete o que falta`,
  lineToComplete: 'Linha para completar',
  emptySpace: (position, total) => `Espaço ${position} de ${total}, vazio`,
  missingPart: 'Parte que falta',
  pieces: 'Peças',
  check: 'Conferir',
  clear: 'Limpar',
  typeFirst: 'Escreva primeiro a parte que falta',
  fillFirst: (spaces) => (spaces === 1 ? 'Preencha primeiro o espaço' : 'Preencha primeiro todos os espaços'),
  missedIt: 'Errei',
  justATypo: 'Só digitei errado',

  // O fim da sessão
  complete: 'Sessão concluída',
  rightFirstTime: (right, total) => `${right} de ${total} ${total === 1 ? 'certo' : 'certos'} de primeira`,
  noMistakes: 'Nenhum erro desta vez.',
  readAgain: 'Vale a pena reler',
  backToTasks: 'Voltar às tarefas',
  newSession: 'Nova sessão',

  // Os cartões da pessoa
  showCards: 'Mostrar cartões',
  deleteTopic: (name) => `Apagar assunto: ${name}`,
  deleteCard: (question) => `Apagar cartão: ${question}`,
  topicDeleted: 'Assunto apagado',
  cardDeleted: 'Cartão apagado',

  // Importar um arquivo de cartões
  aboutImport:
    'Importe um arquivo com os seus cartões. Eles entram nos assuntos do app e seguem as mesmas datas de revisão.',
  chooseFile: 'Escolher arquivo',
  downloadExample: 'Baixar um exemplo',
  fileTotal: ({ newItems, changed, same }) =>
    [
      `${newItems} ${newItems === 1 ? 'novo' : 'novos'}`,
      `${changed} ${changed === 1 ? 'alterado' : 'alterados'}`,
      `${same} ${same === 1 ? 'repetido' : 'repetidos'}.`,
    ].join(', '),
  alreadyInApp: (n) => (n === 1 ? '1 já vem com o app e fica como está.' : `${n} já vêm com o app e ficam como estão.`),
  leftOut: (n) => `${n} ${n === 1 ? 'ficou' : 'ficaram'} de fora, sem pergunta ou sem resposta.`,
  withoutReason: (n) => `${cards(n)} com uma resposta sem explicação.`,
  withReviewDates: (n) => `O arquivo também traz as datas de revisão de ${cards(n)}.`,
  importResults: {
    saved: 'Cartões importados.',
    'dates-not-saved': 'Cartões importados, mas faltou espaço para as datas de revisão.',
    'nothing-saved': 'Não há espaço suficiente neste navegador. Nada mudou.',
  },
  importErrors: {
    'no-cards': 'Este arquivo não tem cartões que o app consiga ler.',
    'app-cards-failed': 'Não deu para carregar os cartões do app. Tente de novo.',
  },
}
