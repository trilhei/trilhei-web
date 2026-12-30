import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import type { Concept } from '../../cards/paths'

type Props = { bases: Concept[]; enderecoDaBase: (base: Concept) => string }

export default function BasesQueFaltam({ bases, enderecoDaBase }: Props) {
  if (bases.length === 0) return null
  return (
    <p className="break-words text-sm text-tinta-fraca">
      Builds on:{' '}
      {bases.map((base, index) => (
        <Fragment key={base.id}>
          {index > 0 && ', '}
          <Link
            to={enderecoDaBase(base)}
            lang="pt-BR"
            className="inline-block rounded py-2.5 font-medium text-tinta underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
          >
            {base.tema}
          </Link>
        </Fragment>
      ))}
    </p>
  )
}
