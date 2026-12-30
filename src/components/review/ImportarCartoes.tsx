import { useState } from 'react'
import { UploadIcon } from 'lucide-react'
import Button from '../Button'
import { FOLHA } from '../folha'
import { MAX_BYTES } from '../../backup/backup'
import { compare, readCardsFile } from '../../cards/import'
import { mergeCards } from '../../cards/model'
import { addReviews, loadCards, saveCards } from '../../cards/storage'
import { contarCartoes } from './rotulos'
import type { Card } from '../../cards/model'
import type { CardsFile } from '../../cards/import'
import type { ChangeEvent } from 'react'

type Preview = CardsFile & { total: ReturnType<typeof compare> }

type PreviaProps = { previa: Preview }

function Previa({ previa: { total, revisoes, incomplete, withoutReason } }: PreviaProps) {
  const datas = Object.keys(revisoes).length
  const frases = [
    `${total.newItems} new, ${total.changed} changed, ${total.same} repeated.`,
    total.inApp > 0 &&
      (total.inApp === 1
        ? '1 already comes with the app and stays as it is.'
        : `${total.inApp} already come with the app and stay as they are.`),
    incomplete > 0 && `${incomplete} ${incomplete === 1 ? 'was' : 'were'} left out, with no question or no answer.`,
    withoutReason > 0 && `${contarCartoes(withoutReason)} with an answer that has no explanation.`,
    datas > 0 && `It also has the review dates of ${contarCartoes(datas)}.`,
  ].filter((sentence) => typeof sentence === 'string')
  return (
    <ul className="space-y-1">
      {frases.map((sentence, i) => (
        <li key={sentence} className={i === 0 ? 'font-medium' : ''}>
          {sentence}
        </li>
      ))}
    </ul>
  )
}

type ImportarCartoesProps = { storage: Storage; loadReadyCards: () => Promise<Card[]>; onImportar: () => void }

export default function ImportarCartoes({ storage, loadReadyCards, onImportar }: ImportarCartoesProps) {
  const [previa, setPrevia] = useState<Preview | null>(null)
  const [message, setMensagem] = useState('')

  function limpar(texto = '') {
    setPrevia(null)
    setMensagem(texto)
  }

  async function lerArquivo(arquivo: File): Promise<Preview> {
    if (arquivo.size > MAX_BYTES) throw new Error('The file is larger than 5 MB.')
    const lido = readCardsFile(await arquivo.text())
    const readyCards = await loadReadyCards().catch(() => {
      throw new Error('Could not load the cards of the app. Try again.')
    })
    const readyIds = new Set(readyCards.map(({ id }) => id))
    return {
      ...lido,
      total: compare({ currentItems: loadCards(storage), newItems: lido.cartoes, readyCards }),
      cartoes: lido.cartoes.filter(({ id }) => !readyIds.has(id)),
    }
  }

  async function escolher(event: ChangeEvent<HTMLInputElement>) {
    const field = event.target
    const arquivo = field.files?.[0]
    if (!arquivo) return
    limpar()
    try {
      setPrevia(await lerArquivo(arquivo))
    } catch (error) {
      setMensagem((error as Error).message)
    }
    // Sem isto, escolher o mesmo arquivo de novo não avisa a tela
    field.value = ''
  }

  function importar(previa: Preview) {
    if (!saveCards(storage, mergeCards(loadCards(storage), previa.cartoes))) {
      limpar('There is not enough space in this browser. Nothing was changed.')
      return
    }
    const comDatas = addReviews(storage, previa.revisoes)
    limpar(comDatas ? 'Cards imported.' : 'Cards imported, but there was no space for the review dates.')
    onImportar()
  }

  return (
    <div className={`${FOLHA} space-y-3 p-4 text-sm sm:p-5`}>
      <p>Import a file with your own cards. They join the topics of the app and follow the same review dates.</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-destaque px-4 font-medium text-sobre transition-colors hover:bg-destaque-forte focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-tinta">
          <UploadIcon className="h-4 w-4" aria-hidden="true" />
          Choose file
          <input type="file" accept=".json,application/json" className="sr-only" onChange={escolher} />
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
        {previa && <Previa previa={previa} />}
        {message && <p>{message}</p>}
      </div>
      {previa && (
        <div className="flex gap-2">
          <Button variante="principal" onClick={() => importar(previa)}>
            Import
          </Button>
          <Button variante="discreto" onClick={() => limpar()}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  )
}
