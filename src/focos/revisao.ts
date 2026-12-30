import { FOCO_PADRAO } from '../pomodoro/pomodoro'
import type { Task } from '../tasks/model'

export type FocusTarget = Pick<Task, 'id' | 'title' | 'subtasks' | 'focusMinutes'>

// O foco iniciado na revisão não pertence a uma tarefa da lista. O id é gravado em `focos`, por isso não muda
export const REVISAO: FocusTarget = { id: 'review', title: 'Review', subtasks: [], focusMinutes: FOCO_PADRAO }
