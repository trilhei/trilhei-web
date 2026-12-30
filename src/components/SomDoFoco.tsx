import { Volume2Icon } from 'lucide-react'
import { hasSound } from '../sounds/preference'
import { useSound } from '../sounds/soundContext'
import OpcoesEmLinha from './OpcoesEmLinha'
import type { InlineOption } from './OpcoesEmLinha'
import type { FocusSound } from '../sounds/preference'

const OPCOES: InlineOption<FocusSound['tipo']>[] = [
  { value: 'nenhum', label: 'Off' },
  { value: 'rosa', label: 'Pink' },
  { value: 'branco', label: 'White' },
  { value: 'marrom', label: 'Brown' },
]

export default function SomDoFoco() {
  const { sound, changeSound } = useSound()

  return (
    <fieldset className="mt-4 min-w-0 border-t border-apagado pt-4 text-sm">
      <legend className="float-left mb-2 w-full text-tinta-fraca">Background noise</legend>
      <div className="clear-both">
        <OpcoesEmLinha nome="som" options={OPCOES} value={sound.tipo} onChange={(tipo) => changeSound({ tipo })} />
      </div>
      {hasSound(sound) && (
        <label className="mt-1 flex min-h-11 items-center gap-3">
          <Volume2Icon className="h-5 w-5 shrink-0 text-tinta-fraca" aria-hidden="true" />
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            aria-label="Volume"
            value={sound.volume}
            onChange={(event) => changeSound({ volume: Number(event.target.value) })}
            className="h-10 min-w-0 flex-1 cursor-pointer accent-destaque"
          />
        </label>
      )}
    </fieldset>
  )
}
