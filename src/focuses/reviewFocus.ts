import { DEFAULT_FOCUS } from '../pomodoro/pomodoro'
import type { Task } from '../tasks/model'

export type FocusTarget = Pick<Task, 'id' | 'title' | 'subtasks' | 'focusMinutes'>

// Um foco iniciado na revisão não pertence a uma tarefa da lista. O id e o título são gravados com os focos, então eles
// não mudam. A tela reconhece o id e mostra o nome da área no idioma em uso
export const REVIEW: FocusTarget = { id: 'review', title: 'Review', subtasks: [], focusMinutes: DEFAULT_FOCUS }
