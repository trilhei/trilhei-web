import { useEffect, useState } from 'react'
import { applyVersion, watchVersion } from './update'

// Devolve como aplicar a versão que está esperando, ou nada enquanto não há nenhuma
export function useNewVersion(container: ServiceWorkerContainer | undefined, reload: () => void) {
  const [record, setRecord] = useState<ServiceWorkerRegistration | null>(null)

  useEffect(() => (container ? watchVersion(container, setRecord) : undefined), [container])

  return container && record ? () => applyVersion(container, record, reload) : null
}
