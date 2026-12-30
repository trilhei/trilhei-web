import { TOPICS } from '../cards/catalog'

// O único lugar que conhece o formato do app anterior, com os nomes em português.
// Ele troca nomes e valores, e o `normalize` continua decidindo o que é válido

type RawObject = Record<string, unknown>

type Convert = (value: unknown) => unknown

// Para cada campo antigo, o nome novo e como converter o que está dentro dele
type Fields = Record<string, [name: string, convert?: Convert]>

const PREVIOUS_APP = 'gerenciador-de-tarefas'

const isObject = (value: unknown): value is RawObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const values =
  (table: Record<string, string>): Convert =>
  (value) =>
    typeof value === 'string' && Object.hasOwn(table, value) ? table[value] : value

const object =
  (fields: Fields): Convert =>
  (value) => {
    if (!isObject(value)) return value
    return Object.fromEntries(
      Object.entries(value).map(([field, inside]) => {
        const [name, convert] = (Object.hasOwn(fields, field) ? fields[field] : undefined) ?? [field]
        return [name, convert === undefined ? inside : convert(inside)]
      }),
    )
  }

const listOf =
  (convert: Convert): Convert =>
  (value) =>
    Array.isArray(value) ? value.map(convert) : value

// As chaves são ids, e nunca mudam
const byId =
  (convert: Convert): Convert =>
  (value) =>
    isObject(value) ? Object.fromEntries(Object.entries(value).map(([id, inside]) => [id, convert(inside)])) : value

const priority = values({ alta: 'high', media: 'medium', baixa: 'low' })
const repetition = values({ diaria: 'daily', uteis: 'weekdays', semanal: 'weekly', mensal: 'monthly' })
const period = values({ semana: 'week', mes: 'month', ano: 'year' })
const level = values({ iniciante: 'beginner', intermediario: 'intermediate', avancado: 'advanced' })
const format = values({ alternativas: 'multiple-choice', 'verdadeiro-falso': 'true-false' })
const cardType = values({ alternativas: 'options', aberta: 'open' })

const task = object({
  iscompleted: ['completed'],
  priority: ['priority', priority],
  repeat: ['repeat', repetition],
})

const focusSession = object({ em: ['at'], minutos: ['minutes'] })

const step = object({ titulo: ['title'], feitaEm: ['doneDate'], conceitoId: ['conceptId'] })

const goal = object({
  nome: ['name'],
  periodo: ['period', period],
  fimDoPeriodo: ['endDate'],
  ritmo: ['pace', object({ porDia: ['perDay'], dias: ['days'] })],
  pausada: ['paused'],
  criadaEm: ['createdAt'],
  concluidaEm: ['completedAt'],
  ultimoDia: ['lastDate'],
  trilhaId: ['pathId'],
  modulos: ['modules', listOf(object({ nome: ['name'], etapas: ['steps', listOf(step)] }))],
})

const cardOption = object({ texto: ['text'], certa: ['correct'], motivo: ['reason'], afirmacao: ['statement'] })

const card = object({
  assunto: ['topic'],
  tema: ['theme'],
  nivel: ['level', level],
  tipo: ['type', cardType],
  pergunta: ['question'],
  dica: ['hint'],
  alternativas: ['options', listOf(cardOption)],
  resposta: ['answer'],
  fonte: ['source', object({ titulo: ['title'] })],
})

const cardReview = object({
  passo: ['stage'],
  proxima: ['dueDate'],
  ultima: ['lastDate'],
  vezes: ['reviews'],
  erros: ['misses'],
})

const reviewAnswer = object({
  cartao: ['cardId'],
  em: ['at'],
  certo: ['correct'],
  formato: ['format', format],
  dias: ['days'],
})

const reviewPreferences = object({
  nivel: ['level', level],
  formato: ['format', format],
  quantidade: ['count'],
  tempo: ['timed'],
  escondidos: ['hidden'],
  niveis: ['levels', byId(level)],
})

const backup = object({
  app: ['app', () => 'trilhei'],
  // A versão 1 do app anterior é a versão 2 aqui
  versao: ['version', (value) => (Number.isInteger(value) ? Number(value) + 1 : value)],
  exportadoEm: ['exportedAt'],
  tasks: ['tasks', listOf(task)],
  focos: ['focusSessions', listOf(focusSession)],
  metas: ['goals', listOf(goal)],
  cartoes: ['cards', listOf(card)],
  revisoes: ['cardReviews', byId(cardReview)],
  respostas: ['reviewAnswers', listOf(reviewAnswer)],
  revisaoPreferencias: ['reviewPreferences', reviewPreferences],
})

export function convertLegacyBackup(raw: unknown): unknown {
  return isObject(raw) && raw.app === PREVIOUS_APP ? backup(raw) : raw
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

function buildOptions(rightOne: unknown, reason: unknown, wrongOnes: unknown, reasons: unknown) {
  return [
    { text: rightOne, correct: true, reason },
    ...list(wrongOnes).map((wrongOne, i) => ({ text: wrongOne, correct: false, reason: list(reasons)[i] })),
  ]
}

function replaceWithBlank(sentence: string, word: string) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return sentence.replace(new RegExp(`(?<![A-Za-z])${escaped}(?![A-Za-z'])`), () => '_____')
}

// A página de estudos usa nomes de uma letra: q é uma pergunta com alternativas, f é aberta e w é uma palavra
function fromStudyPage(raw: unknown, topic: string): RawObject | null {
  if (!isObject(raw)) return null
  const base = { id: raw.id, topic, theme: raw.t }
  if (raw.q) {
    const [rightOne, ...wrongOnes] = list(raw.o)
    return { ...base, question: raw.q, options: buildOptions(rightOne, raw.e, wrongOnes, raw.x) }
  }
  if (raw.f) return { ...base, question: raw.f, answer: raw.b }
  const word = text(raw.w)
  const translation = text(raw.p)
  const sentence = text(raw.s)
  if (word === '' || sentence === '') return null
  const reason = [`${word} = ${translation}.`, sentence, text(raw.tr), text(raw.n)].filter(Boolean).join(' ')
  return {
    ...base,
    question: replaceWithBlank(sentence, word),
    hint: translation,
    options: buildOptions(word, reason, raw.m, raw.x),
  }
}

const progressFromStudyPage = byId((value) => {
  const record = isObject(value) ? value : {}
  return { stage: record.lv, dueDate: record.due, lastDate: record.last, reviews: record.n, misses: record.miss }
})

function studyPageCards(raw: RawObject, names: RawObject) {
  return Object.entries(names).flatMap(([id, name]) => {
    const known = TOPICS.some((topic) => topic.id === id)
    return list(raw[id]).map((item) => fromStudyPage(item, known ? id : text(name)))
  })
}

// A pessoa pode ter arquivos de cartões do app anterior, ou da página de estudos que veio antes dele.
// O app anterior aceitava o progresso de um formato com os cartões do outro
export function convertLegacyCards(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const { cartoes, nomes, progresso, revisoes } = raw
  const cardReviews = isObject(progresso) ? progressFromStudyPage(progresso) : byId(cardReview)(revisoes)
  if (Array.isArray(cartoes)) return { cards: cartoes.map(card), cardReviews }
  return isObject(nomes) ? { cards: studyPageCards(raw, nomes), cardReviews } : raw
}
