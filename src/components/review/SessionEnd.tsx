import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../Button'
import { SHEET } from '../sheet'
import { useLanguage } from '../../language/languageContext'
import TextWithCode from './TextWithCode'
import type { ReactNode } from 'react'

export type ReadAgain = { id: string; title: string; answer: string; reason: string }

type SessionEndProps = { total: number; missed: ReadAgain[]; basics?: ReactNode; onNew: () => void }

export default function SessionEnd({ total, missed, basics, onNew }: SessionEndProps) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => heading.current?.focus(), [])

  return (
    <div className={`${SHEET} space-y-4 p-4 sm:p-5`}>
      <div>
        <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
          {t.sessions.complete}
        </h2>
        <p className="text-tinta-fraca">{t.sessions.rightFirstTime(total - missed.length, total)}</p>
        {basics}
      </div>

      {missed.length === 0 ? (
        <p>{t.sessions.noMistakes}</p>
      ) : (
        <div>
          <h3 id="read-again" className="font-semibold">
            {t.sessions.readAgain}
          </h3>
          <ul aria-labelledby="read-again" lang="pt-BR" className="divide-y divide-apagado text-sm">
            {missed.map(({ id, title, answer, reason }) => (
              <li key={id} className="space-y-1 break-words py-3">
                <p className="font-medium">
                  <TextWithCode text={title} />
                </p>
                {answer !== '' && (
                  <p>
                    <TextWithCode text={answer} />
                  </p>
                )}
                {reason !== '' && (
                  <p className="text-tinta-fraca">
                    <TextWithCode text={reason} />
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button className="py-2" onClick={() => navigate('/')}>
          {t.sessions.backToTasks}
        </Button>
        <Button variant="primary" className="py-2" onClick={onNew}>
          {t.sessions.newSession}
        </Button>
      </div>
    </div>
  )
}
