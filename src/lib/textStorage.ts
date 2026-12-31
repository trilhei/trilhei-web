// As duas chamadas que o app usa do localStorage, para os testes poderem passar um objeto simples
export type TextStorage = Pick<Storage, 'getItem' | 'setItem'>
