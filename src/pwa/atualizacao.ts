type OnNewVersion = (record: ServiceWorkerRegistration) => void

export function vigiarVersao(container: ServiceWorkerContainer, aoHaverNova: OnNewVersion, pagina = document) {
  let record: ServiceWorkerRegistration | null = null
  let ativo = true
  // Sem uma versão instalada antes desta página, o que termina de instalar é a primeira, e não uma nova
  const jaInstalado = Boolean(container.controller)

  function notify() {
    if (ativo && jaInstalado && record?.waiting) aoHaverNova(record)
  }

  function acompanhar() {
    record?.installing?.addEventListener('statechange', notify)
  }

  function procurar() {
    if (pagina.visibilityState === 'visible') record?.update().catch(() => {})
  }

  container
    .register('/sw.js')
    .then((newItem) => {
      record = newItem
      if (!ativo) return
      notify()
      acompanhar()
      record.addEventListener('updatefound', acompanhar)
    })
    .catch((error) => console.error('O app não vai abrir sem internet nesta visita.', error))
  pagina.addEventListener('visibilitychange', procurar)

  return () => {
    ativo = false
    record?.removeEventListener('updatefound', acompanhar)
    pagina.removeEventListener('visibilitychange', procurar)
  }
}

export function aplicarVersao(
  container: Pick<ServiceWorkerContainer, 'addEventListener'>,
  record: ServiceWorkerRegistration,
  recarregar: () => void,
) {
  if (!record.waiting) {
    recarregar()
    return
  }
  container.addEventListener('controllerchange', recarregar, { once: true })
  record.waiting.postMessage('update')
}
