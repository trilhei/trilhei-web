import { vi } from 'vitest'
import type { Alerts } from '@/pomodoro/alerts'

export const fakeAlerts = () => ({
  prepareOnGesture: vi.fn(),
  notify: vi.fn<Alerts['notify']>(),
  play: vi.fn<Alerts['play']>(),
})
