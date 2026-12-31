// `includes` refuses a value that may be outside the list, which is exactly the case to check
export const isOneOf = <T>(list: readonly T[], value: unknown): value is T => list.includes(value as T)
