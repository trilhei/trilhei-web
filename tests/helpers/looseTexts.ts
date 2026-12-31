import { parseSync } from 'vite'

type Node = { type?: string; [key: string]: unknown }

// O que a pessoa lê ou ouve. O resto dos atributos é código
const READ_ALOUD = ['aria-label', 'title', 'placeholder', 'alt', 'label', 'description']
const NOT_TEXT = ['className', 'lang', 'd']
const KEYS = ['Enter', 'Escape', 'Tab', 'Home', 'End']

// Classes do Tailwind, como `min-w-0` e `sm:p-5`, e uma consulta de tela, como `(pointer: coarse)`
const CLASSES =
  /(^|\s)([a-z-]+:[a-z-]|-?(m|p|w|h|min|max|text|bg|px|py|mt|mb|rounded|shrink|translate|scale|inset)-|(flex|grid|absolute|relative)\b)/
const isCode = (text: string) =>
  KEYS.includes(text) || /^\(.*\)$/.test(text) || (CLASSES.test(text) && !/[A-Z?!]|\.(\s|$)/.test(text))

const hasSentence = (text: string) =>
  /^[^\p{Ll}]*\p{Lu}(\p{Ll}| \p{Ll}{2})/u.test(text) || /[A-Za-z]{2,}[,.:;]? [a-z]{2,}/.test(text)
// Em `${n} cards`, uma palavra solta já é texto
const hasWordBesideValue = (text: string) => text.includes('{}') && /(^|\s)[a-z]{2,}([\s,.]|$)/.test(text)
// Em `n === 1 ? 'card' : 'cards'`, dentro de uma frase, as duas palavras são texto
const isWord = (node: unknown) =>
  (node as Node).type === 'Literal' && /^\p{Ll}{2,}$/u.test(String((node as Node).value))

const isText = (text: string) => !isCode(text) && (hasSentence(text) || hasWordBesideValue(text))

const nameOf = (node: unknown) => (node as Node | undefined)?.name

// Para quem desenvolve: o console, a mensagem do `useLoad`, a de um FileError e o uso de um hook fora do lugar
function isForDevelopers(node: Node) {
  const callee = node.callee as Node | undefined
  if (node.type === 'NewExpression') return nameOf(callee) === 'FileError'
  return node.type === 'CallExpression' && (nameOf(callee?.object) === 'console' || nameOf(callee) === 'useLoad')
}
const isHookMisuse = (text: string) => /^use[A-Z]\w+ must be used inside </.test(text)

// Os textos escritos direto em um arquivo, em vez de virem de `src/language/`
export function looseTexts(file: string, source: string): string[] {
  const found: string[] = []

  // `aloud`: dentro de um atributo que a pessoa lê. `inPhrase`: dentro de uma frase montada
  function visit(item: unknown, readAloud = false, inPhrase = false) {
    if (item === null || typeof item !== 'object') return
    if (Array.isArray(item)) return item.forEach((child) => visit(child, readAloud, inPhrase))
    const node = item as Node
    const type = node.type ?? ''
    if (type.startsWith('TS') && !type.endsWith('Expression')) return
    if (type.startsWith('Import') || isForDevelopers(node)) return

    let aloud = readAloud
    let phrase = inPhrase || type === 'TemplateLiteral' || type === 'JSXElement' || type === 'JSXFragment'
    if (type === 'JSXAttribute') {
      const attribute = String(nameOf(node.name))
      if (NOT_TEXT.includes(attribute)) return
      aloud = READ_ALOUD.includes(attribute)
      phrase = aloud
    }
    if (type === 'JSXText') {
      const text = String(node.value).trim().replace(/\s+/g, ' ')
      if (/\p{L}{2}/u.test(text)) found.push(text)
      return
    }
    if (phrase && type === 'ConditionalExpression' && isWord(node.consequent) && isWord(node.alternate)) {
      const words = [node.consequent, node.alternate].map((word) => String((word as Node).value))
      if (!words.every(isCode)) found.push(...words)
    }
    const text =
      type === 'Literal' && typeof node.value === 'string'
        ? node.value
        : type === 'TemplateLiteral'
          ? (node.quasis as { value: { cooked: string } }[]).map(({ value }) => value.cooked).join('{}')
          : null
    if (text !== null && !isHookMisuse(text) && (isText(text) || (aloud && /\p{L}{2}/u.test(text)))) found.push(text)
    for (const [key, child] of Object.entries(node)) if (key !== 'type') visit(child, aloud, phrase)
  }

  visit(parseSync(file, source).program.body)
  return found
}
