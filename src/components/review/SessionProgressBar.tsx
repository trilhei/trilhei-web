type Props = { doneCount: number; total: number }

export default function SessionProgressBar({ doneCount, total }: Props) {
  return (
    <div>
      <p className="text-sm text-tinta-fraca">
        {doneCount} of {total} done
      </p>
      <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-apagado">
        <span className="block h-full bg-folha transition-all" style={{ width: `${(doneCount / total) * 100}%` }} />
      </span>
    </div>
  )
}
