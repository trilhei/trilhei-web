import { useState } from 'react'
import { DownloadIcon, UploadIcon } from 'lucide-react'
import Button from './Button'
import { MAX_BYTES, readBackup, fileName } from '../backup/backup'
import { useBackup } from '../backup/useBackup'
import { useLanguage } from '../language/languageContext'
import { FileError } from '../lib/fileError'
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
  const [copy, setCopy] = useState<ReadBackup | null>(null)
  const [confirming, setConfirming] = useState(false)
  // O código do resultado ou do erro. A frase sai no idioma da tela
  const [message, setMessage] = useState<string | null>(null)
  const { t } = useLanguage()
  const messages: Record<string, string> & Record<ImportResult, string> = {
    ...t.settings.importResults,
    ...t.settings.backupErrors,
    downloaded: t.settings.downloaded,
    'too-large': t.common.fileTooLarge,
  }

  function clear(code: string | null = null) {
    setCopy(null)
    setConfirming(false)
    setMessage(code)
  }

  function exportBackup() {
    const now = new Date()
    download(exportText(now), fileName(now))
    clear('downloaded')
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    clear()
    if (file.size > MAX_BYTES) {
      setMessage('too-large')
    } else {
      try {
        setCopy(readBackup(await file.text(), new Date().toISOString()))
      } catch (error) {
        // O navegador também falha ao ler, como em um arquivo apagado depois da escolha
        if (!(error instanceof FileError)) console.error('Could not read the backup file.', error)
        setMessage(error instanceof FileError ? error.code : 'not-a-backup')
      }
    }
    event.target.value = ''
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
        <input type="file" accept=".json,application/json" className="sr-only" onChange={choose} />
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
              <Button variant="focus" onClick={() => clear(importBackup(copy, 'replace'))}>
                {t.settings.replaceAll}
              </Button>
            ) : (
              <>
                <Button variant="primary" onClick={() => clear(importBackup(copy, 'merge'))}>
                  {t.settings.merge}
                </Button>
                <Button className="bg-cartao" onClick={() => setConfirming(true)}>
                  {t.settings.replace}
                </Button>
              </>
            )}
            <Button variant="subtle" onClick={() => clear()}>
              {t.common.cancel}
            </Button>
          </div>
        </div>
      )}

      <p aria-live="polite" className="px-3 py-2 text-sm text-tinta-fraca empty:hidden">
        {message && messages[message]}
      </p>
    </>
  )
}
