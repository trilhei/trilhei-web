import { normalizeCard } from './model'
import type { Card } from './model'

export type Topic = { id: string; name: string }

export const TOPICS: Topic[] = [
  { id: 'redes', name: 'Networks' },
  { id: 'web', name: 'Web, HTML and CSS' },
  { id: 'javascript', name: 'JavaScript' },
  { id: 'typescript', name: 'TypeScript' },
  { id: 'react', name: 'React' },
  { id: 'nextjs', name: 'Next.js' },
  { id: 'python', name: 'Python' },
  { id: 'git', name: 'Git' },
  { id: 'docker', name: 'Docker' },
  { id: 'ferramentas', name: 'Tools and testing' },
  { id: 'engenharia', name: 'Software engineering' },
  { id: 'estruturas', name: 'Data structures' },
  { id: 'matematica', name: 'Logic and math' },
  { id: 'sistemas', name: 'Operating systems' },
  { id: 'arquitetura', name: 'Architecture and deploy' },
  { id: 'banco', name: 'Databases' },
  { id: 'seguranca', name: 'Security' },
  { id: 'nuvem', name: 'Cloud' },
  { id: 'ia', name: 'AI for developers' },
]

// Each file becomes a separate piece of the build, downloaded only when the review opens
const FILES = import.meta.glob<unknown[]>('./ready/*.json', { import: 'default' })

export const topicName = (id: string) => TOPICS.find((topic) => topic.id === id)?.name ?? id

export async function loadReadyCards(): Promise<Card[]> {
  const lists = await Promise.all(Object.values(FILES).map((load) => load()))
  return lists
    .flat()
    .map(normalizeCard)
    .filter((card) => card !== null)
}
