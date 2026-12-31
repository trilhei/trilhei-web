import { common } from './common'
import { focus } from './focus'
import { goals } from './goals'
import { review } from './review'
import { sessions } from './sessions'
import { settings } from './settings'
import { tasks } from './tasks'

export const en = { common, tasks, focus, goals, review, sessions, settings }

export type Texts = typeof en
