// Um teste escreve só os campos que a regra dele lê. `like<Task>({ ... })` diz que os outros faltam de propósito
export const like = <T>(value: unknown) => value as T
