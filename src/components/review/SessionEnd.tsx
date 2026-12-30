import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../Button'
import { SHEET } from '../sheet'
import TextWithCode from './TextWithCode'
import type { Card } from '../../cards/model'
import type { ReactNode } from 'react'
import type { SessionProgress } from '../../cards/sessionProgress'

function answerOf({ type, options, answer }: Card) {
  if (type === 'open') return { text: answer, reason: '' }
  return options.find(({ correct }) => correct) ?? { text: '', reason: '' }
}

type SessionEndProps = { session: SessionProgress; basics: ReactNode; onNew: () => void }

export default function SessionEnd({ session: { total, missed }, basics, onNew }: SessionEndProps) {
  const navigate = useNavigate()
  const title = useRef<HTMLHeadingElement>(null)

  useEffect(() => title.current?.focus(), [])

  return (
    <div className={`${SHEET} space-y-4 p-4 sm:p-5`}>
      <div>
        <h2 ref={title} tabIndex={-1} className="text-lg font-semibold outline-none">
          Session complete
        </h2>
        <p className="text-tinta-fraca">
          {total - missed.length} of {total} right the first time
        </p>
        {basics}
      </div>

      {missed.length === 0 ? (
        <p>No mistakes this time.</p>
      ) : (
        <div>
          <h3 id="read-again" className="font-semibold">
            Worth reading again
          </h3>
          <ul aria-labelledby="read-again" lang="pt-BR" className="divide-y divide-apagado text-sm">
            {missed.map((card) => {
              const { text, reason } = answerOf(card)
              return (
                <li key={card.id} className="space-y-1 break-words py-3">
                  <p className="font-medium">
                    <TextWithCode text={card.question} />
                  </p>
                  <p>
                    <TextWithCode text={text} />
                  </p>
                  {reason !== '' && (
                    <p className="text-tinta-fraca">
                      <TextWithCode text={reason} />
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => navigate('/')}>Back to tasks</Button>
        <Button variant="primary" onClick={onNew}>
          New session
        </Button>
      </div>
    </div>
  )
}
