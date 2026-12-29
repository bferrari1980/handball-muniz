// Datos inventados para mostrar la app. Solo se usa en la base de prueba.
import * as M from './modelo.js'
import { claveFoto } from './fotos.js'
import { D, HOY, mas, p2, dias, norm, PUESTOS } from './util.js'

const USUARIOS = [
  ['Martín', 'Quiroga', 'martin', true, ['0M']],
  ['Carolina', 'Ferreyra', 'carolina', false, ['0F', '2F']],
  ['Pablo', 'Ibarra', 'pablo', false, ['1F', '1M', '3M']],
  ['Sofía', 'Medina', 'sofia', false, ['3F', '2M']],
]
const F = [
  'Agustina',
  'Camila',
  'Lucía',
  'Martina',
  'Julieta',
  'Valentina',
  'Rocío',
  'Milagros',
  'Florencia',
  'Abril',
  'Sol',
  'Brenda',
  'Micaela',
  'Delfina',
  'Candela',
  'Antonella',
]
const V = [
  'Tomás',
  'Lautaro',
  'Joaquín',
  'Facundo',
  'Matías',
  'Franco',
  'Nicolás',
  'Bruno',
  'Ezequiel',
  'Thiago',
  'Ramiro',
  'Iván',
  'Gonzalo',
  'Federico',
  'Santiago',
  'Lucas',
]
const AP = [
  'Acosta',
  'Barrios',
  'Cabrera',
  'Domínguez',
  'Escobar',
  'Figueroa',
  'Godoy',
  'Herrera',
  'Insaurralde',
  'Juárez',
  'Ledesma',
  'Maidana',
  'Navarro',
  'Ojeda',
  'Paredes',
  'Quinteros',
  'Ríos',
  'Sosa',
  'Toledo',
  'Vallejos',
  'Zárate',
  'Bustos',
  'Correa',
  'Duarte',
  'Farías',
  'Gauna',
  'Leiva',
  'Molina',
  'Peralta',
  'Roldán',
]

// Retrato dibujado, para mostrar cómo se ven las fotos sin usar personas reales.
function retrato(r) {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const x = c.getContext('2d')
  const uno = (l) => l[Math.floor(r() * l.length)]
  const piel = uno(['#f0c9a4', '#e0ac7e', '#c98d5e', '#9a6540'])
  const pelo = uno(['#2b1d14', '#4a2f1b', '#7a4b22', '#1a1a1a'])
  const largo = r() < 0.5
  x.fillStyle = uno(['#dfe6ea', '#e9e2d6', '#d9e4dc', '#e8dede'])
  x.fillRect(0, 0, 96, 96)
  const elipse = (color, a, b, w, h) => {
    x.fillStyle = color
    x.beginPath()
    x.ellipse(a, b, w, h, 0, 0, 7)
    x.fill()
  }
  elipse(pelo, 48, largo ? 50 : 38, 27, largo ? 34 : 25)
  elipse(uno(['#c4161c', '#171717', '#ffffff']), 48, 104, 38, 28)
  x.fillStyle = piel
  x.fillRect(40, 58, 16, 20)
  elipse(piel, 48, 46, 20, 24)
  elipse(pelo, 48, 26, 20, 9)
  elipse('#222', 41, 46, 2.2, 2.6)
  elipse('#222', 55, 46, 2.2, 2.6)
  x.strokeStyle = '#7a3b30'
  x.lineWidth = 2.4
  x.beginPath()
  x.arc(48, 53, 7, 0.4, 2.74)
  x.stroke()
  return c.toDataURL('image/jpeg', 0.8)
}

export async function cargarEjemplo(clave, contar) {
  let x = 20270
  const r = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648
  const el = (a) => a[Math.floor(r() * a.length)]
  const hoy = HOY()
  const ini = mas(hoy, -112)
  const dw = D(hoy).getDay()
  const id = {}
  const ops = []
  const equipos = []
  // Pelota: hora y media. Gimnasio: la hora anterior.
  const suma = (h, min) => {
    const t = +h.slice(0, 2) * 60 + +h.slice(3) + min
    return p2(Math.floor(t / 60)) + ':' + p2(t % 60)
  }
  const turno = (h, j) =>
    j === 2
      ? { h: suma(h, -60), hf: h, hg: '', hgf: '' }
      : { h, hf: suma(h, 90), hg: j ? '' : suma(h, -60), hgf: j ? '' : h }

  ;['Mayores A', 'Mayores B', 'Juniors', 'Juveniles'].forEach((cat, i) =>
    ['F', 'M'].forEach((rama, k) => {
      // Si ya crearon ese equipo y no tiene días cargados, se usa ese. Si los tiene, no se toca.
      const mismo = M.S.equipos.find((q) => q.cat === cat && q.rama === rama)
      const e = (id[i + rama] = mismo && !mismo.hor?.length ? mismo.id : M.nuevoId())
      const nombre = mismo?.hor?.length ? cat + ' (ejemplo)' : cat
      const b = k ? [dw + 1, dw + 3, dw + 5] : [dw, dw + 2, dw + 4]
      const h = ['20:30', '20:30', '19:00', '19:00', '17:30', '17:30', '19:00', '16:00'][equipos.length]
      const hor = b.map((d, j) => ({
        d: d % 7,
        ...turno(h, j),
        p: j !== 2,
        g: j !== 1,
        desde: ini,
        hasta: mas(hoy, 90),
      }))
      equipos.push({ id: e, cat, rama, hor })
      ops.push(['set', 'equipos/' + e, { cat: nombre, rama, arch: false, hor }])
    }),
  )

  // Edades creíbles para cada categoría.
  const nacer = (cat, k) => {
    const [min, tramo] = { Juveniles: [15, 3], Juniors: [18, 3] }[cat] || [21, 14]
    return mas(`${hoy.slice(0, 4) - min - (k % tramo)}-01-01`, (k * 53) % 360)
  }
  const jug = []
  const usados = new Set()
  for (const e of equipos) {
    const cant = 13 + Math.floor(r() * 3)
    const nums = [1, 2, 3, 5, 7, 8, 9, 10, 11, 13, 14, 17, 19, 21, 22, 25].sort(() => r() - 0.5)
    for (let i = 0; i < cant; i++) {
      let n, a
      do {
        n = el(e.rama === 'F' ? F : V)
        a = el(AP)
      } while (usados.has(n + a))
      usados.add(n + a)
      const k = jug.length + 1
      jug.push({
        id: M.nuevoId(),
        ficha: {
          dni: String(99100000 + k * 137),
          n,
          a,
          nac: nacer(e.cat, k),
          mail: r() < 0.7 ? norm(n + '.' + a) + '@example.com' : '',
          tel: r() < 0.75 ? '11 5555-0' + (100 + k) : '',
          tut: e.cat === 'Juveniles' ? 'Familia ' + a : '',
        },
        en: {
          [e.id]: {
            num: i === 5 ? '' : String(nums[i]),
            pos: i === 5 ? '' : i < 2 ? PUESTOS[0] : el(PUESTOS.slice(1)),
            alta: i === cant - 1 ? mas(hoy, -45) : ini,
            baja: i === cant - 2 && k % 3 === 0 ? mas(hoy, -30) : '',
          },
        },
        q: i === 3 ? 0.38 : 0.6 + r() * 0.38,
      })
    }
  }
  // Algunos juegan en dos equipos.
  for (const [de, a] of [
    ['2F', '1F'],
    ['2M', '1M'],
    ['3F', '2F'],
    ['2F', '0F'],
  ])
    jug
      .filter((j) => j.en[id[de]] && Object.keys(j.en).length === 1 && !j.en[id[de]].baja)
      .slice(1, 3)
      .forEach((j, i) => (j.en[id[a]] = { num: String(31 + i), pos: j.en[id[de]].pos, alta: mas(hoy, -80), baja: '' }))
  // Algunas lesiones, ya terminadas o en curso.
  const CASOS = [
    [70, 40, 'Esguince de tobillo derecho, grado 2. Hizo kinesiología y volvió con tobillera.'],
    [12, null, 'Tendinitis rotuliana izquierda. Gimnasio sin saltos ni sentadilla profunda.'],
    [35, 15, 'Desgarro de isquiotibiales derecho. Volvió con trabajo progresivo.'],
    [6, null, 'Golpe en el hombro de lanzamiento. Espera estudios.'],
  ]
  CASOS.forEach(([de, a, obs], i) => {
    const j = jug[4 + i * 15]
    j.les = [{ id: M.nuevoId(), desde: mas(hoy, -de), hasta: a ? mas(hoy, -a) : '' }]
    const { id: l, desde, hasta } = j.les[0]
    ops.push(['set', `jugadores/${j.id}/lesiones/${l}`, { desde, hasta, obs, by: 'Entrenador', at: desde }])
  })
  for (const j of jug) {
    const eqs = Object.keys(j.en)
    j.mini = r() < 0.75 ? retrato(r) : ''
    const fl = await claveFoto(j.ficha.dni, j.ficha.nac)
    ops.push(['set', 'fotolink/' + fl, { j: j.id, eqs }])
    ops.push(['set', 'jugadores/' + j.id, { ...j.ficha, eqs }], ['set', 'dnis/' + j.ficha.dni, { j: j.id }])
    eqs.forEach((e) =>
      ops.push([
        'set',
        `equipos/${e}/plantel/${j.id}`,
        { ...j.ficha, ...j.en[e], eqs, fl, mini: j.mini, les: j.les || [] },
      ]),
    )
  }

  const lista = (e, f, c) => {
    const l = {}
    for (const j of jug) {
      const x = j.en[e]
      if (x && x.alta <= f && (!x.baja || x.baja > f)) {
        const roto = (j.les || []).some((q) => q.desde <= f && (!q.hasta || q.hasta >= f))
        l[j.id] = r() < (c === 'g' ? j.q - 0.05 : roto ? 0 : j.q) ? 1 : 0
      }
    }
    return { e: 'ok', l, m: '', by: 'Entrenador', at: f }
  }
  const sesion = (e, f, { h, hf, hg, hgf }, t, tit, act, hacer) => {
    const d = { f, h, hf, hg, hgf, t, tit, act }
    for (const c of act) d[c] = hacer(c)
    ops.push(['set', `equipos/${e}/entrenamientos/${f}_${h.replace(':', '')}`, d])
  }
  for (const e of equipos)
    for (let f = ini; f < hoy; f = mas(f, 1))
      for (const h of e.hor) {
        if (h.d !== D(f).getDay()) continue
        const hace = dias(f, hoy)
        const act = (h.p ? 'p' : '') + (h.g ? 'g' : '')
        if (r() < 0.05) {
          const m = el(['Lluvia', 'Cancha ocupada', 'Corte de luz'])
          sesion(e.id, f, h, 'h', '', act, () => ({ e: 'sus', l: {}, m, by: 'Admin', at: f }))
        } else if (!(hace <= 3 && [id['0F'], id['1M'], id['3F']].includes(e.id)) && r() > 0.03)
          sesion(e.id, f, h, 'h', '', act, (c) => lista(e.id, f, c))
      }
  for (const [e, n, tit] of [
    ['0F', 12, 'Doble turno'],
    ['0M', 19, 'Jornada especial'],
    ['3F', 26, 'Entrenamiento extra'],
  ])
    sesion(id[e], mas(hoy, -n), { h: '10:00', hf: '11:30', hg: '09:00', hgf: '10:00' }, 'x', tit, 'pg', (c) =>
      lista(id[e], mas(hoy, -n), c),
    )

  contar('Creando los usuarios de ejemplo…')
  for (const [n, a, u, adm, eqs] of USUARIOS) {
    const mail = u + '@example.com'
    let uid
    try {
      uid = await M.crearCuentaSola(mail, clave)
    } catch (err) {
      if (err.code !== 'auth/email-already-in-use') throw err
      throw {
        mensaje: `El usuario ${mail} ya existe en esta base. Borralo desde Firebase (Authentication) y probá otra vez.`,
      }
    }
    ops.push(['set', 'usuarios/' + uid, { n, a, mail, adm, act: true, eqs: eqs.map((k) => id[k]), cambiar: false }])
  }
  contar(`Guardando ${ops.length} registros…`)
  await M.cargarOps(ops)
}
