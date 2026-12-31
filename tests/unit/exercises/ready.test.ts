import { beforeAll, describe, expect, it } from 'vitest'
import { TOPICS, loadReadyCards } from '@/cards/catalog'
import { hasExercises, loadExercises } from '@/exercises/catalog'
import git from '@/exercises/ready/git.json'
import docker from '@/exercises/ready/docker.json'
import type { Exercise } from '@/exercises/model'

const FILES = { git, docker }

let exercises: Exercise[]
beforeAll(async () => {
  exercises = await loadExercises()
})

describe('exercícios prontos', () => {
  it('LACUNA-04.1: todos os escritos são aceitos, com 10 em cada assunto', () => {
    expect(exercises).toHaveLength(Object.values(FILES).flat().length)
    for (const topic of Object.keys(FILES)) {
      expect(exercises.filter((exercise) => exercise.topic === topic)).toHaveLength(10)
    }
  })

  it('só o assunto que tem exercícios oferece o formato', () => {
    expect(
      TOPICS.map(({ id }) => id)
        .filter(hasExercises)
        .sort(),
    ).toEqual(Object.keys(FILES).sort())
  })

  it('carrega um assunto só', async () => {
    const ofGit = await loadExercises('git')
    expect(new Set(ofGit.map(({ topic }) => topic))).toEqual(new Set(['git']))
  })

  it('nenhum id se repete, nem com um cartão', async () => {
    const ids = [...exercises, ...(await loadReadyCards())].map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('a explicação é curta, e a resposta não aparece na situação', () => {
    expect(exercises.filter(({ explanation }) => explanation.length > 200).map(({ id }) => id)).toEqual([])
    const givesAway = ({ situation, pieces }: Exercise) => situation.includes(pieces.join(' '))
    expect(exercises.filter(givesAway).map(({ id }) => id)).toEqual([])
  })
})
