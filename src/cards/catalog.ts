import { normalizeCard } from './model'
import type { Card } from './model'

export type Topic = { id: string; nome: string }

export const TOPICS: Topic[] = [
  { id: 'redes', nome: 'Networks' },
  { id: 'web', nome: 'Web, HTML and CSS' },
  { id: 'javascript', nome: 'JavaScript' },
  { id: 'typescript', nome: 'TypeScript' },
  { id: 'react', nome: 'React' },
  { id: 'nextjs', nome: 'Next.js' },
  { id: 'python', nome: 'Python' },
  { id: 'git', nome: 'Git' },
  { id: 'docker', nome: 'Docker' },
  { id: 'ferramentas', nome: 'Tools and testing' },
  { id: 'engenharia', nome: 'Software engineering' },
  { id: 'estruturas', nome: 'Data structures' },
  { id: 'matematica', nome: 'Logic and math' },
  { id: 'sistemas', nome: 'Operating systems' },
  { id: 'arquitetura', nome: 'Architecture and deploy' },
  { id: 'banco', nome: 'Databases' },
  { id: 'seguranca', nome: 'Security' },
  { id: 'nuvem', nome: 'Cloud' },
  { id: 'ia', nome: 'AI for developers' },
]

// Each file becomes a separate piece of the build, downloaded only when the review opens
const FILES = import.meta.glob<unknown[]>('./ready/*.json', { import: 'default' })

export const topicName = (id: string) => TOPICS.find((assunto) => assunto.id === id)?.nome ?? id

export async function loadReadyCards(): Promise<Card[]> {
  const lists = await Promise.all(Object.values(FILES).map((load) => load()))
  return lists
    .flat()
    .map(normalizeCard)
    .filter((cartao) => cartao !== null)
}
