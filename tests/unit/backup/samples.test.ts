import { readFileSync } from 'node:fs'
import type { AppData } from '@/backup/backup'
import { like } from '../../helpers/like'
import { describe, expect, it } from 'vitest'
import { convertLegacyBackup } from '@/backup/legacy'
import { createBackup, readBackup } from '@/backup/backup'
import { readCardsFile } from '@/cards/import'

const sample = (name: string) => readFileSync(`tests/fixtures/${name}.json`, 'utf8')
const NOW = '2026-12-30T12:00:00.000Z'

describe('sample files from the previous app', () => {
  it('opens a full backup with every item', () => {
    const backup = readBackup(sample('backup-v1-full'), NOW)
    expect(backup.tasks).toHaveLength(13)
    expect(backup.focusSessions).toHaveLength(3)
    expect(backup.goals).toHaveLength(4)
    expect(backup.cards).toHaveLength(3)
    expect(Object.keys(backup.cardReviews!)).toHaveLength(6)
    expect(backup.reviewAnswers).toHaveLength(3)
    expect(backup.reviewPreferences!.hidden).toEqual(['nextjs', 'ia'])
  })

  it('exports exactly what the converter produced, and opens it again without any difference', () => {
    const text = sample('backup-v1-full')
    const exported = createBackup({ ...like<AppData>(readBackup(text, NOW)), nowIso: NOW })
    expect(exported).toBe(JSON.stringify(convertLegacyBackup(JSON.parse(text)), null, 2))
    expect(createBackup({ ...like<AppData>(readBackup(exported, NOW)), nowIso: NOW })).toBe(exported)
  })

  it('a value the app does not know becomes the default one', () => {
    const raw = JSON.parse(sample('backup-v1-tasks-only'))
    raw.tasks[1].priority = 'urgente'
    expect(readBackup(JSON.stringify(raw), NOW).tasks[1]).toMatchObject({ id: 'media', priority: 'medium' })
  })

  it('opens a backup from before goals and cards, without inventing them', () => {
    const backup = readBackup(sample('backup-v1-tasks-only'), NOW)
    expect(backup.tasks).toHaveLength(13)
    expect(backup.goals).toBeUndefined()
    expect(backup.cards).toBeUndefined()
    expect(backup.reviewPreferences).toBeUndefined()
  })

  it('opens the cards file of the app, with its reviews', () => {
    const { cards, cardReviews, incomplete } = readCardsFile(sample('cards-v1'))
    expect(cards.map(({ id }) => id)).toEqual(['exemplo-1', 'exemplo-2'])
    expect(Object.keys(cardReviews)).toEqual(['exemplo-1'])
    expect(incomplete).toBe(0)
  })

  it('opens the cards file of the study page, with its progress', () => {
    const { cards, cardReviews, incomplete } = readCardsFile(sample('cards-study-page'))
    expect(cards.map(({ id }) => id)).toEqual(['q1', 'q2', 'i1'])
    expect(Object.keys(cardReviews)).toEqual(['q1', 'i1'])
    expect(incomplete).toBe(0)
  })
})
