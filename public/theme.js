// Roda antes da primeira pintura, para o app não piscar no tema padrão. A CSP não aceita um script dentro do HTML
try {
  const theme = JSON.parse(localStorage.getItem('theme'))
  if (typeof theme === 'string') document.documentElement.dataset.theme = theme
} catch {
  // Sem um tema gravado que dê para ler, vale o padrão
}
