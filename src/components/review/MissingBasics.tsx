import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../language/languageContext'
import type { Concept } from '../../cards/paths'

type Props = { basics: Concept[]; addressOfBasic: (base: Concept) => string }

export default function MissingBasics({ basics, addressOfBasic }: Props) {
  const { t } = useLanguage()
  if (basics.length === 0) return null
  return (
    <p className="break-words text-sm text-tinta-fraca">
      {t.review.buildsOn}{' '}
      {basics.map((base, index) => (
        <Fragment key={base.id}>
          {index > 0 && ', '}
          <Link
            to={addressOfBasic(base)}
            lang="pt-BR"
            className="inline-block rounded py-2.5 font-medium text-tinta underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
          >
            {base.theme}
          </Link>
        </Fragment>
      ))}
    </p>
  )
}
