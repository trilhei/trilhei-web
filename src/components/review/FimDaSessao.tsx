import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../Button'
import { FOLHA } from '../folha'
import TextoComCodigo from './TextoComCodigo'
import type { Card } from '../../cards/model'
import type { ReactNode } from 'react'
import type { SessionProgress } from '../../cards/sessionProgress'

function respostaDe({ tipo, alternativas, resposta }: Card) {
  if (tipo === 'aberta') return { texto: resposta, motivo: '' }
  return alternativas.find(({ certa }) => certa) ?? { texto: '', motivo: '' }
}

type FimDaSessaoProps = { sessao: SessionProgress; bases: ReactNode; onNova: () => void }

export default function FimDaSessao({ sessao: { total, missed }, bases, onNova }: FimDaSessaoProps) {
  const navigate = useNavigate()
  const titulo = useRef<HTMLHeadingElement>(null)

  useEffect(() => titulo.current?.focus(), [])

  return (
    <div className={`${FOLHA} space-y-4 p-4 sm:p-5`}>
      <div>
        <h2 ref={titulo} tabIndex={-1} className="text-lg font-semibold outline-none">
          Session complete
        </h2>
        <p className="text-tinta-fraca">
          {total - missed.length} of {total} right the first time
        </p>
        {bases}
      </div>

      {missed.length === 0 ? (
        <p>No mistakes this time.</p>
      ) : (
        <div>
          <h3 id="reler" className="font-semibold">
            Worth reading again
          </h3>
          <ul aria-labelledby="reler" lang="pt-BR" className="divide-y divide-apagado text-sm">
            {missed.map((cartao) => {
              const { texto, motivo } = respostaDe(cartao)
              return (
                <li key={cartao.id} className="space-y-1 break-words py-3">
                  <p className="font-medium">
                    <TextoComCodigo texto={cartao.pergunta} />
                  </p>
                  <p>
                    <TextoComCodigo texto={texto} />
                  </p>
                  {motivo !== '' && (
                    <p className="text-tinta-fraca">
                      <TextoComCodigo texto={motivo} />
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
        <Button variante="principal" onClick={onNova}>
          New session
        </Button>
      </div>
    </div>
  )
}
