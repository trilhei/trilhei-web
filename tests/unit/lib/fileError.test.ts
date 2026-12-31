import { describe, expect, it } from 'vitest'
import { FileError } from '@/lib/fileError'

describe('FileError', () => {
  it('leva o código para a tela e continua sendo um erro com a mensagem', () => {
    const error = new FileError('too-large', 'The file is larger than 5 MB.')
    expect(error).toBeInstanceOf(Error)
    expect(error).toMatchObject({ code: 'too-large', message: 'The file is larger than 5 MB.' })
  })
})
