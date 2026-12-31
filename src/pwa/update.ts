type OnNewVersion = (record: ServiceWorkerRegistration) => void

export function watchVersion(container: ServiceWorkerContainer, onNewVersion: OnNewVersion, page = document) {
  let record: ServiceWorkerRegistration | null = null
  let active = true
  // Sem uma versão instalada antes desta página, o que termina de instalar é a primeira, e não uma nova
  const hadVersion = Boolean(container.controller)

  function notify() {
    if (active && hadVersion && record?.waiting) onNewVersion(record)
  }

  function follow() {
    record?.installing?.addEventListener('statechange', notify)
  }

  function lookFor() {
    if (page.visibilityState === 'visible') record?.update().catch(() => {})
  }

  container
    .register('/sw.js')
    .then((newItem) => {
      record = newItem
      if (!active) return
      notify()
      follow()
      record.addEventListener('updatefound', follow)
    })
    .catch((error) => console.error('The app will not open offline in this visit.', error))
  page.addEventListener('visibilitychange', lookFor)

  return () => {
    active = false
    record?.removeEventListener('updatefound', follow)
    page.removeEventListener('visibilitychange', lookFor)
  }
}

export function applyVersion(
  container: Pick<ServiceWorkerContainer, 'addEventListener'>,
  record: ServiceWorkerRegistration,
  reload: () => void,
) {
  if (!record.waiting) {
    reload()
    return
  }
  container.addEventListener('controllerchange', reload, { once: true })
  record.waiting.postMessage('update')
}
