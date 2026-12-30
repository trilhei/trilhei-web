import { DEFAULT_FOCUS } from '../pomodoro/pomodoro'
import type { Task } from '../tasks/model'

export type FocusTarget = Pick<Task, 'id' | 'title' | 'subtasks' | 'focusMinutes'>

// A focus started in the review does not belong to a task of the list. The id is saved with the focuses, so it does not change
export const REVIEW: FocusTarget = { id: 'review', title: 'Review', subtasks: [], focusMinutes: DEFAULT_FOCUS }
