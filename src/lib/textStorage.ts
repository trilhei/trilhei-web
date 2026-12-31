// The two calls the app needs from localStorage, so tests can pass a simple object
export type TextStorage = Pick<Storage, 'getItem' | 'setItem'>
