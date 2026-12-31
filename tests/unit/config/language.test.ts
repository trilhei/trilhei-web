import { readFileSync, readdirSync } from 'node:fs'
import { extname, relative } from 'node:path'
import { parseSync } from 'vite'
import { describe, expect, it } from 'vitest'

const NOT_OURS = ['node_modules', 'dist', 'playwright-report', 'test-results', '.git', '.specs', '.vercel']

// The browser reads these three as they are, without the build
const PLAIN_JAVASCRIPT = ['postcss.config.js', 'public/theme.js', 'pwa/sw.js']

// Colors keep their names in this file, and the others read what the previous app saved
const MAY_USE_OLD_NAMES = [
  'tailwind.config.ts',
  'src/backup/legacy.ts',
  'tests/unit/backup/legacy.test.ts',
  'tests/unit/backup/samples.test.ts',
  'tests/unit/cards/import.test.ts',
  'tests/unit/config/language.test.ts',
]

const OLD_FIELDS =
  `iscompleted focos minutos metas nome periodo fimDoPeriodo ritmo porDia dias pausada criadaEm concluidaEm
  ultimoDia trilhaId modulos etapas titulo feitaEm conceitoId cartoes assunto tema nivel pergunta dica resposta fonte
  alternativas texto certa motivo afirmacao revisoes passo proxima ultima vezes erros respostas cartao certo formato
  preferencias quantidade escondidos niveis ativa porTarefa rodando fimEm restanteMs focosConcluidos pausaCurta
  pausaLonga temas conceitos trilhas ajudam versao exportadoEm carregar salvar guardar normalizar montar criar juntar
  acrescentar registrar situacao`.split(/\s+/)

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

// Names and whole texts of the code. Messages and test titles are sentences, and never match a single word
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

describe('language of the code', () => {
  it('WEB-02.6: only the files the browser reads directly are in JavaScript', () => {
    expect(files.filter((file) => /^\.[cm]?jsx?$/.test(extname(file))).sort()).toEqual(PLAIN_JAVASCRIPT)
  })

  it('WEB-02.8: the names of the previous app are only in the converter', () => {
    const found = files
      .filter((file) => /\.(tsx?|js)$/.test(file) && !MAY_USE_OLD_NAMES.includes(file))
      .flatMap((file) => {
        const { fields, values } = wordsOf(parseSync(file, readFileSync(file, 'utf8')).program)
        return [
          ...fields.filter((name) => OLD_FIELDS.includes(name)),
          ...values.filter((value) => OLD_VALUES.includes(value)),
        ].map((name) => `${file}: ${name}`)
      })
    expect([...new Set(found)]).toEqual([])
  })
})
