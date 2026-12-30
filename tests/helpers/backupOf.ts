import { createBackup } from '@/backup/backup'
import type { AppData } from '@/backup/backup'
import { like } from './like'

// A backup file with only the parts the test needs
export const backupOf = (data: Partial<Record<keyof AppData, unknown>> & { nowIso: string }) => createBackup(like(data))
