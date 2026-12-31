import type { Goal, Step } from '@/goals/model'

export const step = (id: string, title: string, doneDate: string | null = null) => ({ id, title, doneDate }) as Step

// Tem só os campos que a pessoa preenche, como em uma meta gravada há muito tempo
export const testGoal = (extra: Partial<Goal> = {}) =>
  ({
    id: 'm',
    name: 'React course',
    period: 'year',
    endDate: '2027-12-31',
    createdAt: '2026-12-01T12:00:00.000Z',
    pace: { perDay: 1, days: [1, 2, 3, 4, 5] },
    modules: [
      { id: 'x', name: 'Basics', steps: [step('a', 'JSX'), step('b', 'Props')] },
      { id: 'y', name: 'Hooks', steps: [step('c', 'useState')] },
    ],
    ...extra,
  }) as Goal
