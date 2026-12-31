import { useCallback } from 'react'
import { useLoad } from '../hooks/useLoad'
import { loadExercises } from './catalog'

export function useExercises(topic: string | null) {
  const load = useCallback(() => loadExercises(topic), [topic])
  const { value: exercises, failed, retry } = useLoad(load, 'Could not load the exercises.')
  return { exercises, failed, retry }
}
