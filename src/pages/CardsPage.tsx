import { useState } from 'react'
import { Trash2Icon } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { ICON_BUTTON, SHEET } from '../components/sheet'
import ImportCards from '../components/review/ImportCards'
import TextWithCode from '../components/review/TextWithCode'
import { countCards } from '../components/review/labels'
import { loadReadyCards, topicName } from '../cards/catalog'
import { mergeCards } from '../cards/model'
import { loadCards, saveCards } from '../cards/storage'
import { useActionsWithUndo } from '../tasks/undoContext'
import type { Card } from '../cards/model'

function DeleteButton({ nome, onClick }: { nome: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={nome} className={ICON_BUTTON} onClick={onClick}>
      <Trash2Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  )
}

export default function CardsPage({ storage = window.localStorage }: { storage?: Storage }) {
  const [cartoes, setCards] = useState(() => loadCards(storage))
  const { offerUndo } = useActionsWithUndo()
  const update = () => setCards(loadCards(storage))

  function remove(texto: string, leaves: (cartao: Card) => boolean) {
    const before = loadCards(storage)
    if (
      !saveCards(
        storage,
        before.filter((cartao) => !leaves(cartao)),
      )
    )
      return
    update()
    offerUndo(texto, () => {
      // Joins what arrived after the deletion, instead of replacing the whole list
      saveCards(storage, mergeCards(before, loadCards(storage)))
      update()
    })
  }

  const topics = [...new Set(cartoes.map(({ assunto }) => assunto))]

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <PageHeader backTo="/review">Your cards</PageHeader>
        <ImportCards storage={storage} loadReadyCards={loadReadyCards} onImport={update} />
        {topics.map((assunto) => {
          const ofTopic = cartoes.filter((cartao) => cartao.assunto === assunto)
          return (
            <section key={assunto} aria-label={topicName(assunto)} className={`${SHEET} p-4 sm:p-5`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 py-1">
                  <h2 className="break-words font-semibold">{topicName(assunto)}</h2>
                  <p className="text-sm text-tinta-fraca">{countCards(ofTopic.length)}</p>
                </div>
                <DeleteButton
                  nome={`Delete topic: ${topicName(assunto)}`}
                  onClick={() => remove('Topic deleted', (cartao) => cartao.assunto === assunto)}
                />
              </div>
              <details className="text-sm">
                <summary className="flex min-h-10 cursor-pointer items-center rounded-xl text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
                  Show cards
                </summary>
                <ul className="divide-y divide-apagado">
                  {ofTopic.map(({ id, pergunta }) => (
                    <li key={id} className="flex items-start justify-between gap-2 py-1">
                      <span lang="pt-BR" className="min-w-0 break-words py-2">
                        <TextWithCode texto={pergunta} />
                      </span>
                      <DeleteButton
                        nome={`Delete card: ${pergunta}`}
                        onClick={() => remove('Card deleted', (cartao) => cartao.id === id)}
                      />
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          )
        })}
      </div>
    </div>
  )
}
