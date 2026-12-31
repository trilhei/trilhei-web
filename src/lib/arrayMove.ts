const isValidIndex = (list: readonly unknown[], i: number) => Number.isInteger(i) && i >= 0 && i < list.length

export function arrayMove<T>(list: readonly T[], from: number, to: number): T[] {
  const copy = [...list]
  if (!isValidIndex(list, from) || !isValidIndex(list, to)) return copy
  copy.splice(to, 0, ...copy.splice(from, 1))
  return copy
}
