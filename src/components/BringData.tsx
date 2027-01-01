import { useId, useRef } from 'react'
import { flushSync } from 'react-dom'
import { UploadIcon } from 'lucide-react'
import Button from './Button'
import { SHEET } from './sheet'
import { useBackup, useChosenBackup } from '../backup/useBackup'
import { useLanguage } from '../language/languageContext'
import type { ReactNode } from 'react'
import type { ReadBackup } from '../backup/backup'

function countsOf({ tasks, goals = [], cards = [], cardReviews = {}, focusSessions }: ReadBackup) {
  const counts = [
    ['tasks', tasks.length],
    ['goals', goals.length],
    ['cards', cards.length],
    ['cardReviews', Object.keys(cardReviews).length],
    ['focusSessions', focusSessions.length],
  ] as const
  const found = counts.filter(([, n]) => n > 0)
  return found.length > 0 ? found : counts.slice(0, 1)
}

const focusOnMount = (element: HTMLElement | null) => element?.focus()

type BringDataProps = { storage?: Storage; children: ReactNode }

// O resultado fica acima da lista. Embaixo dela, ele sairia da tela do celular
export default function BringData({ storage = window.localStorage, children }: BringDataProps) {
  const { settings, common } = useLanguage().t
  const { importBackup, isEmpty } = useBackup(storage)
  const { copy, message, choose, clear } = useChosenBackup()
  const result = useRef<HTMLParagraphElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const title = useId()

  // O botão que tinha o foco do teclado sai da tela nos dois casos, e o `flushSync` põe na tela quem o recebe
  function confirm(chosen: ReadBackup) {
    // "Replace" gravaria a lista vazia por cima de `tasks_backup`, que pode guardar uma lista corrompida
    flushSync(() => clear(importBackup(chosen, 'merge')))
    result.current?.focus()
  }

  function cancel() {
    flushSync(() => clear())
    input.current?.focus()
  }

  return (
    <>
      <p
        ref={result}
        role="status"
        tabIndex={-1}
        className={`${SHEET} px-4 py-3 text-sm empty:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta`}
      >
        {message}
      </p>
      {children}
      {isEmpty() && (
        <section aria-labelledby={title} className={`${SHEET} space-y-3 p-5 text-sm`}>
          <h2 id={title} className="font-semibold">
            {copy ? settings.fileHasTitle : settings.bringTitle}
          </h2>
          {copy ? (
            <>
              <ul
                ref={focusOnMount}
                tabIndex={-1}
                aria-labelledby={title}
                className="space-y-1 rounded-lg text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tinta"
              >
                {countsOf(copy).map(([part, n]) => (
                  <li key={part}>{settings.fileHas[part](n)}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={() => confirm(copy)}>
                  {common.importFile}
                </Button>
                <Button variant="subtle" onClick={cancel}>
                  {common.cancel}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-tinta-fraca">{settings.bringHow}</p>
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-fundo px-4 font-medium transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-tinta hover:bg-apagado">
                <UploadIcon className="h-5 w-5" aria-hidden="true" />
                {settings.chooseFile}
                <input ref={input} type="file" accept=".json,application/json" className="sr-only" onChange={choose} />
              </label>
            </>
          )}
        </section>
      )}
    </>
  )
}
