import { normalizarCartao } from './model'
import type { Card } from './model'

export type Topic = { id: string; nome: string }

export const ASSUNTOS: Topic[] = [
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

// Cada arquivo vira um pedaço separado do build, baixado só quando a revisão abre
const ARQUIVOS = import.meta.glob<unknown[]>('./prontos/*.json', { import: 'default' })

export const nomeDoAssunto = (id: string) => ASSUNTOS.find((assunto) => assunto.id === id)?.nome ?? id

export async function carregarProntos(): Promise<Card[]> {
  const listas = await Promise.all(Object.values(ARQUIVOS).map((carregar) => carregar()))
  return listas
    .flat()
    .map(normalizarCartao)
    .filter((cartao) => cartao !== null)
}
