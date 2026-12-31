import { createBackup } from '@/backup/backup'
import type { AppData } from '@/backup/backup'
import { like } from './like'

// Um arquivo de cópia só com as partes que o teste precisa
export const backupOf = (data: Partial<Record<keyof AppData, unknown>> & { nowIso: string }) => createBackup(like(data))
