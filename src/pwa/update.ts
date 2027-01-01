// A versão nova baixa em segundo plano e espera. O navegador a ativa quando nenhuma aba usa mais a anterior
export function registerServiceWorker(container: ServiceWorkerContainer, page = document) {
  container
    .register('/sw.js')
    .then((record) => {
      page.addEventListener('visibilitychange', () => {
        if (page.visibilityState === 'visible') record.update().catch(() => {})
      })
    })
    .catch((error) => console.error('The app will not open offline in this visit.', error))
}
