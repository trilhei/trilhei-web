import { useState } from 'react'
import { DownloadIcon, UploadIcon } from 'lucide-react'
import Button from './Button'
import { announceImport } from '../backup/importEvent'
import { MAX_BYTES, createBackup, readBackup, fileName } from '../backup/backup'
import { mergeCards } from '../cards/model'
import {
  addAnswers,
  addReviews,
  loadCards,
  loadPreferences,
  loadAnswers,
  loadReviews,
  mergePreferences,
  saveCards,
  savePreferences,
} from '../cards/storage'
import { addFocuses, loadFocuses } from '../focuses/storage'
import { useGoals } from '../goals/goalsContext'
import { saveGoalsBackup } from '../goals/storage'
import { saveBackup } from '../tasks/storage'
import { ITEM_DE_MENU } from './itemDeMenu'
import { useTasks } from '../tasks/TasksContext'
import type { ReadBackup } from '../backup/backup'
import type { ImportMode } from '../tasks/tasksReducer'
import type { Card } from '../cards/model'
import type { CardReviews } from '../cards/schedule'
import type { ChangeEvent } from 'react'
import type { Goal } from '../goals/model'

function baixar(texto: string, nome: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  URL.revokeObjectURL(url)
}

const count = ({ length }: { length: number }) => `${length} ${length === 1 ? 'task' : 'tasks'}`

function contarMetas({ length }: Goal[] = []) {
  return length === 0 ? '' : ` It also has ${length} ${length === 1 ? 'goal' : 'goals'}.`
}

function contarRevisados(revisoes: CardReviews = {}) {
  const total = Object.keys(revisoes).length
  return total === 0 ? '' : ` It also has ${total} reviewed ${total === 1 ? 'card' : 'cards'}.`
}

function contarCartoes({ length }: Card[] = []) {
  return length === 0 ? '' : ` It also has ${length} of your own cards.`
}

// Nenhum cartão é apagado. No mesmo id, Merge mantém o texto do aparelho e Replace usa o da cópia
function importarCartoes(storage: Storage, cartoes: Card[], mode: ImportMode) {
  const currentItems = loadCards(storage)
  const merged = mergeCards(currentItems, cartoes)
  return saveCards(storage, mode === 'replace' ? merged : mergeCards(merged, currentItems))
}

function importarRevisao(
  storage: Storage,
  { cartoes, revisoes, respostas, preferencias }: ReadBackup,
  mode: ImportMode,
) {
  const comCartoes = cartoes === undefined || importarCartoes(storage, cartoes, mode)
  const comRevisoes = revisoes === undefined || addReviews(storage, revisoes)
  const comRespostas = respostas === undefined || addAnswers(storage, respostas, Date.now())
  const salvas = comCartoes && comRevisoes && comRespostas
  if (preferencias === undefined) return salvas
  return savePreferences(storage, mergePreferences(loadPreferences(storage), preferencias)) && salvas
}

type SeusDadosProps = { storage?: Storage }

export default function SeusDados({ storage = window.localStorage }: SeusDadosProps) {
  const { tasks, getTask, importTasks } = useTasks()
  const { metas, importGoals } = useGoals()
  const [copy, setCopia] = useState<ReadBackup | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [message, setMensagem] = useState('')

  function limpar(texto = '') {
    setCopia(null)
    setConfirmando(false)
    setMensagem(texto)
  }

  function exportar() {
    const now = new Date()
    const copiaAtual = createBackup({
      tasks,
      focos: loadFocuses(storage),
      metas,
      cartoes: loadCards(storage),
      revisoes: loadReviews(storage),
      respostas: loadAnswers(storage),
      preferencias: loadPreferences(storage),
      nowIso: now.toISOString(),
    })
    baixar(copiaAtual, fileName(now))
    limpar('Backup downloaded.')
  }

  async function escolher(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0]
    if (!arquivo) return
    limpar()
    if (arquivo.size > MAX_BYTES) {
      setMensagem('The file is larger than 5 MB.')
    } else {
      try {
        setCopia(readBackup(await arquivo.text(), new Date().toISOString()))
      } catch (error) {
        setMensagem((error as Error).message)
      }
    }
    event.target.value = ''
  }

  function guardarAtuais(copy: ReadBackup) {
    return saveBackup(storage, tasks) && (copy.metas === undefined || saveGoalsBackup(storage, metas))
  }

  function importar(copy: ReadBackup, mode: ImportMode) {
    if (mode === 'replace' && !guardarAtuais(copy)) {
      limpar('Not enough space to back up your current list. Nothing was changed.')
      return
    }
    addFocuses(storage, copy.focos)
    importTasks(copy.tasks, mode)
    if (copy.metas !== undefined) importGoals(copy.metas, mode)
    const comRevisao = importarRevisao(storage, copy, mode)
    announceImport()
    limpar(comRevisao ? 'Backup imported.' : 'Tasks imported, but there was no space for the card reviews.')
  }

  const newItems = copy?.tasks.filter((task) => !getTask(task.id)).length

  return (
    <>
      <button type="button" className={ITEM_DE_MENU} onClick={exportar}>
        <DownloadIcon className="h-5 w-5" aria-hidden="true" />
        Export
      </button>
      <label className={`${ITEM_DE_MENU} focus-within:outline focus-within:outline-2 focus-within:outline-tinta`}>
        <UploadIcon className="h-5 w-5" aria-hidden="true" />
        Import
        <input type="file" accept=".json,application/json" className="sr-only" onChange={escolher} />
      </label>

      {copy && (
        <div className="space-y-3 rounded-xl bg-fundo p-3 text-sm">
          {confirmando ? (
            <p>
              This replaces your current list ({count(tasks)}) with the backup ({count(copy.tasks)}). Are you sure?
            </p>
          ) : (
            <p>
              This backup has {count(copy.tasks)}, {newItems} new to you.{contarMetas(copy.metas)}
              {contarCartoes(copy.cartoes)}
              {contarRevisados(copy.revisoes)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {confirmando ? (
              <Button variante="foco" onClick={() => importar(copy, 'replace')}>
                Yes, replace all
              </Button>
            ) : (
              <>
                <Button variante="principal" onClick={() => importar(copy, 'merge')}>
                  Merge
                </Button>
                <Button className="bg-cartao" onClick={() => setConfirmando(true)}>
                  Replace
                </Button>
              </>
            )}
            <Button variante="discreto" onClick={() => limpar()}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      <p aria-live="polite" className="px-3 py-2 text-sm text-tinta-fraca empty:hidden">
        {message}
      </p>
    </>
  )
}
