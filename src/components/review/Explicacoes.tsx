import { CheckIcon, XIcon } from 'lucide-react'
import TextoComCodigo from './TextoComCodigo'
import { inOrder } from '../../cards/session'
import type { Card, CardOption } from '../../cards/model'

type AlternativaProps = { option: CardOption; escolhida: boolean }

function Alternativa({ option: { texto, certa, motivo }, escolhida }: AlternativaProps) {
  const Icone = certa ? CheckIcon : XIcon
  return (
    <li className="flex gap-3 py-3">
      <span className={certa ? 'text-folha' : 'text-tomate'}>
        <Icone className="h-5 w-5" aria-hidden="true" />
        <span className="sr-only">{certa ? 'Right' : 'Wrong'}</span>
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <p lang="pt-BR" className={`break-words ${certa ? 'font-semibold' : 'font-medium'}`}>
          <TextoComCodigo texto={texto} />
        </p>
        {motivo === '' ? (
          <p className="text-tinta-fraca">No explanation yet</p>
        ) : (
          <p lang="pt-BR" className="break-words text-tinta-fraca">
            <TextoComCodigo texto={motivo} />
          </p>
        )}
        {escolhida && <p className="mt-1 font-medium">Your answer</p>}
      </div>
    </li>
  )
}

type ExplicacoesProps = { cartao: Card; order?: number[] | undefined; escolhida?: number | null }

export default function Explicacoes({ cartao, order, escolhida = null }: ExplicacoesProps) {
  if (cartao.tipo === 'aberta') {
    return (
      <p lang="pt-BR" data-testid="resposta" className="break-words rounded-xl bg-fundo p-4">
        <TextoComCodigo texto={cartao.resposta} />
      </p>
    )
  }
  const certa = cartao.alternativas.findIndex((option) => option.certa)
  const indexes = order ?? [certa, ...cartao.alternativas.map((_, i) => i).filter((i) => i !== certa)]
  return (
    <ul aria-label="Why" className="divide-y divide-apagado border-y border-apagado">
      {inOrder(cartao, indexes).map(({ option, index }) => (
        <Alternativa key={index} option={option} escolhida={index === escolhida} />
      ))}
    </ul>
  )
}
