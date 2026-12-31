const IMPORTED = 'backup-imported'

export const announceImport = () => window.dispatchEvent(new Event(IMPORTED))

// Returns the function that stops listening, to use directly in an effect
export function onImported(onImport: () => void) {
  window.addEventListener(IMPORTED, onImport)
  return () => window.removeEventListener(IMPORTED, onImport)
}
