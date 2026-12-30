// A test writes only the fields its rule reads. `like<Task>({ ... })` says the others are missing on purpose
export const like = <T>(value: unknown) => value as T
