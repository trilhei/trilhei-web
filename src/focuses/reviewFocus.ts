import { DEFAULT_FOCUS } from '../pomodoro/pomodoro'
import type { Task } from '../tasks/model'

export type FocusTarget = Pick<Task, 'id' | 'title' | 'subtasks' | 'focusMinutes'>

// Um foco iniciado na revisão não pertence a uma tarefa da lista. O id é gravado com os focos, então ele não muda
export const REVIEW: FocusTarget = { id: 'review', title: 'Review', subtasks: [], focusMinutes: DEFAULT_FOCUS }
