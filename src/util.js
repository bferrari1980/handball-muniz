export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]
export const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const p2 = (n) => String(n).padStart(2, '0')

// Las fechas se manejan como texto AAAA-MM-DD, siempre en hora de Buenos Aires.
export const iso = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())
export const D = (s) => {
  const [a, b, c] = s.split('-').map(Number)
  return new Date(a, b - 1, c)
}
export const mas = (s, n) => {
  const d = D(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const dias = (a, b) => Math.round((D(b) - D(a)) / 864e5)
export const HOY = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date())

export const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
export const DC = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
export const MES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]
export const cap = (s) => s[0].toUpperCase() + s.slice(1)
export const fC = (s) => (s ? s.slice(8) + '/' + s.slice(5, 7) : '')
export const fL = (s) => (s ? s.slice(8) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '')
// Edad cumplida a hoy (o a la fecha que se pida).
export const edad = (nac, a = HOY()) =>
  nac ? a.slice(0, 4) - nac.slice(0, 4) - (a.slice(5) < nac.slice(5) ? 1 : 0) : null
export const anios = (nac) => (nac ? edad(nac) + (edad(nac) === 1 ? ' año' : ' años') : '')
// Fecha de nacimiento escrita a mano: "12/05/2010", "1/5/2010" o "12052010".
export function leerFecha(t) {
  const m = String(t)
    .trim()
    .match(/^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4})$|^(\d{2})(\d{2})(\d{4})$/)
  if (!m) return null
  const f = `${m[3] || m[6]}-${p2(m[2] || m[5])}-${p2(m[1] || m[4])}`
  return iso(D(f)) === f && edad(f) >= 2 && edad(f) < 100 ? f : null
}
// Pone las barras mientras se escribe.
export function ponerBarras(e) {
  const t = e.target
  if (/^\d{8}$/.test(t.value)) t.value = t.value.replace(/(\d{2})(\d{2})/, '$1/$2/')
  else if (!e.inputType?.startsWith('delete') && /^\d{2}(\/\d{2})?$/.test(t.value)) t.value += '/'
}
export const fD = (s) => cap(DIA[D(s).getDay()]) + ' ' + fC(s)
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : null)
export const pt = (v) => (v == null ? '–' : v + '%')
export const norm = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export const PLAZO = 15
export const ACT = { p: 'Pelota', g: 'Gimnasio' }
export const RAMA = { F: 'Femenino', M: 'Masculino' }
export const PUESTOS = ['Arquero/a', 'Extremo', 'Lateral', 'Central', 'Pivote']

// Pelota y gimnasio pueden tener horarios distintos el mismo día.
//   h, hf: inicio y fin de la actividad principal (pelota, o gimnasio si es la única)
//   hg, hgf: inicio y fin del gimnasio cuando también hay pelota
// Los cargados antes de pedir el fin pueden no tenerlo. Sirve igual para un entrenamiento y para un día habitual.
export const hora = (s, c) => (c === 'g' && s.p && s.hg ? [s.hg, s.hgf || ''] : [s.h, s.hf || ''])
export const rango = ([i, f]) => (f ? `${i} a ${f}` : i)
export const horario = (s) => {
  const l = ['p', 'g'].filter((c) => s[c]).map((c) => [ACT[c], rango(hora(s, c))])
  return l.length < 2 || l[0][1] === l[1][1] ? l[0][1] + ' h' : l.map((x) => x.join(' ')).join(' · ')
}
