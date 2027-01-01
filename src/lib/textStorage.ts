// As duas chamadas que o app usa do localStorage, para os testes poderem passar um objeto simples
export type TextStorage = Pick<Storage, 'getItem' | 'setItem'>

// Devolve a função que volta ao texto de agora as chaves que mudaram. Apaga todas antes, para o texto antigo caber
export function rememberTexts(storage: TextStorage & Pick<Storage, 'removeItem'>, keys: string[]) {
  const texts = keys.map((key) => [key, storage.getItem(key)] as const)
  return () => {
    const changed = texts.filter(([key, text]) => storage.getItem(key) !== text)
    changed.forEach(([key]) => storage.removeItem(key))
    changed.forEach(([key, text]) => text !== null && storage.setItem(key, text))
  }
}
