import { useState } from 'react'
import { ArrowDownIcon, ArrowUpIcon, TrashIcon } from 'lucide-react'
import Button from '../Button'
import Input from '../Input'
import SortableList from '../SortableList'
import { BOTAO_DE_ICONE, FOLHA } from '../folha'
import { readList } from '../../goals/stepList'
import { useGoals } from '../../goals/goalsContext'
import { GOAL_LIMITS, stepsOf } from '../../goals/model'
import { useActionsWithUndo } from '../../tasks/undoContext'
import CampoDeEtapas from './CampoDeEtapas'
import type { Goal } from '../../goals/model'
import type { SyntheticEvent } from 'react'

const ICONE = `${BOTAO_DE_ICONE} disabled:opacity-30 disabled:hover:bg-transparent`

type CampoDeNomeProps = { label: string; value: string; onSalvar: (nome: string) => void; className?: string }

function CampoDeNome({ label, value, onSalvar, className = '' }: CampoDeNomeProps) {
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

type NovasEtapasProps = { goal: Goal }

function NovasEtapas({ goal }: NovasEtapasProps) {
  const { append } = useGoals()
  const [texto, setTexto] = useState('')
  const list = readList(texto, stepsOf(goal).length)

  function salvar(event: SyntheticEvent) {
    event.preventDefault()
    if (list.erros.length > 0 || list.modulos.length === 0) return
    append(goal.id, list.modulos)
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

type EdicaoDasEtapasProps = { goal: Goal }

export default function EdicaoDasEtapas({ goal }: EdicaoDasEtapasProps) {
  const { renameModule, moveModule, removeModule, renameStep, moveStep, removeStep, setModules } = useGoals()
  const { offerUndo } = useActionsWithUndo()
  const comDesfazer = (texto: string, remove: () => void) => {
    offerUndo(texto, () => setModules(goal.id, goal.modulos))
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
                onSalvar={(nome) => renameModule(goal.id, module.id, nome)}
              />
              <button
                type="button"
                aria-label={`Move up: ${module.nome}`}
                disabled={index === 0}
                className={ICONE}
                onClick={() => moveModule(goal.id, index, index - 1)}
              >
                <ArrowUpIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Move down: ${module.nome}`}
                disabled={index === goal.modulos.length - 1}
                className={ICONE}
                onClick={() => moveModule(goal.id, index, index + 1)}
              >
                <ArrowDownIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Delete module: ${module.nome}`}
                className={ICONE}
                onClick={() => comDesfazer('Module deleted', () => removeModule(goal.id, module.id))}
              >
                <TrashIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
          <SortableList
            items={module.etapas}
            getLabel={({ titulo }) => titulo}
            onMove={(from, to) => moveStep(goal.id, module.id, from, to)}
            className="space-y-1"
            renderItem={(step) => (
              <>
                <CampoDeNome
                  key={step.titulo}
                  label="Step"
                  value={step.titulo}
                  onSalvar={(titulo) => renameStep(goal.id, step.id, titulo)}
                />
                <button
                  type="button"
                  aria-label={`Delete step: ${step.titulo}`}
                  className={ICONE}
                  onClick={() => comDesfazer('Step deleted', () => removeStep(goal.id, step.id))}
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
