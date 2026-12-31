const IMPORTED = 'backup-imported'

export const announceImport = () => window.dispatchEvent(new Event(IMPORTED))

// Devolve a função que para de ouvir, para usar direto em um efeito
export function onImported(onImport: () => void) {
  window.addEventListener(IMPORTED, onImport)
  return () => window.removeEventListener(IMPORTED, onImport)
}
