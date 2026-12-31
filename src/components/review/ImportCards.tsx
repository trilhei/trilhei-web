import { useState } from 'react'
import { UploadIcon } from 'lucide-react'
import Button from '../Button'
import { SHEET } from '../sheet'
import { MAX_BYTES } from '../../backup/backup'
import { compare, readCardsFile } from '../../cards/import'
import { useLanguage } from '../../language/languageContext'
import { FileError } from '../../lib/fileError'
import type { Card } from '../../cards/model'
import type { CardsFile } from '../../cards/import'
import type { ImportResult } from '../../cards/useOwnCards'
import type { ChangeEvent } from 'react'

type FilePreview = CardsFile & { total: ReturnType<typeof compare> }

type PreviewProps = { preview: FilePreview }

function Preview({ preview: { total, cardReviews, incomplete, withoutReason } }: PreviewProps) {
  const { t } = useLanguage()
  const dates = Object.keys(cardReviews).length
  const sentences = [
    t.sessions.fileTotal(total),
    total.inApp > 0 && t.sessions.alreadyInApp(total.inApp),
    incomplete > 0 && t.sessions.leftOut(incomplete),
    withoutReason > 0 && t.sessions.withoutReason(withoutReason),
    dates > 0 && t.sessions.withReviewDates(dates),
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

type ImportCardsProps = {
  readCards: () => Card[]
  loadReadyCards: () => Promise<Card[]>
  onImport: (file: CardsFile) => ImportResult
}

export default function ImportCards({ readCards, loadReadyCards, onImport }: ImportCardsProps) {
  const [preview, setPreview] = useState<FilePreview | null>(null)
  // O código do resultado ou do erro. A frase sai no idioma da tela
  const [message, setMessage] = useState<string | null>(null)
  const { t } = useLanguage()
  const messages: Record<string, string> & Record<ImportResult, string> = {
    ...t.sessions.importResults,
    ...t.sessions.importErrors,
    'too-large': t.common.fileTooLarge,
  }

  function clear(code: string | null = null) {
    setPreview(null)
    setMessage(code)
  }

  async function readFile(file: File): Promise<FilePreview> {
    if (file.size > MAX_BYTES) throw new FileError('too-large', 'The file is larger than 5 MB.')
    const cardsFile = readCardsFile(await file.text())
    const readyCards = await loadReadyCards().catch(() => {
      throw new FileError('app-cards-failed', 'Could not load the cards of the app. Try again.')
    })
    const readyIds = new Set(readyCards.map(({ id }) => id))
    return {
      ...cardsFile,
      total: compare({ currentItems: readCards(), newItems: cardsFile.cards, readyCards }),
      cards: cardsFile.cards.filter(({ id }) => !readyIds.has(id)),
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
      // O navegador também falha ao ler, como em um arquivo apagado depois da escolha
      if (!(error instanceof FileError)) console.error('Could not read the cards file.', error)
      setMessage(error instanceof FileError ? error.code : 'no-cards')
    }
    // Sem isto, escolher o mesmo arquivo de novo não avisa a tela
    field.value = ''
  }

  return (
    <div className={`${SHEET} space-y-3 p-4 text-sm sm:p-5`}>
      <p>{t.sessions.aboutImport}</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-destaque px-4 font-medium text-sobre transition-colors hover:bg-destaque-forte focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-tinta">
          <UploadIcon className="h-4 w-4" aria-hidden="true" />
          {t.sessions.chooseFile}
          <input type="file" accept=".json,application/json" className="sr-only" onChange={choose} />
        </label>
        <a
          href="/example-cards.json"
          download
          className="inline-flex min-h-10 items-center rounded-xl px-3 font-medium text-tinta-fraca transition-colors hover:bg-fundo hover:text-tinta focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
        >
          {t.sessions.downloadExample}
        </a>
      </div>
      <div aria-live="polite" className="empty:hidden">
        {preview && <Preview preview={preview} />}
        {message && <p>{messages[message]}</p>}
      </div>
      {preview && (
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => clear(onImport(preview))}>
            {t.common.importFile}
          </Button>
          <Button variant="subtle" onClick={() => clear()}>
            {t.common.cancel}
          </Button>
        </div>
      )}
    </div>
  )
}
