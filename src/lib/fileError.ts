// A tela escolhe a frase pelo `code`, no idioma dela. A mensagem fica em inglês, para quem desenvolve
export class FileError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}
