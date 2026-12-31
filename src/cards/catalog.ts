import { normalizeCard } from './model'
import type { Card } from './model'
import type { Language } from '../language/languages'

// `name` fica em inglês, e `namePt`, em português
export type Topic = { id: string; name: string; namePt: string }

export const TOPICS: Topic[] = [
  { id: 'redes', name: 'Networks', namePt: 'Redes' },
  { id: 'web', name: 'Web, HTML and CSS', namePt: 'Web, HTML e CSS' },
  { id: 'javascript', name: 'JavaScript', namePt: 'JavaScript' },
  { id: 'typescript', name: 'TypeScript', namePt: 'TypeScript' },
  { id: 'react', name: 'React', namePt: 'React' },
  { id: 'nextjs', name: 'Next.js', namePt: 'Next.js' },
  { id: 'python', name: 'Python', namePt: 'Python' },
  { id: 'git', name: 'Git', namePt: 'Git' },
  { id: 'docker', name: 'Docker', namePt: 'Docker' },
  { id: 'ferramentas', name: 'Tools and testing', namePt: 'Ferramentas e testes' },
  { id: 'engenharia', name: 'Software engineering', namePt: 'Engenharia de software' },
  { id: 'estruturas', name: 'Data structures', namePt: 'Estruturas de dados' },
  { id: 'matematica', name: 'Logic and math', namePt: 'Lógica e matemática' },
  { id: 'sistemas', name: 'Operating systems', namePt: 'Sistemas operacionais' },
  { id: 'arquitetura', name: 'Architecture and deploy', namePt: 'Arquitetura e deploy' },
  { id: 'banco', name: 'Databases', namePt: 'Bancos de dados' },
  { id: 'seguranca', name: 'Security', namePt: 'Segurança' },
  { id: 'nuvem', name: 'Cloud', namePt: 'Nuvem' },
  { id: 'ia', name: 'AI for developers', namePt: 'IA para quem desenvolve' },
]

// Cada arquivo vira um pedaço separado do build, baixado só quando a revisão abre
const FILES = import.meta.glob<unknown[]>('./ready/*.json', { import: 'default' })

// Um assunto criado pela pessoa não está na lista, e o id é o nome que ela escreveu
export function topicName(id: string, language: Language) {
  const topic = TOPICS.find((item) => item.id === id)
  if (topic === undefined) return id
  return language === 'pt' ? topic.namePt : topic.name
}

// Um assunto que existe no app recebe o cartão. Um novo usa o próprio nome, com a primeira letra maiúscula
export function topicOf(written: string, namesOf = ({ id, name, namePt }: Topic) => [id, name, namePt]) {
  const wanted = written.toLowerCase()
  const fromApp = TOPICS.find((topic) => namesOf(topic).some((name) => name.toLowerCase() === wanted))
  return fromApp?.id ?? written.charAt(0).toUpperCase() + written.slice(1)
}

// Um cartão antigo pode guardar o assunto pelo nome em português. As telas juntam os dois, e o que está gravado não muda
export function withAppTopic(card: Card): Card {
  const id = topicOf(card.topic)
  return TOPICS.some((topic) => topic.id === id) ? { ...card, topic: id } : card
}

export async function loadReadyCards(): Promise<Card[]> {
  const lists = await Promise.all(Object.values(FILES).map((load) => load()))
  return lists
    .flat()
    .map(normalizeCard)
    .filter((card) => card !== null)
}
