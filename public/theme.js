// Runs before the first paint, so the app does not flash in the default theme. The CSP does not accept a script inside the HTML
try {
  const theme = JSON.parse(localStorage.getItem('theme'))
  if (typeof theme === 'string') document.documentElement.dataset.theme = theme
} catch {
  // Without a saved theme that can be read, the default one applies
}
