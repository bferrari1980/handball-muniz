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

// Bloque de la grilla: categoría y rama, en una o dos líneas según el lugar.
function cartel(x, e, o, bx, by, bw, bh) {
  x.fillStyle = o.sus ? '#e4e4e4' : COLOR[o.k]
  x.beginPath()
  x.roundRect(bx, by, bw, bh, 7)
  x.fill()
  x.fillStyle = o.sus ? GRIS : '#fff'
  const rama = RAMA[e.rama].slice(0, 3) + '.' + (o.f ? '' : ' (falta fin)')
  const una = `${e.cat} ${rama}`
  x.font = T(600, 30)
  const lineas = bh > 62 && x.measureText(una).width > bw - 20 ? [e.cat, rama] : [una]
  const tope = Math.min(32, Math.floor((bh - 8) / lineas.length))
  const px = Math.min(...lineas.map((t) => achicar(x, t, 600, tope, bw - 16)))
  x.font = T(600, px)
  lineas.forEach((t, i) => {
    const y = by + 8 + i * px * 1.12
    x.fillText(t, bx + 9, y + px * 0.86)
    if (o.sus) x.fillRect(bx + 9, y + px * 0.55, x.measureText(t).width, 2)
  })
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
  const vivos = items.filter((o) => !o.sus)
  // Se pisan si empiezan juntos o si uno empieza antes de que termine el otro.
  const pisa = (a, b) => a.i === b.i || (a.i < b.i ? a.f > b.i : b.f > a.i)
  const choca = (o) =>
    o.k === 'p' && !o.sus && vivos.some((q) => q !== o && q.k === 'p' && q.s.f === o.s.f && pisa(o, q))
  return {
    dias,
    items,
    choca,
    libre: (f) => !vivos.some((o) => o.s.f === f),
    equipos: [...new Set(items.map((o) => o.s.e))],
    deEquipo: (e, f) => items.filter((o) => o.s.e === e && o.s.f === f),
  }
}
// Grilla de media hora: el lugar de cada bloque dice cuándo empieza y termina.
const PASO = 30
const minutos = (h) => +h.slice(0, 2) * 60 + +h.slice(3)
export function grilla(items, dias) {
  const l = items.map((o) => {
    const a = minutos(o.i)
    // Sin hora de fin se dibuja solo la primera media hora.
    return { ...o, o, a, b: o.f ? minutos(o.f) : a + PASO }
  })
  const desde = Math.floor(Math.min(...l.map((q) => q.a)) / PASO) * PASO
  const hasta = Math.ceil(Math.max(...l.map((q) => q.b)) / PASO) * PASO
  const horas = []
  for (let m = desde; m < hasta; m += PASO) horas.push(`${p2(Math.floor(m / 60))}:${p2(m % 60)}`)
  const bloques = (f) => {
    const dia = l.filter((q) => q.s.f === f).sort((x, y) => x.a - y.a || y.b - x.b)
    // Los que coinciden van uno al lado del otro.
    let grupo = []
    let fin = 0
    const cerrar = () => {
      const n = Math.max(0, ...grupo.map((q) => q.carril + 1))
      grupo.forEach((q) => (q.de = n))
      grupo = []
    }
    for (const q of dia) {
      if (q.a >= fin) cerrar()
      const libre = grupo.reduce((m, g) => m.set(g.carril, Math.max(m.get(g.carril) || 0, g.b)), new Map())
      q.carril = [...libre.keys()].sort((x, y) => x - y).find((c) => libre.get(c) <= q.a) ?? libre.size
      grupo.push(q)
      fin = Math.max(fin, q.b)
    }
    cerrar()
    return dia.map((q) => ({
      o: q.o,
      y: (q.a - desde) / PASO,
      alto: (q.b - q.a) / PASO,
      x: q.carril / q.de,
      ancho: 1 / q.de,
    }))
  }
  return { horas, bloques }
}
export const TITULO = { p: 'Uso de cancha', g: 'Uso de gimnasio', pg: 'Entrenamientos por categoría' }

// Cancha o gimnasio: grilla de media hora, para ver qué está libre.
// Las dos juntas: filas por categoría, como ayuda memoria.
async function laminaSemana({ escudo, sesiones, lunes, act, equipos, pie, parte = '' }) {
  const u = usoSemana(sesiones, lunes, act)
  const { c, x } = await hoja(escudo, TITULO[act] + parte, `Del ${fC(u.dias[0])} al ${fL(u.dias[6])}`, pie, act)
  const equipo = (id) => equipos.find((q) => q.id === id)
  const nombre = (id) => {
    const e = equipo(id)
    return `${e.cat} ${RAMA[e.rama].slice(0, 3)}.`
  }
  if (act === 'p') {
    x.font = T(600, 28)
    x.fillStyle = '#ffd35c'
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
  if (!u.items.length) {
    x.font = T(600, 44)
    x.fillStyle = GRIS
    x.fillText('No hay entrenamientos esta semana.', M, y0 + 90)
    return c
  }
  if (act !== 'pg') {
    const g = grilla(u.items, u.dias)
    const fh = Math.min(74, (H - 84 - y0) / g.horas.length)
    const alto = fh * g.horas.length
    x.lineWidth = 2
    x.strokeStyle = LINEA
    u.dias.forEach((f, i) => {
      x.fillStyle = u.libre(f) ? '#f5f5f5' : '#fff'
      x.fillRect(M + hw + i * cw, y0, cw, alto)
    })
    g.horas.forEach((h, i) => {
      x.fillStyle = '#171717'
      x.font = T(700, Math.min(34, fh * 0.72))
      x.fillText(h, M + 14, y0 + i * fh + Math.min(fh * 0.72, 36))
    })
    x.beginPath()
    for (let i = 0; i <= g.horas.length; i++) {
      x.moveTo(M, y0 + i * fh)
      x.lineTo(W - M, y0 + i * fh)
    }
    for (let i = 0; i <= 8; i++) {
      const cx = i ? M + hw + (i - 1) * cw : M
      x.moveTo(cx, y0)
      x.lineTo(cx, y0 + alto)
    }
    x.stroke()
    u.dias.forEach((f, i) => {
      const cx = M + hw + i * cw
      const l = g.bloques(f)
      for (const b of l) {
        const bx = cx + b.x * cw
        const by = y0 + b.y * fh
        if (act === 'p' && u.choca(b.o)) {
          x.fillStyle = '#ffd35c'
          x.fillRect(bx + 1, by + 1, b.ancho * cw - 2, b.alto * fh - 2)
        }
        cartel(x, equipo(b.o.s.e), b.o, bx + 6, by + 6, b.ancho * cw - 12, b.alto * fh - 12)
      }
      if (!l.length) {
        x.textAlign = 'center'
        x.font = T(700, 52)
        x.fillStyle = '#171717'
        x.fillText('LIBRE', cx + cw / 2, y0 + alto / 2 + 18)
        x.textAlign = 'left'
      }
    })
    return c
  }
  const filas = equipos
    .filter((e) => u.equipos.includes(e.id))
    .map((e) => {
      const celdas = u.dias.map((f) => u.deEquipo(e.id, f))
      return { t: nombre(e.id), celdas, n: Math.max(1, ...celdas.map((l) => l.length)) }
    })
  if (!filas.length) {
    x.font = T(600, 44)
    x.fillStyle = GRIS
    x.fillText('No hay entrenamientos de esas categorías esta semana.', M, y0 + 90)
    return c
  }
  const total = filas.reduce((t, f) => t + f.n, 0)
  const paso = Math.min(58, (H - 84 - y0 - filas.length * 16) / total)
  let y = y0
  for (const f of filas) {
    const alto = f.n * paso + 16
    x.strokeStyle = LINEA
    x.lineWidth = 2
    x.strokeRect(M, y, hw, alto)
    x.fillStyle = '#171717'
    achicar(x, f.t, 700, Math.min(36, alto * 0.7), hw - 24)
    x.fillText(f.t, M + 14, y + Math.min(alto - 12, 46))
    f.celdas.forEach((l, i) => {
      const cx = M + hw + i * cw
      x.fillStyle = l.length ? '#fff' : '#f5f5f5'
      x.fillRect(cx, y, cw, alto)
      x.strokeRect(cx, y, cw, alto)
      l.forEach((o, j) => {
        const t = `${ACT[o.k]} ${rango([o.i, o.f])}`
        bloque(x, t, o.k, o.sus, cx + 8, y + 8 + j * paso, cw - 16, paso - 6)
      })
    })
    y += alto
  }
  return c
}

// Por categoría, con muchos equipos la letra no se leería: se reparte en varias hojas.
export async function laminasSemana(o) {
  if (o.act !== 'pg') return [await laminaSemana(o)]
  const u = usoSemana(o.sesiones, o.lunes, o.act)
  const l = o.equipos.filter((e) => u.equipos.includes(e.id))
  const alto = l.reduce((t, e) => t + 16 + 34 * Math.max(1, ...u.dias.map((f) => u.deEquipo(e.id, f).length)), 0)
  const hojas = Math.max(1, Math.ceil(alto / (H - 84 - 262)))
  if (hojas === 1) return [await laminaSemana(o)]
  const por = Math.ceil(l.length / hojas)
  return Promise.all(
    Array.from({ length: Math.ceil(l.length / por) }, (_, i) => i).map((i) =>
      laminaSemana({
        ...o,
        equipos: l.slice(i * por, (i + 1) * por),
        parte: ` (${i + 1} de ${Math.ceil(l.length / por)})`,
      }),
    ),
  )
}

export const aArchivo = (c, tipo) =>
  new Promise((ok) => c.toBlob(ok, tipo === 'png' ? 'image/png' : 'image/jpeg', 0.92))

// Varias hojas en una sola imagen, una debajo de la otra. Los iPhone no pasan de unos 16 millones de píxeles.
export function apilar(l) {
  if (l.length === 1) return l[0]
  const e = Math.min(1, Math.sqrt(16e6 / (W * H * l.length)))
  const w = Math.floor(W * e)
  const h = Math.floor(H * e)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h * l.length
  const x = c.getContext('2d')
  l.forEach((q, i) => x.drawImage(q, 0, i * h, w, h))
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
