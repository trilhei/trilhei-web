const TRECHO_DE_CODIGO = /`([^`]+)`/

type Props = { texto: string }

export default function TextoComCodigo({ texto }: Props) {
  // O split com grupo devolve texto e código alternados: os de posição ímpar são código
  return texto.split(TRECHO_DE_CODIGO).map((part, position) =>
    position % 2 === 1 ? (
      <code key={position} className="break-words rounded bg-apagado px-1 font-mono text-[0.9em] text-tinta">
        {part}
      </code>
    ) : (
      part
    ),
  )
}
