// Dibuja las láminas del calendario (mes de un equipo y uso de cancha semanal)
// en un canvas A4 apaisado. De ahí salen el PDF, el PNG y el JPG.
import { D, DIA, MES, HOY, cap, fC, fL, hora, iso, mas, p2, rango, ACT, RAMA } from './util.js'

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

async function hoja(escudo, titulo, derecha, pie, act) {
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
  for (const k of act) {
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

export async function laminaMes({ escudo, titulo, mes, sesiones, act, pie }) {
  const [a, m] = mes.split('-').map(Number)
  const { c, x } = await hoja(escudo, titulo, `${cap(MES[m - 1])} ${a}`, pie, act)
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
    const hoy = sesiones.filter((s) => s.f === mes + '-' + p2(n) && acts(s).some((k) => act.includes(k)))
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
    const items = hoy
      .flatMap((s) =>
        acts(s)
          .filter((k) => act.includes(k))
          .map((k) => ({ i: hora(s, k)[0], t: `${rango(hora(s, k))}  ${ACT[k]}`, k, sus: s[k].e === 'sus' })),
      )
      .sort((a, b) => a.i.localeCompare(b.i))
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

// Una semana de todos los equipos. `act`: 'p' cancha, 'g' gimnasio, 'pg' las dos.
export function usoSemana(sesiones, lunes, act) {
  const dias = Array.from({ length: 7 }, (_, i) => mas(lunes, i))
  const items = sesiones
    .filter((s) => s.f >= dias[0] && s.f <= dias[6])
    .flatMap((s) =>
      acts(s)
        .filter((k) => act.includes(k))
        .map((k) => ({ s, k, i: hora(s, k)[0], f: hora(s, k)[1], sus: s[k].e === 'sus' })),
    )
    .sort((a, b) => a.i.localeCompare(b.i))
  const horas = [...new Set(items.map((o) => o.i))].sort()
  const vivos = items.filter((o) => !o.sus)
  // Se pisan si empiezan juntos o si uno empieza antes de que termine el otro.
  const pisa = (a, b) => a.i === b.i || (a.i < b.i ? a.f > b.i : b.f > a.i)
  const choca = (o) =>
    o.k === 'p' && !o.sus && vivos.some((q) => q !== o && q.k === 'p' && q.s.f === o.s.f && pisa(o, q))
  return {
    dias,
    horas,
    choca,
    celda: (h, f) => items.filter((o) => o.i === h && o.s.f === f),
    libre: (f) => !vivos.some((o) => o.s.f === f),
    equipos: [...new Set(items.map((o) => o.s.e))],
    deEquipo: (e, f) => items.filter((o) => o.s.e === e && o.s.f === f),
  }
}
export const TITULO = { p: 'Uso de cancha', g: 'Uso de gimnasio', pg: 'Entrenamientos por categoría' }

// Cancha o gimnasio: filas por hora, para ver qué está libre.
// Las dos juntas: filas por categoría, como ayuda memoria.
export async function laminaSemana({ escudo, sesiones, lunes, act, equipos, pie }) {
  const u = usoSemana(sesiones, lunes, act)
  const { c, x } = await hoja(escudo, TITULO[act], `Del ${fC(u.dias[0])} al ${fL(u.dias[6])}`, pie, act)
  const nombre = (id) => {
    const e = equipos.find((q) => q.id === id)
    return `${e.cat} ${RAMA[e.rama].slice(0, 3)}.`
  }
  if (act === 'p') {
    x.font = T(600, 28)
    x.fillStyle = '#ffe9ae'
    x.fillRect(W / 2 - 300, H - 58, 30, 30)
    x.fillStyle = GRIS
    x.fillText('Equipos que se superponen en la cancha', W / 2 - 258, H - 34)
  }
  const y0 = 262
  const hw = act === 'pg' ? 236 : 124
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
  const filas = (
    act === 'pg'
      ? equipos
          .filter((e) => u.equipos.includes(e.id))
          .map((e) => ({ t: nombre(e.id), celdas: u.dias.map((f) => u.deEquipo(e.id, f)) }))
      : u.horas.map((h) => ({ t: h, celdas: u.dias.map((f) => u.celda(h, f)) }))
  ).map((f) => ({ ...f, n: Math.max(1, ...f.celdas.map((l) => l.length)) }))
  const total = filas.reduce((t, f) => t + f.n, 0)
  const paso = Math.min(58, (H - 84 - y0 - filas.length * 16) / total)
  let y = y0
  for (const f of filas) {
    const alto = f.n * paso + 16
    x.strokeStyle = LINEA
    x.lineWidth = 2
    x.strokeRect(M, y, hw, alto)
    x.fillStyle = '#171717'
    achicar(x, f.t, 700, Math.min(act === 'pg' ? 36 : 42, alto * 0.7), hw - 24)
    x.fillText(f.t, M + 14, y + Math.min(alto - 12, 46))
    f.celdas.forEach((l, i) => {
      const cx = M + hw + i * cw
      x.fillStyle = act === 'p' && l.some(u.choca) ? '#ffe9ae' : l.length ? '#fff' : '#f5f5f5'
      x.fillRect(cx, y, cw, alto)
      x.strokeRect(cx, y, cw, alto)
      l.forEach((o, j) => {
        const t = act === 'pg' ? `${ACT[o.k]} ${rango([o.i, o.f])}` : nombre(o.s.e) + (o.f ? ` hasta ${o.f}` : '')
        bloque(x, t, o.k, o.sus, cx + 8, y + 8 + j * paso, cw - 16, paso - 6)
      })
    })
    y += alto
  }
  if (act !== 'pg') {
    x.textAlign = 'center'
    x.font = T(700, 52)
    x.fillStyle = '#171717'
    u.dias.forEach((f, i) => {
      if (u.horas.every((h) => !u.celda(h, f).length)) x.fillText('LIBRE', M + hw + cw * (i + 0.5), (y0 + y) / 2 + 18)
    })
    x.textAlign = 'left'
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
