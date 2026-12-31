export function vigiarVersao(container, aoHaverNova, pagina = document) {
  let registro = null
  let ativo = true
  // Sem uma versão instalada antes desta página, o que termina de instalar é a primeira, e não uma nova
  const jaInstalado = Boolean(container.controller)

  function avisar() {
    if (ativo && jaInstalado && registro.waiting) aoHaverNova(registro)
  }

  function acompanhar() {
    registro.installing?.addEventListener('statechange', avisar)
  }

  function procurar() {
    if (pagina.visibilityState === 'visible') registro?.update().catch(() => {})
  }

  container
    .register('/sw.js')
    .then((novo) => {
      registro = novo
      if (!ativo) return
      avisar()
      acompanhar()
      registro.addEventListener('updatefound', acompanhar)
    })
    .catch((erro) => console.error('O app não vai abrir sem internet nesta visita.', erro))
  pagina.addEventListener('visibilitychange', procurar)

  return () => {
    ativo = false
    registro?.removeEventListener('updatefound', acompanhar)
    pagina.removeEventListener('visibilitychange', procurar)
  }
}

export function aplicarVersao(container, registro, recarregar) {
  if (!registro.waiting) {
    recarregar()
    return
  }
  container.addEventListener('controllerchange', recarregar, { once: true })
  registro.waiting.postMessage('atualizar')
}
