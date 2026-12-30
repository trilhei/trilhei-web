const indiceValido = (lista: readonly unknown[], i: number) => Number.isInteger(i) && i >= 0 && i < lista.length

export function arrayMove<T>(lista: readonly T[], from: number, to: number): T[] {
  const copia = [...lista]
  if (!indiceValido(lista, from) || !indiceValido(lista, to)) return copia
  copia.splice(to, 0, ...copia.splice(from, 1))
  return copia
}
