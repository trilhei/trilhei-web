import { useState } from 'react'
import { DownloadIcon, UploadIcon } from 'lucide-react'
import Button from './Button'
import { avisarImportacao } from '../backup/aviso'
import { LIMITE_BYTES, criarCopia, lerCopia, nomeDoArquivo } from '../backup/backup'
import { juntarCartoes } from '../cards/model'
import {
  acrescentarRespostas,
  acrescentarRevisoes,
  carregarCartoes,
  carregarPreferencias,
  carregarRespostas,
  carregarRevisoes,
  juntarPreferencias,
  salvarCartoes,
  salvarPreferencias,
} from '../cards/storage'
import { addFocuses, loadFocuses } from '../focuses/storage'
import { useMetas } from '../metas/metasContexto'
import { saveGoalsBackup } from '../goals/storage'
import { saveBackup } from '../tasks/storage'
import { ITEM_DE_MENU } from './itemDeMenu'
import { useTasks } from '../tasks/TasksContext'

function baixar(texto, nome) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  URL.revokeObjectURL(url)
}

const contar = ({ length }) => `${length} ${length === 1 ? 'task' : 'tasks'}`

function contarMetas({ length } = []) {
  return length === 0 ? '' : ` It also has ${length} ${length === 1 ? 'goal' : 'goals'}.`
}

function contarRevisados(revisoes = {}) {
  const total = Object.keys(revisoes).length
  return total === 0 ? '' : ` It also has ${total} reviewed ${total === 1 ? 'card' : 'cards'}.`
}

function contarCartoes({ length } = []) {
  return length === 0 ? '' : ` It also has ${length} of your own cards.`
}

// Nenhum cartão é apagado. No mesmo id, Merge mantém o texto do aparelho e Replace usa o da cópia
function importarCartoes(storage, cartoes, mode) {
  const currentItems = carregarCartoes(storage)
  const merged = juntarCartoes(currentItems, cartoes)
  return salvarCartoes(storage, mode === 'replace' ? merged : juntarCartoes(merged, currentItems))
}

function importarRevisao(storage, { cartoes, revisoes, respostas, preferencias }, mode) {
  const comCartoes = cartoes === undefined || importarCartoes(storage, cartoes, mode)
  const comRevisoes = revisoes === undefined || acrescentarRevisoes(storage, revisoes)
  const comRespostas = respostas === undefined || acrescentarRespostas(storage, respostas, Date.now())
  const salvas = comCartoes && comRevisoes && comRespostas
  if (preferencias === undefined) return salvas
  return salvarPreferencias(storage, juntarPreferencias(carregarPreferencias(storage), preferencias)) && salvas
}

export default function SeusDados({ storage = window.localStorage }) {
  const { tasks, getTask, importTasks } = useTasks()
  const { metas, importarMetas } = useMetas()
  const [copy, setCopia] = useState(null)
  const [confirmando, setConfirmando] = useState(false)
  const [message, setMensagem] = useState('')

  function limpar(texto = '') {
    setCopia(null)
    setConfirmando(false)
    setMensagem(texto)
  }

  function exportar() {
    const now = new Date()
    const copiaAtual = criarCopia({
      tasks,
      focos: loadFocuses(storage),
      metas,
      cartoes: carregarCartoes(storage),
      revisoes: carregarRevisoes(storage),
      respostas: carregarRespostas(storage),
      preferencias: carregarPreferencias(storage),
      nowIso: now.toISOString(),
    })
    baixar(copiaAtual, nomeDoArquivo(now))
    limpar('Backup downloaded.')
  }

  async function escolher(event) {
    const arquivo = event.target.files[0]
    if (!arquivo) return
    limpar()
    if (arquivo.size > LIMITE_BYTES) {
      setMensagem('The file is larger than 5 MB.')
    } else {
      try {
        setCopia(lerCopia(await arquivo.text(), new Date().toISOString()))
      } catch (error) {
        setMensagem(error.message)
      }
    }
    event.target.value = ''
  }

  function guardarAtuais() {
    return saveBackup(storage, tasks) && (copy.metas === undefined || saveGoalsBackup(storage, metas))
  }

  function importar(mode) {
    if (mode === 'replace' && !guardarAtuais()) {
      limpar('Not enough space to back up your current list. Nothing was changed.')
      return
    }
    addFocuses(storage, copy.focos)
    importTasks(copy.tasks, mode)
    if (copy.metas !== undefined) importarMetas(copy.metas, mode)
    const comRevisao = importarRevisao(storage, copy, mode)
    avisarImportacao()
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
              This replaces your current list ({contar(tasks)}) with the backup ({contar(copy.tasks)}). Are you sure?
            </p>
          ) : (
            <p>
              This backup has {contar(copy.tasks)}, {newItems} new to you.{contarMetas(copy.metas)}
              {contarCartoes(copy.cartoes)}
              {contarRevisados(copy.revisoes)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {confirmando ? (
              <Button variante="foco" onClick={() => importar('replace')}>
                Yes, replace all
              </Button>
            ) : (
              <>
                <Button variante="principal" onClick={() => importar('merge')}>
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
