import { useState } from 'react'
import { DownloadIcon, UploadIcon } from 'lucide-react'
import Button from './Button'
import { fileName } from '../backup/backup'
import { useBackup, useChosenBackup } from '../backup/useBackup'
import { useLanguage } from '../language/languageContext'
import { MENU_ITEM } from './menuItem'
import { useTasks } from '../tasks/TasksContext'
import type { ReadBackup } from '../backup/backup'
import type { ImportResult } from '../backup/useBackup'
import type { ChangeEvent } from 'react'

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

type ContentsProps = { copy: ReadBackup; newItems: number }

function Contents({ copy: { tasks, goals = [], cards = [], cardReviews = {} }, newItems }: ContentsProps) {
  const { settings } = useLanguage().t
  const reviewed = Object.keys(cardReviews).length
  const sentences = [
    settings.backupHas(tasks.length, newItems),
    goals.length > 0 && settings.withGoals(goals.length),
    cards.length > 0 && settings.withOwnCards(cards.length),
    reviewed > 0 && settings.withReviewedCards(reviewed),
  ]
  return <p>{sentences.filter(Boolean).join(' ')}</p>
}

type YourDataProps = { storage?: Storage }

export default function YourData({ storage = window.localStorage }: YourDataProps) {
  const { tasks, getTask } = useTasks()
  const { exportText, importBackup } = useBackup(storage)
  const { copy, message, choose, clear } = useChosenBackup()
  const [confirming, setConfirming] = useState(false)
  const { t } = useLanguage()

  function finish(result?: ImportResult | 'downloaded') {
    clear(result)
    setConfirming(false)
  }

  function exportBackup() {
    const now = new Date()
    download(exportText(now), fileName(now))
    finish('downloaded')
  }

  function chooseAnother(event: ChangeEvent<HTMLInputElement>) {
    setConfirming(false)
    void choose(event)
  }

  const newItems = copy?.tasks.filter((task) => !getTask(task.id)).length ?? 0

  return (
    <>
      <button type="button" className={MENU_ITEM} onClick={exportBackup}>
        <DownloadIcon className="h-5 w-5" aria-hidden="true" />
        {t.settings.exportFile}
      </button>
      <label className={`${MENU_ITEM} focus-within:outline focus-within:outline-2 focus-within:outline-tinta`}>
        <UploadIcon className="h-5 w-5" aria-hidden="true" />
        {t.common.importFile}
        <input type="file" accept=".json,application/json" className="sr-only" onChange={chooseAnother} />
      </label>

      {copy && (
        <div className="space-y-3 rounded-xl bg-fundo p-3 text-sm">
          {confirming ? (
            <p>{t.settings.confirmReplace(tasks.length, copy.tasks.length)}</p>
          ) : (
            <Contents copy={copy} newItems={newItems} />
          )}
          <div className="flex flex-wrap gap-2">
            {confirming ? (
              <Button variant="focus" onClick={() => finish(importBackup(copy, 'replace'))}>
                {t.settings.replaceAll}
              </Button>
            ) : (
              <>
                <Button variant="primary" onClick={() => finish(importBackup(copy, 'merge'))}>
                  {t.settings.merge}
                </Button>
                <Button className="bg-cartao" onClick={() => setConfirming(true)}>
                  {t.settings.replace}
                </Button>
              </>
            )}
            <Button variant="subtle" onClick={() => finish()}>
              {t.common.cancel}
            </Button>
          </div>
        </div>
      )}

      <p aria-live="polite" className="px-3 py-2 text-sm text-tinta-fraca empty:hidden">
        {message}
      </p>
    </>
  )
}
