import { normalizeExercise } from './model'
import type { Exercise } from './model'

// Cada arquivo leva o id do assunto e vira um pedaço separado do build, como os cartões
const FILES = import.meta.glob<unknown[]>('./ready/*.json', { import: 'default' })

const pathOf = (topic: string) => `./ready/${topic}.json`

export const hasExercises = (topic: string) => Object.hasOwn(FILES, pathOf(topic))

export async function loadExercises(topic: string | null = null): Promise<Exercise[]> {
  const chosen = Object.entries(FILES).filter(([path]) => topic === null || path === pathOf(topic))
  const lists = await Promise.all(chosen.map(([, load]) => load()))
  return lists
    .flat()
    .map(normalizeExercise)
    .filter((exercise) => exercise !== null)
}
