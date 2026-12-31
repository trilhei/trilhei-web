// `includes` recusa um valor que pode estar fora da lista, que é justamente o caso a conferir
export const isOneOf = <T>(list: readonly T[], value: unknown): value is T => list.includes(value as T)
