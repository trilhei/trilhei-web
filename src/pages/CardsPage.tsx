import { Trash2Icon } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { ICON_BUTTON, SHEET } from '../components/sheet'
import ImportCards from '../components/review/ImportCards'
import TextWithCode from '../components/review/TextWithCode'
import { loadReadyCards, topicName } from '../cards/catalog'
import { useOwnCards } from '../cards/useOwnCards'
import { useLanguage } from '../language/languageContext'
import { useActionsWithUndo } from '../tasks/undoContext'
import type { Card } from '../cards/model'

function DeleteButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={name} className={ICON_BUTTON} onClick={onClick}>
      <Trash2Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  )
}

export default function CardsPage({ storage = window.localStorage }: { storage?: Storage }) {
  const { cards, readCards, removeCards, importFile } = useOwnCards(storage)
  const { offerUndo } = useActionsWithUndo()
  const { t, language } = useLanguage()

  function remove(text: string, leaves: (card: Card) => boolean) {
    const undo = removeCards(leaves)
    if (undo) offerUndo(text, undo)
  }

  const topics = [...new Set(cards.map(({ topic }) => topic))]

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <PageHeader backTo="/review">{t.common.yourCards}</PageHeader>
        <ImportCards readCards={readCards} loadReadyCards={loadReadyCards} onImport={importFile} />
        {topics.map((topic) => {
          const name = topicName(topic, language)
          const ofTopic = cards.filter((card) => card.topic === topic)
          return (
            <section key={topic} aria-label={name} className={`${SHEET} p-4 sm:p-5`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 py-1">
                  <h2 className="break-words font-semibold">{name}</h2>
                  <p className="text-sm text-tinta-fraca">{t.common.cards(ofTopic.length)}</p>
                </div>
                <DeleteButton
                  name={t.sessions.deleteTopic(name)}
                  onClick={() => remove(t.sessions.topicDeleted, (card) => card.topic === topic)}
                />
              </div>
              <details className="text-sm">
                <summary className="flex min-h-10 cursor-pointer items-center rounded-xl text-tinta-fraca focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta">
                  {t.sessions.showCards}
                </summary>
                <ul className="divide-y divide-apagado">
                  {ofTopic.map(({ id, question }) => (
                    <li key={id} className="flex items-start justify-between gap-2 py-1">
                      <span lang="pt-BR" className="min-w-0 break-words py-2">
                        <TextWithCode text={question} />
                      </span>
                      <DeleteButton
                        name={t.sessions.deleteCard(question)}
                        onClick={() => remove(t.sessions.cardDeleted, (card) => card.id === id)}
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
