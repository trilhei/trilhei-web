import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createBackup, readBackup } from '@/backup/backup'
import { readCardsFile } from '@/cards/import'

const sample = (name) => readFileSync(`tests/fixtures/${name}.json`, 'utf8')
const NOW = '2026-12-30T12:00:00.000Z'

describe('sample files from the previous app', () => {
  it('opens a full backup with every item', () => {
    const backup = readBackup(sample('backup-v1-full'), NOW)
    expect(backup.tasks).toHaveLength(13)
    expect(backup.focos).toHaveLength(3)
    expect(backup.metas).toHaveLength(4)
    expect(backup.cartoes).toHaveLength(3)
    expect(Object.keys(backup.revisoes)).toHaveLength(6)
    expect(backup.respostas).toHaveLength(3)
    expect(backup.preferencias.escondidos).toEqual(['nextjs', 'ia'])
  })

  it('exports the full backup again byte by byte, as the previous app did', () => {
    const text = sample('backup-v1-full')
    expect(createBackup({ ...readBackup(text, NOW), nowIso: NOW })).toBe(text)
  })

  it('opens a backup from before goals and cards, without inventing them', () => {
    const backup = readBackup(sample('backup-v1-tasks-only'), NOW)
    expect(backup.tasks).toHaveLength(13)
    expect(backup.metas).toBeUndefined()
    expect(backup.cartoes).toBeUndefined()
    expect(backup.preferencias).toBeUndefined()
  })

  it('opens the cards file of the app, with its reviews', () => {
    const { cartoes, revisoes, incomplete } = readCardsFile(sample('cards-v1'))
    expect(cartoes.map(({ id }) => id)).toEqual(['exemplo-1', 'exemplo-2'])
    expect(Object.keys(revisoes)).toEqual(['exemplo-1'])
    expect(incomplete).toBe(0)
  })

  it('opens the cards file of the study page, with its progress', () => {
    const { cartoes, revisoes, incomplete } = readCardsFile(sample('cards-study-page'))
    expect(cartoes.map(({ id }) => id)).toEqual(['q1', 'q2', 'i1'])
    expect(Object.keys(revisoes)).toEqual(['q1', 'i1'])
    expect(incomplete).toBe(0)
  })
})
