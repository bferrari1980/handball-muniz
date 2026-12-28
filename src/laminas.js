// Dibuja las láminas del calendario (mes de un equipo y uso de cancha semanal)
// en un canvas A4 apaisado. De ahí salen el PDF, el PNG y el JPG.
import { D, DIA, MES, HOY, cap, fC, fL, iso, mas, p2, ACT, RAMA } from './util.js'

const W = 2000
const H = 1414
const M = 56
const COLOR = { p: '#c4161c', g: '#171717' }
const GRIS = '#5c5c5c'
const LINEA = '#c9c9c9'
const T = (peso, px) => `${peso} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`

const cargarImagen = (src) =>
  new Promise((ok, mal) => {
    const i = new Image()
    i.onload = () => ok(i)
    i.onerror = mal
    i.src = src
  })

async function hoja(escudo, titulo, derecha, pie) {
  await Promise.all([document.fonts.load(T(700, 40)), document.fonts.load(T(600, 40))])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d')
  x.fillStyle = '#fff'
  x.fillRect(0, 0, W, H)
  const img = await cargarImagen(escudo)
  const alto = 128
  const ancho = (alto * img.width) / img.height
  x.drawImage(img, M, 32, ancho, alto)
  x.fillStyle = '#171717'
  x.textBaseline = 'alphabetic'
  x.textAlign = 'right'
  x.font = T(700, 62)
  const libre = W - 2 * M - x.measureText(derecha).width - ancho - 70
  x.fillText(derecha, W - M, 138)
  x.textAlign = 'left'
  x.font = T(600, 34)
  x.fillStyle = GRIS
  x.fillText('Handball Muñiz', M + ancho + 28, 72)
  x.fillStyle = '#171717'
  achicar(x, titulo, 700, 72, libre)
  x.fillText(titulo, M + ancho + 28, 140)
  x.fillStyle = COLOR.p
  x.fillRect(0, 180, W, 10)
  // Pie: referencias y fecha de actualización.
  let px = M
  const y = H - 34
  x.font = T(600, 28)
  for (const k of ['p', 'g']) {
    x.fillStyle = COLOR[k]
    x.beginPath()
    x.roundRect(px, y - 22, 26, 26, 6)
    x.fill()
    x.fillStyle = '#171717'
    x.fillText(ACT[k], px + 36, y)
    px += 36 + x.measureText(ACT[k]).width + 40
  }
  x.fillStyle = GRIS
  x.fillText(pie, px, y)
  x.textAlign = 'right'
  x.fillText('Actualizado el ' + fL(HOY()), W - M, y)
  x.textAlign = 'left'
  return { c, x }
}

function achicar(x, t, peso, px, ancho, minimo = 14) {
  do x.font = T(peso, px)
  while (x.measureText(t).width > ancho && --px > minimo)
  return px
}

// Un bloque de color por actividad. Suspendido: gris y tachado.
function bloque(x, texto, act, sus, bx, by, bw, bh) {
  x.fillStyle = sus ? '#e4e4e4' : COLOR[act]
  x.beginPath()
  x.roundRect(bx, by, bw, bh, 7)
  x.fill()
  x.fillStyle = sus ? GRIS : '#fff'
  const px = achicar(x, texto, 600, Math.min(32, Math.floor(bh * 0.76)), bw - 20)
  const ty = by + bh / 2 + px * 0.34
  x.fillText(texto, bx + 10, ty)
  if (sus) x.fillRect(bx + 10, by + bh / 2, x.measureText(texto).width, 2)
}

const acts = (s) => ['p', 'g'].filter((c) => s[c])

export async function laminaMes({ escudo, titulo, mes, sesiones, pie }) {
  const [a, m] = mes.split('-').map(Number)
  const { c, x } = await hoja(escudo, titulo, `${cap(MES[m - 1])} ${a}`, pie)
  const dias = new Date(a, m, 0).getDate()
  const corre = (new Date(a, m - 1, 1).getDay() + 6) % 7
  const filas = Math.ceil((corre + dias) / 7)
  const y0 = 262
  const cw = (W - 2 * M) / 7
  const ch = (H - 84 - y0) / filas
  x.font = T(700, 32)
  x.fillStyle = '#171717'
  x.textAlign = 'center'
  ;[1, 2, 3, 4, 5, 6, 0].forEach((d, i) => x.fillText(cap(DIA[d]), M + cw * (i + 0.5), y0 - 18))
  x.textAlign = 'left'
  for (let n = 1; n <= dias; n++) {
    const i = corre + n - 1
    const cx = M + (i % 7) * cw
    const cy = y0 + Math.floor(i / 7) * ch
    const hoy = sesiones.filter((s) => s.f === mes + '-' + p2(n))
    x.fillStyle = hoy.length ? '#fff' : '#f5f5f5'
    x.fillRect(cx, cy, cw, ch)
    x.strokeStyle = LINEA
    x.lineWidth = 2
    x.strokeRect(cx, cy, cw, ch)
    x.fillStyle = hoy.length ? '#171717' : '#8a8a8a'
    x.font = T(700, 38)
    x.fillText(n, cx + 14, cy + 40)
    // Título de la fecha especial, al lado del número.
    const tit = hoy
      .map((s) => s.tit)
      .filter(Boolean)
      .join(', ')
    if (tit) {
      x.fillStyle = GRIS
      achicar(x, tit, 600, 26, cw - 78)
      x.fillText(tit, cx + 62, cy + 37)
    }
    const items = hoy.flatMap((s) => acts(s).map((k) => ({ t: `${s.h}  ${ACT[k]}`, k, sus: s[k].e === 'sus' })))
    const bh = Math.min(48, (ch - 58) / Math.max(1, items.length) - 6)
    items.forEach((o, j) =>
      bloque(x, o.t + (o.sus ? ' (suspendido)' : ''), o.k, o.sus, cx + 9, cy + 52 + j * (bh + 6), cw - 18, bh),
    )
  }
  return c
}

export const lunesDe = (f) => mas(f, -((D(f).getDay() + 6) % 7))
export const semanasDelMes = (mes) => {
  const [a, m] = mes.split('-').map(Number)
  const l = []
  for (let f = lunesDe(mes + '-01'); f <= iso(new Date(a, m, 0)); f = mas(f, 7)) l.push(f)
  return l
}

// Sesiones de una semana ordenadas por hora y día. `act`: 'pg', 'p' o 'g'.
export function usoSemana(sesiones, lunes, act) {
  const dias = Array.from({ length: 7 }, (_, i) => mas(lunes, i))
  const ss = sesiones.filter((s) => s.f >= dias[0] && s.f <= dias[6] && acts(s).some((k) => act.includes(k)))
  const horas = [...new Set(ss.map((s) => s.h))].sort()
  const celda = (h, f) =>
    ss
      .filter((s) => s.h === h && s.f === f)
      .flatMap((s) =>
        acts(s)
          .filter((k) => act.includes(k))
          .map((k) => ({ s, k, sus: s[k].e === 'sus' })),
      )
      .sort((a, b) => (a.k === b.k ? 0 : a.k === 'p' ? -1 : 1))
  // Más de un equipo con pelota en el mismo horario de inicio.
  const juntos = (l) => l.filter((o) => o.k === 'p' && !o.sus).length > 1
  return { dias, horas, celda, juntos }
}

export async function laminaSemana({ escudo, sesiones, lunes, act, equipo, pie }) {
  const u = usoSemana(sesiones, lunes, act)
  const titulo = act === 'p' ? 'Uso de cancha' : act === 'g' ? 'Uso de gimnasio' : 'Uso de cancha y gimnasio'
  const { c, x } = await hoja(escudo, titulo, `Del ${fC(u.dias[0])} al ${fL(u.dias[6])}`, pie)
  if (act.includes('p')) {
    x.font = T(600, 28)
    x.fillStyle = '#ffe9ae'
    x.fillRect(W / 2 - 360, H - 58, 30, 30)
    x.fillStyle = GRIS
    x.fillText('Más de un equipo con pelota a la misma hora', W / 2 - 318, H - 34)
  }
  const y0 = 262
  const hw = 124
  const cw = (W - 2 * M - hw) / 7
  x.fillStyle = '#171717'
  x.font = T(700, 32)
  x.textAlign = 'center'
  u.dias.forEach((f, i) => x.fillText(`${cap(DIA[D(f).getDay()])} ${fC(f)}`, M + hw + cw * (i + 0.5), y0 - 18))
  x.textAlign = 'left'
  if (!u.horas.length) {
    x.font = T(600, 44)
    x.fillStyle = GRIS
    x.fillText('No hay entrenamientos esta semana.', M, y0 + 90)
    return c
  }
  const filas = u.horas.map((h) => {
    const celdas = u.dias.map((f) => u.celda(h, f))
    return { h, celdas, n: Math.max(1, ...celdas.map((l) => l.length)) }
  })
  const total = filas.reduce((t, f) => t + f.n, 0)
  const paso = Math.min(58, (H - 84 - y0 - filas.length * 16) / total)
  let y = y0
  for (const f of filas) {
    const alto = f.n * paso + 16
    x.strokeStyle = LINEA
    x.lineWidth = 2
    x.strokeRect(M, y, hw, alto)
    x.fillStyle = '#171717'
    x.font = T(700, Math.min(42, alto * 0.7))
    x.fillText(f.h, M + 14, y + Math.min(alto - 12, 46))
    f.celdas.forEach((l, i) => {
      const cx = M + hw + i * cw
      x.fillStyle = u.juntos(l) ? '#ffe9ae' : l.length ? '#fff' : '#f5f5f5'
      x.fillRect(cx, y, cw, alto)
      x.strokeRect(cx, y, cw, alto)
      l.forEach((o, j) => {
        const e = equipo(o.s.e)
        bloque(x, `${e.cat} ${RAMA[e.rama].slice(0, 3)}.`, o.k, o.sus, cx + 8, y + 8 + j * paso, cw - 16, paso - 6)
      })
    })
    y += alto
  }
  return c
}

export const aArchivo = (c, tipo) =>
  new Promise((ok) => c.toBlob(ok, tipo === 'png' ? 'image/png' : 'image/jpeg', 0.92))

// Varias semanas en una sola imagen, una debajo de la otra.
export function apilar(l) {
  if (l.length === 1) return l[0]
  const c = document.createElement('canvas')
  c.width = W
  c.height = H * l.length
  const x = c.getContext('2d')
  l.forEach((h, i) => x.drawImage(h, 0, i * H))
  return c
}

export async function aPdf(l) {
  const { jsPDF } = await import('jspdf')
  const d = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  l.forEach((c, i) => {
    if (i) d.addPage()
    d.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 297, 210)
  })
  return d.output('blob')
}
