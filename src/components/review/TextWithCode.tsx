const CODE_SPAN = /`([^`]+)`/

type Props = { texto: string }

export default function TextWithCode({ texto }: Props) {
  // A split with a group returns text and code in turns: odd positions are code
  return texto.split(CODE_SPAN).map((part, position) =>
    position % 2 === 1 ? (
      <code key={position} className="break-words rounded bg-apagado px-1 font-mono text-[0.9em] text-tinta">
        {part}
      </code>
    ) : (
      part
    ),
  )
}
