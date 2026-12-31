import { Volume2Icon } from 'lucide-react'
import { hasSound } from '../sounds/focusSound'
import { useSound } from '../sounds/soundContext'
import InlineOptions from './InlineOptions'
import type { InlineOption } from './InlineOptions'
import type { FocusSound } from '../sounds/focusSound'

const OPTIONS: InlineOption<FocusSound['type']>[] = [
  { value: 'none', label: 'Off' },
  { value: 'pink', label: 'Pink' },
  { value: 'white', label: 'White' },
  { value: 'brown', label: 'Brown' },
]

export default function BackgroundNoise() {
  const { sound, changeSound } = useSound()

  return (
    <fieldset className="mt-4 min-w-0 border-t border-apagado pt-4 text-sm">
      <legend className="float-left mb-2 w-full text-tinta-fraca">Background noise</legend>
      <div className="clear-both">
        <InlineOptions name="sound" options={OPTIONS} value={sound.type} onChange={(type) => changeSound({ type })} />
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
