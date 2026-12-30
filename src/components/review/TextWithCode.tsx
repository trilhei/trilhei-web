const CODE_SPAN = /`([^`]+)`/

type Props = { text: string }

export default function TextWithCode({ text }: Props) {
  // Um split com grupo devolve texto e código alternados: as posições ímpares são código
  return text.split(CODE_SPAN).map((part, position) =>
    position % 2 === 1 ? (
      <code key={position} className="break-words rounded bg-apagado px-1 font-mono text-[0.9em] text-tinta">
        {part}
      </code>
    ) : (
      part
    ),
  )
}
