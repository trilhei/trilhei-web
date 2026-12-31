import { useState } from 'react'
import { DownloadIcon, UploadIcon } from 'lucide-react'
import Button from './Button'
import { MAX_BYTES, readBackup, fileName } from '../backup/backup'
import { useBackup } from '../backup/useBackup'
import { MENU_ITEM } from './menuItem'
import { useTasks } from '../tasks/TasksContext'
import type { ReadBackup } from '../backup/backup'
import type { ImportResult } from '../backup/useBackup'
import type { Card } from '../cards/model'
import type { CardReviews } from '../cards/schedule'
import type { ChangeEvent } from 'react'
import type { Goal } from '../goals/model'

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

const count = ({ length }: { length: number }) => `${length} ${length === 1 ? 'task' : 'tasks'}`

function countGoals({ length }: Goal[] = []) {
  return length === 0 ? '' : ` It also has ${length} ${length === 1 ? 'goal' : 'goals'}.`
}

function countReviewed(cardReviews: CardReviews = {}) {
  const total = Object.keys(cardReviews).length
  return total === 0 ? '' : ` It also has ${total} reviewed ${total === 1 ? 'card' : 'cards'}.`
}

function countCards({ length }: Card[] = []) {
  return length === 0 ? '' : ` It also has ${length} of your own cards.`
}

const RESULTS: Record<ImportResult, string> = {
  imported: 'Backup imported.',
  'without-reviews': 'Tasks imported, but there was no space for the card reviews.',
  'nothing-changed': 'Not enough space to back up your current list. Nothing was changed.',
}

type YourDataProps = { storage?: Storage }

export default function YourData({ storage = window.localStorage }: YourDataProps) {
  const { tasks, getTask } = useTasks()
  const { exportText, importBackup } = useBackup(storage)
  const [copy, setCopy] = useState<ReadBackup | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState('')

  function clear(text = '') {
    setCopy(null)
    setConfirming(false)
    setMessage(text)
  }

  function exportBackup() {
    const now = new Date()
    download(exportText(now), fileName(now))
    clear('Backup downloaded.')
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    clear()
    if (file.size > MAX_BYTES) {
      setMessage('The file is larger than 5 MB.')
    } else {
      try {
        setCopy(readBackup(await file.text(), new Date().toISOString()))
      } catch (error) {
        setMessage((error as Error).message)
      }
    }
    event.target.value = ''
  }

  const newItems = copy?.tasks.filter((task) => !getTask(task.id)).length

  return (
    <>
      <button type="button" className={MENU_ITEM} onClick={exportBackup}>
        <DownloadIcon className="h-5 w-5" aria-hidden="true" />
        Export
      </button>
      <label className={`${MENU_ITEM} focus-within:outline focus-within:outline-2 focus-within:outline-tinta`}>
        <UploadIcon className="h-5 w-5" aria-hidden="true" />
        Import
        <input type="file" accept=".json,application/json" className="sr-only" onChange={choose} />
      </label>

      {copy && (
        <div className="space-y-3 rounded-xl bg-fundo p-3 text-sm">
          {confirming ? (
            <p>
              This replaces your current list ({count(tasks)}) with the backup ({count(copy.tasks)}). Are you sure?
            </p>
          ) : (
            <p>
              This backup has {count(copy.tasks)}, {newItems} new to you.{countGoals(copy.goals)}
              {countCards(copy.cards)}
              {countReviewed(copy.cardReviews)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {confirming ? (
              <Button variant="focus" onClick={() => clear(RESULTS[importBackup(copy, 'replace')])}>
                Yes, replace all
              </Button>
            ) : (
              <>
                <Button variant="primary" onClick={() => clear(RESULTS[importBackup(copy, 'merge')])}>
                  Merge
                </Button>
                <Button className="bg-cartao" onClick={() => setConfirming(true)}>
                  Replace
                </Button>
              </>
            )}
            <Button variant="subtle" onClick={() => clear()}>
              Cancel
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
