import { useEffect, useState } from 'react'
import { applyVersion, watchVersion } from './update'

// Returns how to apply the version that is waiting, or nothing while there is none
export function useNewVersion(container: ServiceWorkerContainer | undefined, reload: () => void) {
  const [record, setRecord] = useState<ServiceWorkerRegistration | null>(null)

  useEffect(() => (container ? watchVersion(container, setRecord) : undefined), [container])

  return container && record ? () => applyVersion(container, record, reload) : null
}
