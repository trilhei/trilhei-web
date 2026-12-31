export default function OpcoesEmLinha({ nome, opcoes, value, onChange, disposicao = 'flex' }) {
  return (
    <div className={`${disposicao} rounded-xl bg-fundo p-1`}>
      {opcoes.map((opcao) => (
        <label
          key={opcao.value}
          className={`relative flex-1 ${opcao.desligada ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
        >
          <input
            type="radio"
            name={nome}
            value={opcao.value}
            aria-label={opcao.descricao}
            checked={value === opcao.value}
            disabled={opcao.desligada}
            onChange={() => onChange(opcao.value)}
            className="peer sr-only"
          />
          <span className="flex h-full min-h-10 items-center justify-center rounded-lg px-1 text-center font-medium leading-tight tabular-nums transition-colors hover:bg-apagado peer-checked:bg-destaque peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta">
            {opcao.rotulo}
          </span>
        </label>
      ))}
    </div>
  )
}
