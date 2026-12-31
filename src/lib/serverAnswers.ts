// Antes de recarregar: sem resposta do servidor, a página de erro do navegador tomaria o lugar do app aberto
export const serverAnswers = () =>
  fetch('/', { method: 'HEAD' }).then(
    (answer) => answer.ok,
    () => false,
  )
