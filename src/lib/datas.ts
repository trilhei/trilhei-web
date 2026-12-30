const UM_DIA_MS = 24 * 60 * 60 * 1000

const doisDigitos = (n: number) => String(n).padStart(2, '0')

const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function mesEDia(dia: string) {
  return `${MESES[Number(dia.slice(5, 7)) - 1]} ${Number(dia.slice(8, 10))}`
}

const MESES_POR_EXTENSO = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export function mesPorExtenso(dia: string) {
  return `${MESES_POR_EXTENSO[Number(dia.slice(5, 7)) - 1]} ${dia.slice(0, 4)}`
}

const DIAS_DA_SEMANA = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function diaDaSemanaEData(dia: string) {
  return `${DIAS_DA_SEMANA[new Date(msDoDia(dia)).getUTCDay()]}, ${mesEDia(dia)}`
}

export function anoSeDiferente(dia: string, hoje: string) {
  const ano = dia.slice(0, 4)
  return hoje.startsWith(ano) ? '' : `, ${ano}`
}

export function formatarCriadaEm(iso: string) {
  const data = new Date(iso)
  const horas = data.getHours()
  const hora = `${horas % 12 || 12}:${doisDigitos(data.getMinutes())} ${horas < 12 ? 'AM' : 'PM'}`
  return `Created ${mesEDia(diaLocal(data.getTime()))}, ${hora}`
}

export function diaLocal(ms: number) {
  const data = new Date(ms)
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`
}

export const msDoDia = (dia: string) => Date.parse(`${dia}T00:00:00Z`)

export const diaDe = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export function ehDiaValido(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const ms = msDoDia(valor)
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(valor)
}

export const somarDias = (dia: string, dias: number) => diaDe(msDoDia(dia) + dias * UM_DIA_MS)

export function diasEntre(de: string, ate: string) {
  return Math.round((msDoDia(ate) - msDoDia(de)) / UM_DIA_MS)
}

export function diasPendente(task: { iscompleted: boolean; createdAt: string }, nowMs: number) {
  if (task.iscompleted) return null
  const passou = nowMs - Date.parse(task.createdAt)
  if (passou < UM_DIA_MS) return null
  return Math.floor(passou / UM_DIA_MS)
}

const MESES_GUARDADOS = 12

// Vale para os históricos, em que cada registro traz o instante em `em`
export function descartarAntigos<T extends { em: string }>(registros: readonly T[], agora: number) {
  const limite = new Date(agora)
  limite.setMonth(limite.getMonth() - MESES_GUARDADOS)
  return registros.filter(({ em }) => Date.parse(em) > limite.getTime())
}
