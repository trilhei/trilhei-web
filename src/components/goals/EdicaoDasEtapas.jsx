import { useState } from 'react'
import { ArrowDownIcon, ArrowUpIcon, TrashIcon } from 'lucide-react'
import Button from '../Button'
import Input from '../Input'
import SortableList from '../SortableList'
import { BOTAO_DE_ICONE, FOLHA } from '../folha'
import { readList } from '../../goals/stepList'
import { useMetas } from '../../metas/metasContexto'
import { GOAL_LIMITS, stepsOf } from '../../goals/model'
import { useAcoesComDesfazer } from '../../tasks/desfazerContexto'
import CampoDeEtapas from './CampoDeEtapas'

const ICONE = `${BOTAO_DE_ICONE} disabled:opacity-30 disabled:hover:bg-transparent`

function CampoDeNome({ label, value, onSalvar, className = '' }) {
  const [texto, setTexto] = useState(value)

  function sair() {
    const newItem = texto.trim()
    setTexto(newItem === '' ? value : newItem)
    if (newItem !== '' && newItem !== value) onSalvar(newItem)
  }

  return (
    <Input
      type="text"
      aria-label={`${label}: ${value}`}
      maxLength={GOAL_LIMITS.titulo}
      value={texto}
      className={className}
      onChange={(event) => setTexto(event.target.value)}
      onBlur={sair}
      onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
    />
  )
}

function NovasEtapas({ goal }) {
  const { acrescentar } = useMetas()
  const [texto, setTexto] = useState('')
  const list = readList(texto, stepsOf(goal).length)

  function salvar(event) {
    event.preventDefault()
    if (list.erros.length > 0 || list.modulos.length === 0) return
    acrescentar(goal.id, list.modulos)
    setTexto('')
  }

  return (
    <form onSubmit={salvar} className={`${FOLHA} space-y-3 p-4 sm:p-5`}>
      <CampoDeEtapas label="New steps" value={texto} list={list} onChange={setTexto} />
      <Button type="submit" variante="principal" className="w-full">
        Add steps
      </Button>
    </form>
  )
}

export default function EdicaoDasEtapas({ goal }) {
  const { renomearModulo, moverModulo, removerModulo, renomearEtapa, moverEtapa, removerEtapa, trocarModulos } =
    useMetas()
  const { oferecerDesfazer } = useAcoesComDesfazer()
  const comDesfazer = (texto, remove) => {
    oferecerDesfazer(texto, () => trocarModulos(goal.id, goal.modulos))
    remove()
  }

  return (
    <>
      {goal.modulos.map((module, index) => (
        <section key={module.id} aria-label={module.nome || 'Steps'} className={`${FOLHA} space-y-2 p-3`}>
          {module.nome !== '' && (
            <div className="flex items-center">
              <CampoDeNome
                key={module.nome}
                label="Module"
                value={module.nome}
                className="font-semibold"
                onSalvar={(nome) => renomearModulo(goal.id, module.id, nome)}
              />
              <button
                type="button"
                aria-label={`Move up: ${module.nome}`}
                disabled={index === 0}
                className={ICONE}
                onClick={() => moverModulo(goal.id, index, index - 1)}
              >
                <ArrowUpIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Move down: ${module.nome}`}
                disabled={index === goal.modulos.length - 1}
                className={ICONE}
                onClick={() => moverModulo(goal.id, index, index + 1)}
              >
                <ArrowDownIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Delete module: ${module.nome}`}
                className={ICONE}
                onClick={() => comDesfazer('Module deleted', () => removerModulo(goal.id, module.id))}
              >
                <TrashIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
          <SortableList
            items={module.etapas}
            getLabel={({ titulo }) => titulo}
            onMove={(from, to) => moverEtapa(goal.id, module.id, from, to)}
            className="space-y-1"
            renderItem={(step) => (
              <>
                <CampoDeNome
                  key={step.titulo}
                  label="Step"
                  value={step.titulo}
                  onSalvar={(titulo) => renomearEtapa(goal.id, step.id, titulo)}
                />
                <button
                  type="button"
                  aria-label={`Delete step: ${step.titulo}`}
                  className={ICONE}
                  onClick={() => comDesfazer('Step deleted', () => removerEtapa(goal.id, step.id))}
                >
                  <TrashIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
          />
        </section>
      ))}
      <NovasEtapas goal={goal} />
    </>
  )
}
