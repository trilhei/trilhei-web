import { readFileSync, readdirSync } from 'node:fs'
import { extname, relative } from 'node:path'
import { parseSync } from 'vite'
import { describe, expect, it } from 'vitest'

const NOT_OURS = ['node_modules', '.claude', 'dist', 'playwright-report', 'test-results', '.git', '.specs', '.vercel']

// O navegador lê estes três como estão, sem o build
const PLAIN_JAVASCRIPT = ['postcss.config.js', 'public/theme.js', 'pwa/sw.js']

// As cores mantêm os nomes neste arquivo, e os outros leem o que o app anterior gravou
const MAY_USE_OLD_NAMES = [
  'tailwind.config.ts',
  'src/backup/legacy.ts',
  'tests/unit/backup/legacy.test.ts',
  'tests/unit/backup/samples.test.ts',
  'tests/unit/cards/import.test.ts',
  'tests/unit/config/language.test.ts',
]

// Aqui as mesmas palavras são texto da tela. Os nomes de campo continuam conferidos
const PORTUGUESE_TEXTS = /^src\/language\/pt\//

const OLD_FIELDS =
  `iscompleted focos minutos metas nome periodo fimDoPeriodo ritmo porDia dias pausada criadaEm concluidaEm
  ultimoDia trilhaId modulos etapas titulo feitaEm conceitoId cartoes assunto tema nivel pergunta dica resposta fonte
  alternativas texto certa motivo afirmacao revisoes passo proxima ultima vezes erros respostas cartao certo formato
  preferencias quantidade escondidos niveis ativa porTarefa rodando fimEm restanteMs focosConcluidos pausaCurta
  pausaLonga temas conceitos trilhas ajudam versao exportadoEm carregar salvar guardar normalizar montar criar juntar
  acrescentar registrar situacao aberta completar`.split(/\s+/)

const OLD_VALUES = `alta media baixa diaria uteis semanal mensal semana mes ano iniciante intermediario avancado
  verdadeiro-falso aberta foco pausaCurta pausaLonga nenhum rosa branco marrom padrao claro escuro focos metas
  metas_backup cartoes cartoes_backup revisoes revisoes_backup respostas revisao_preferencias som tema
  gerenciador-de-tarefas`.split(/\s+/)

const files = readdirSync('.', { withFileTypes: true })
  .filter((item) => !NOT_OURS.includes(item.name))
  .flatMap((item) =>
    item.isDirectory()
      ? readdirSync(item.name, { recursive: true, withFileTypes: true })
          .filter((child) => child.isFile())
          .map((child) => relative('.', `${child.parentPath}/${child.name}`))
      : [item.name],
  )

type Node = { type?: string; name?: unknown; value?: unknown }

// Nomes e textos inteiros do código. Mensagens e títulos de teste são frases, e nunca são iguais a uma palavra só
function wordsOf(node: unknown): { fields: string[]; values: string[] } {
  const fields: string[] = []
  const values: string[] = []
  const visit = (item: unknown) => {
    if (item === null || typeof item !== 'object') return
    const { type, name, value } = item as Node
    if ((type === 'Identifier' || type === 'JSXIdentifier') && typeof name === 'string') fields.push(name)
    if (type === 'Literal' && typeof value === 'string') values.push(value)
    Object.values(item).forEach(visit)
  }
  visit(node)
  return { fields, values }
}

describe('idioma do código', () => {
  it('WEB-02.6: só os arquivos que o navegador lê direto estão em JavaScript', () => {
    expect(files.filter((file) => /^\.[cm]?jsx?$/.test(extname(file))).sort()).toEqual(PLAIN_JAVASCRIPT)
  })

  it('WEB-02.8: os nomes do app anterior só aparecem no conversor', () => {
    const found = files
      .filter((file) => /\.(tsx?|js)$/.test(file) && !MAY_USE_OLD_NAMES.includes(file))
      .flatMap((file) => {
        const { fields, values } = wordsOf(parseSync(file, readFileSync(file, 'utf8')).program)
        return [
          ...fields.filter((name) => OLD_FIELDS.includes(name)),
          ...(PORTUGUESE_TEXTS.test(file) ? [] : values.filter((value) => OLD_VALUES.includes(value))),
        ].map((name) => `${file}: ${name}`)
      })
    expect([...new Set(found)]).toEqual([])
  })
})
