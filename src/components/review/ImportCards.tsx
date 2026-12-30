import { useState } from 'react'
import { UploadIcon } from 'lucide-react'
import Button from '../Button'
import { SHEET } from '../sheet'
import { MAX_BYTES } from '../../backup/backup'
import { compare, readCardsFile } from '../../cards/import'
import { mergeCards } from '../../cards/model'
import { addReviews, loadCards, saveCards } from '../../cards/storage'
import { countCards } from './labels'
import type { Card } from '../../cards/model'
import type { CardsFile } from '../../cards/import'
import type { ChangeEvent } from 'react'

type FilePreview = CardsFile & { total: ReturnType<typeof compare> }

type PreviewProps = { preview: FilePreview }

function Preview({ preview: { total, revisoes, incomplete, withoutReason } }: PreviewProps) {
  const dates = Object.keys(revisoes).length
  const sentences = [
    `${total.newItems} new, ${total.changed} changed, ${total.same} repeated.`,
    total.inApp > 0 &&
      (total.inApp === 1
        ? '1 already comes with the app and stays as it is.'
        : `${total.inApp} already come with the app and stay as they are.`),
    incomplete > 0 && `${incomplete} ${incomplete === 1 ? 'was' : 'were'} left out, with no question or no answer.`,
    withoutReason > 0 && `${countCards(withoutReason)} with an answer that has no explanation.`,
    dates > 0 && `It also has the review dates of ${countCards(dates)}.`,
  ].filter((sentence) => typeof sentence === 'string')
  return (
    <ul className="space-y-1">
      {sentences.map((sentence, i) => (
        <li key={sentence} className={i === 0 ? 'font-medium' : ''}>
          {sentence}
        </li>
      ))}
    </ul>
  )
}

type ImportCardsProps = { storage: Storage; loadReadyCards: () => Promise<Card[]>; onImport: () => void }

export default function ImportCards({ storage, loadReadyCards, onImport }: ImportCardsProps) {
  const [preview, setPreview] = useState<FilePreview | null>(null)
  const [message, setMessage] = useState('')

  function clear(texto = '') {
    setPreview(null)
    setMessage(texto)
  }

  async function readFile(file: File): Promise<FilePreview> {
    if (file.size > MAX_BYTES) throw new Error('The file is larger than 5 MB.')
    const cardsFile = readCardsFile(await file.text())
    const readyCards = await loadReadyCards().catch(() => {
      throw new Error('Could not load the cards of the app. Try again.')
    })
    const readyIds = new Set(readyCards.map(({ id }) => id))
    return {
      ...cardsFile,
      total: compare({ currentItems: loadCards(storage), newItems: cardsFile.cartoes, readyCards }),
      cartoes: cardsFile.cartoes.filter(({ id }) => !readyIds.has(id)),
    }
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const field = event.target
    const file = field.files?.[0]
    if (!file) return
    clear()
    try {
      setPreview(await readFile(file))
    } catch (error) {
      setMessage((error as Error).message)
    }
    // Without this, choosing the same file again does not notify the screen
    field.value = ''
  }

  function importBackup(preview: FilePreview) {
    if (!saveCards(storage, mergeCards(loadCards(storage), preview.cartoes))) {
      clear('There is not enough space in this browser. Nothing was changed.')
      return
    }
    const withDates = addReviews(storage, preview.revisoes)
    clear(withDates ? 'Cards imported.' : 'Cards imported, but there was no space for the review dates.')
    onImport()
  }

  return (
    <div className={`${SHEET} space-y-3 p-4 text-sm sm:p-5`}>
      <p>Import a file with your own cards. They join the topics of the app and follow the same review dates.</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-destaque px-4 font-medium text-sobre transition-colors hover:bg-destaque-forte focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-tinta">
          <UploadIcon className="h-4 w-4" aria-hidden="true" />
          Choose file
          <input type="file" accept=".json,application/json" className="sr-only" onChange={choose} />
        </label>
        <a
          href="/example-cards.json"
          download
          className="inline-flex min-h-10 items-center rounded-xl px-3 font-medium text-tinta-fraca transition-colors hover:bg-fundo hover:text-tinta focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
        >
          Download an example
        </a>
      </div>
      <div aria-live="polite" className="empty:hidden">
        {preview && <Preview preview={preview} />}
        {message && <p>{message}</p>}
      </div>
      {preview && (
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => importBackup(preview)}>
            Import
          </Button>
          <Button variant="subtle" onClick={() => clear()}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  )
}
