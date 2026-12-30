import { CheckIcon, XIcon } from 'lucide-react'
import TextWithCode from './TextWithCode'
import { inOrder } from '../../cards/session'
import type { Card, CardOption } from '../../cards/model'

type OptionProps = { option: CardOption; chosen: boolean }

function Option({ option: { texto, certa, motivo }, chosen }: OptionProps) {
  const Icon = certa ? CheckIcon : XIcon
  return (
    <li className="flex gap-3 py-3">
      <span className={certa ? 'text-folha' : 'text-tomate'}>
        <Icon className="h-5 w-5" aria-hidden="true" />
        <span className="sr-only">{certa ? 'Right' : 'Wrong'}</span>
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <p lang="pt-BR" className={`break-words ${certa ? 'font-semibold' : 'font-medium'}`}>
          <TextWithCode texto={texto} />
        </p>
        {motivo === '' ? (
          <p className="text-tinta-fraca">No explanation yet</p>
        ) : (
          <p lang="pt-BR" className="break-words text-tinta-fraca">
            <TextWithCode texto={motivo} />
          </p>
        )}
        {chosen && <p className="mt-1 font-medium">Your answer</p>}
      </div>
    </li>
  )
}

type ExplanationsProps = { cartao: Card; order?: number[] | undefined; chosen?: number | null }

export default function Explanations({ cartao, order, chosen = null }: ExplanationsProps) {
  if (cartao.tipo === 'aberta') {
    return (
      <p lang="pt-BR" data-testid="resposta" className="break-words rounded-xl bg-fundo p-4">
        <TextWithCode texto={cartao.resposta} />
      </p>
    )
  }
  const certa = cartao.alternativas.findIndex((option) => option.certa)
  const indexes = order ?? [certa, ...cartao.alternativas.map((_, i) => i).filter((i) => i !== certa)]
  return (
    <ul aria-label="Why" className="divide-y divide-apagado border-y border-apagado">
      {inOrder(cartao, indexes).map(({ option, index }) => (
        <Option key={index} option={option} chosen={index === chosen} />
      ))}
    </ul>
  )
}
