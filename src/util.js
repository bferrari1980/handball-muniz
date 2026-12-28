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
