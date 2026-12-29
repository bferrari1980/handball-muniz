// Estado de la app y operaciones sobre los datos.
//
// Base de datos:
//   config/instalacion                     existe desde que se creó el primer admin
//   usuarios/{uid}                         n, a, mail, adm, act, eqs[], cambiar
//   jugadores/{j}                          ficha única: dni, n, a, nac, mail, tel, tut, eqs[]
//   jugadores/{j}/lesiones/{l}             desde, hasta, obs, by, at (dato de salud: acceso restringido)
//   dnis/{dni}                             j (evita repetidos)
//   fotos/{j}                              foto aprobada, quien autorizó, by, el
//   fotolink/{clave}                       j, eqs (para validar en la página pública /foto)
//   config/fotos                           abierto (si se reciben fotos)
//   equipos/{e}                            cat, rama, arch, hor[{d,h,hf,hg,hgf,p,g,desde,hasta}]
//   equipos/{e}/plantel/{j}                copia de la ficha + num, pos, alta, baja, mini, les[], fl
//   equipos/{e}/fotos/{j}                  foto enviada, esperando aprobación
//   equipos/{e}/entrenamientos/{f_hhmm}    f, h, hf, hg, hgf, t, tit, act, p{e,l,m,by,at}, g{...}
//
// Los entrenamientos habituales NO se guardan de antemano: se calculan con equipos.hor.
// El documento aparece recién cuando se carga la lista o se suspende.
import * as db from './datos.js'
import { D, HOY, mas } from './util.js'
import { claveFoto } from './fotos.js'

export const S = {
  fase: 'cargando', // cargando | primera | fuera | sinperfil | revocado | cambiar | dentro
  yo: null,
  equipos: [],
  todos: [],
  cats: [],
  usuarios: [],
  jug: [],
  ses: [],
  fotos: [], // enviadas, sin aprobar
  fotosAbierto: false,
  desde: mas(HOY(), -31), // desde esta fecha las listas se actualizan solas; lo anterior se baja al pedirlo
  sinRespuesta: false, // hay internet pero la base no contesta: se ve lo último guardado
  pendientes: 0, // escrituras que todavía no llegaron al servidor
}

let avisar = () => {}
let cortes = [] // para dejar de escuchar
let firma = ''
let instalando = false
let plantel = {}
let docs = {}
let nuevas = {}
let faltan = new Set()
let alListo = []
let viejas = {} // por equipo: { desde, docs: Map }, listas anteriores a S.desde
let todo = false // si se bajan todos los equipos o solo los propios
let reloj = 0

export function iniciar(fn) {
  avisar = fn
  db.alCambiarSesion(async (u) => {
    cortar()
    S.yo = null
    if (!u) {
      try {
        S.fase = (await db.leer('config/instalacion')) ? 'fuera' : 'primera'
      } catch {
        S.fase = 'fuera'
      }
      return avisar()
    }
    cortes.push(vigilar('usuarios/' + u.uid))
    cortes.push(
      db.escucharDoc(
        'usuarios/' + u.uid,
        (d) => {
          if (!d) {
            if (instalando) return
            S.fase = 'sinperfil'
            return avisar()
          }
          S.yo = { ...d, eqs: d.eqs || [] }
          if (!d.act || d.cambiar) {
            S.fase = d.act ? 'cambiar' : 'revocado'
            return avisar()
          }
          escucharTodo()
        },
        () => {
          S.fase = 'sinperfil'
          avisar()
        },
      ),
    )
  })
}

// Si en 12 segundos la base no contestó (sin cupo o caída), la app lo dice en vez de mostrar datos viejos callada.
function vigilar(ruta) {
  let t = 0
  const poner = (v) => {
    if (S.sinRespuesta === v) return
    S.sinRespuesta = v
    avisar()
  }
  const corte = db.escucharConexion(ruta, (ok) => {
    clearTimeout(t)
    if (ok) poner(false)
    else t = setTimeout(() => poner(true), 12000)
  })
  return () => {
    clearTimeout(t)
    S.sinRespuesta = false
    corte()
  }
}

function cortar() {
  cortes.forEach((f) => f())
  cortes = []
  cortesEq.forEach((l) => l.forEach((f) => f()))
  cortesEq = new Map()
  viejas = {}
  todo = false
  firma = ''
  plantel = {}
  docs = {}
  nuevas = {}
  S.fotos = []
  S.equipos = S.todos = S.usuarios = S.jug = S.ses = []
}
let cortesEq = new Map() // equipo -> escuchas abiertas
const error = (e) => console.warn('Lectura rechazada:', e.code || e)

function escucharTodo() {
  const f = S.yo.adm + '|' + S.yo.eqs.join()
  if (firma === f) return avisar()
  const nuevo = !firma
  firma = f
  if (nuevo) {
    faltan = new Set(['equipos'])
    cortes.push(
      db.escuchar(
        'equipos',
        null,
        (l) => {
          S.todos = l.sort((a, b) => (a.cat + a.rama).localeCompare(b.cat + b.rama, 'es', { numeric: true }))
          S.equipos = S.todos.filter((e) => !e.arch)
          S.cats = [...new Set(S.equipos.map((e) => e.cat))]
          escucharEquipos()
          faltan.delete('equipos')
          pedir()
        },
        error,
      ),
    )
    cortes.push(
      db.escucharDoc(
        'config/fotos',
        (d) => {
          S.fotosAbierto = !!d?.abierto
          avisar()
        },
        error,
      ),
    )
  } else {
    escucharEquipos()
    pedir()
  }
  if (S.yo.adm && !S.usuarios.length)
    cortes.push(
      db.escuchar(
        'usuarios',
        null,
        (l) => {
          S.usuarios = l.sort((a, b) => (a.a + a.n).localeCompare(b.a + b.n))
          avisar()
        },
        error,
      ),
    )
}

const propios = () => S.equipos.filter((e) => S.yo.eqs.includes(e.id))
// Un admin que también entrena arranca solo con sus equipos: el resto se baja al pasar a modo admin.
export const visibles = () => (S.yo.adm && (todo || !propios().length) ? S.equipos : propios())
function escucharEquipos() {
  if (S.yo.adm && !propios().length) todo = true
  const ids = visibles().map((e) => e.id)
  for (const [e, l] of cortesEq)
    if (!ids.includes(e)) {
      l.forEach((f) => f())
      cortesEq.delete(e)
      faltan.delete('p' + e)
      faltan.delete('s' + e)
      delete viejas[e]
    }
  for (const e of ids) {
    if (cortesEq.has(e)) continue
    faltan.add('p' + e).add('s' + e)
    cortesEq.set(e, [
      db.escuchar(
        `equipos/${e}/plantel`,
        null,
        (l) => {
          plantel[e] = l
          faltan.delete('p' + e)
          pedir()
        },
        error,
      ),
      db.escuchar(
        `equipos/${e}/entrenamientos`,
        S.desde,
        (l) => {
          docs[e] = l
          faltan.delete('s' + e)
          pedir()
        },
        error,
      ),
      db.escuchar(
        `equipos/${e}/fotos`,
        null,
        (l) => {
          nuevas[e] = l
          pedir()
        },
        error,
      ),
    ])
  }
}
// Al abrir llegan muchas respuestas juntas: se arma una sola vez.
const pedir = () => {
  reloj ||= setTimeout(armar, 15)
}

// Baja los equipos que falten y espera a tenerlos. Para el modo admin.
export async function verTodo() {
  if (todo || !S.yo.adm) return
  todo = true
  escucharEquipos()
  if (!faltan.size) return
  await new Promise((r) => alListo.push(r))
}

// Desde qué fecha hay listas bajadas de un equipo.
export const desdeDe = (e) => viejas[e]?.desde || S.desde
const inicioDe = (e) => (e.hor || []).reduce((m, h) => (h.desde < m ? h.desde : m), HOY())
const elegidos = (ids) => visibles().filter((e) => !ids || ids.includes(e.id))
export const inicioTemporada = (ids) => elegidos(ids).map(inicioDe).sort()[0] || HOY()
// Equipos con listas sin bajar desde esa fecha. Sin fecha: desde el inicio de su temporada.
const cortos = (f, ids) => elegidos(ids).filter((e) => (f > inicioDe(e) ? f : inicioDe(e)) < desdeDe(e.id))
export const hayAntes = (ids, f = '') => cortos(f, ids).length > 0

// Baja listas más viejas cuando hacen falta: solo el tramo que falta y solo de esos equipos.
let cola = Promise.resolve()
export function ampliar(f, ids) {
  const paso = async () => {
    const l = await Promise.all(
      cortos(f, ids).map(async ({ id }) => [id, await db.tramo(`equipos/${id}/entrenamientos`, f, desdeDe(id))]),
    )
    if (!l.length || !S.yo) return
    for (const [e, nuevos] of l) {
      const v = (viejas[e] ||= { desde: f, docs: new Map() })
      v.desde = f
      nuevos.forEach((d) => v.docs.set(d.id, d))
    }
    armar()
  }
  const r = cola.then(paso)
  cola = r.catch(() => {})
  return r
}

const horas = (o) => ({ h: o.h, hf: o.hf || '', hg: o.hg || '', hgf: o.hgf || '' })
const vacia = () => ({ e: 'sin', l: {}, m: '' })
const idSes = (f, h) => f + '_' + h.replace(':', '')

function armar() {
  clearTimeout(reloj)
  reloj = 0
  if (faltan.size || !S.yo?.act || S.yo.cambiar) return
  const vis = visibles()
  // Jugadores: una sola persona aunque esté en varios equipos.
  const m = new Map()
  for (const e of vis)
    for (const p of plantel[e.id] || []) {
      if (!m.has(p.id))
        m.set(p.id, {
          id: p.id,
          dni: p.dni,
          n: p.n,
          a: p.a,
          nac: p.nac || '',
          mail: p.mail,
          tel: p.tel,
          tut: p.tut,
          mini: p.mini,
          les: p.les || [],
          fl: p.fl,
          todos: p.eqs,
          eqs: [],
        })
      m.get(p.id).eqs.push({ e: e.id, num: p.num, pos: p.pos, alta: p.alta, baja: p.baja })
    }
  S.jug = [...m.values()]
  const vistas = new Map()
  for (const e of vis) for (const f of nuevas[e.id] || []) vistas.set(f.id, f)
  S.fotos = [...vistas.values()].filter((f) => m.has(f.id))
  // Entrenamientos: los guardados más los habituales que todavía no tienen lista.
  S.ses = []
  for (const e of vis) {
    const hay = new Set()
    const ini = desdeDe(e.id)
    for (const d of [...(viejas[e.id]?.docs.values() || []), ...(docs[e.id] || [])]) {
      hay.add(d.id)
      S.ses.push({
        id: e.id + '|' + d.id,
        doc: d.id,
        e: e.id,
        f: d.f,
        ...horas(d),
        t: d.t,
        tit: d.tit || '',
        guardado: true,
        act: d.act,
        p: d.act.includes('p') ? { ...vacia(), ...d.p } : null,
        g: d.act.includes('g') ? { ...vacia(), ...d.g } : null,
      })
    }
    for (const h of e.hor || []) {
      let f = h.desde > ini ? h.desde : ini
      while (D(f).getDay() !== h.d) f = mas(f, 1)
      for (; f <= h.hasta; f = mas(f, 7)) {
        const id = idSes(f, h.h)
        if (hay.has(id)) {
          // Ya guardado (por ejemplo, suspendido) y todavía no pasó: vale el horario vigente.
          const s = f > HOY() && S.ses.find((x) => x.e === e.id && x.doc === id && x.t === 'h')
          if (s) Object.assign(s, horas(h))
          continue
        }
        hay.add(id)
        S.ses.push({
          id: e.id + '|' + id,
          doc: id,
          e: e.id,
          f,
          ...horas(h),
          t: 'h',
          tit: '',
          act: (h.p ? 'p' : '') + (h.g ? 'g' : ''),
          p: h.p ? vacia() : null,
          g: h.g ? vacia() : null,
        })
      }
    }
  }
  S.ses.sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h))
  S.fase = 'dentro'
  alListo.splice(0).forEach((f) => f())
  avisar()
}

// ---------- escrituras ----------
async function escribir(ops) {
  S.pendientes++
  try {
    for (let i = 0; i < ops.length; i += 400) await db.lote(ops.slice(i, i + 400))
  } finally {
    S.pendientes--
  }
}

export async function instalar({ n, a, mail, clave }) {
  instalando = true
  try {
    let uid
    try {
      uid = await db.crearYEntrar(mail, clave)
    } catch (e) {
      if (e.code !== 'auth/email-already-in-use') throw e
      uid = (await db.entrar(mail, clave)).user.uid
    }
    await db.lote([
      ['set', 'usuarios/' + uid, { n, a, mail, adm: true, act: true, eqs: [], cambiar: false }],
      ['set', 'config/instalacion', { por: uid, el: HOY() }],
    ])
  } finally {
    instalando = false
  }
}
export async function estrenarClave(clave) {
  await db.cambiarClave(clave)
  await db.lote([['campos', 'usuarios/' + S.yo.id, { cambiar: false }]])
}

// Las listas anteriores a S.desde no se escuchan: el cambio propio se refleja acá.
async function conVieja(e, id, f, d, escritura) {
  const m = f < S.desde && viejas[e]?.docs
  if (!m) return escritura()
  const antes = m.get(id)
  const poner = (x) => {
    if (x) m.set(id, x)
    else m.delete(id)
    armar()
  }
  poner(d && { ...antes, ...d, id })
  try {
    await escritura()
  } catch (x) {
    poner(antes)
    throw x
  }
}
export function guardarSesion(s, cambios) {
  const d = { f: s.f, ...horas(s), t: s.t, tit: s.tit, act: s.act, ...cambios }
  return conVieja(s.e, s.doc, s.f, d, () => escribir([['campos', `equipos/${s.e}/entrenamientos/${s.doc}`, d]]))
}
export function crearEspecial(e, { f, tit, act, ...hs }) {
  const id = idSes(f, hs.h)
  const d = { f, ...horas(hs), t: 'x', tit, act }
  return conVieja(e, id, f, d, () => escribir([['set', `equipos/${e}/entrenamientos/${id}`, d]]))
}
export const borrarSesion = (s) =>
  conVieja(s.e, s.doc, s.f, null, () => escribir([['borrar', `equipos/${s.e}/entrenamientos/${s.doc}`]]))

export async function buscarDni(dni) {
  const x = await db.leer('dnis/' + dni)
  return x && (await db.leer('jugadores/' + x.j))
}

// ficha: dni, n, a, nac, mail, tel, tut. enEquipo: num, pos, alta, baja.
export async function guardarJugador(id, e, ficha, enEquipo) {
  const ops = []
  const otro = await buscarDni(ficha.dni)
  if (!id && otro) {
    // Ya está en el club: se suma al equipo con la misma ficha.
    if (otro.eqs.includes(e)) throw { mensaje: `${otro.a}, ${otro.n} ya está en este equipo.` }
    const { id: j, eqs, ...datos } = otro
    const todos = [...eqs, e]
    ops.push(
      ['campos', 'jugadores/' + j, { eqs: todos }],
      ['set', `equipos/${e}/plantel/${j}`, { ...datos, ...enEquipo, eqs: todos }],
    )
    eqs.forEach((x) => ops.push(['campos', `equipos/${x}/plantel/${j}`, { eqs: todos }]))
    const fl = await claveFoto(datos.dni, datos.nac)
    if (fl) ops.push(['set', 'fotolink/' + fl, { j, eqs: todos }])
    await escribir(ops)
    // Recién ahora hay permiso para leer sus lesiones y su foto.
    const { lesiones, foto } = await detalle(j)
    await escribir([
      [
        'campos',
        `equipos/${e}/plantel/${j}`,
        { fl, les: lesiones.map(({ id, desde, hasta }) => ({ id, desde, hasta })), mini: foto?.mini || '' },
      ],
    ])
    return { sumado: otro }
  }
  if (id && otro && otro.id !== id) throw { mensaje: `Ese DNI ya es de ${otro.a}, ${otro.n}.` }
  const fl = await claveFoto(ficha.dni, ficha.nac)
  if (!id) {
    const j = db.nuevoId()
    if (fl) ops.push(['set', 'fotolink/' + fl, { j, eqs: [e] }])
    ops.push(
      ['set', 'jugadores/' + j, { ...ficha, eqs: [e] }],
      ['set', 'dnis/' + ficha.dni, { j }],
      ['set', `equipos/${e}/plantel/${j}`, { ...ficha, ...enEquipo, eqs: [e], fl }],
    )
  } else {
    const viejo = S.jug.find((x) => x.id === id)
    ops.push(['campos', 'jugadores/' + id, ficha])
    if (viejo.dni !== ficha.dni) ops.push(['borrar', 'dnis/' + viejo.dni], ['set', 'dnis/' + ficha.dni, { j: id }])
    if (viejo.fl && viejo.fl !== fl) ops.push(['borrar', 'fotolink/' + viejo.fl])
    if (fl) ops.push(['set', 'fotolink/' + fl, { j: id, eqs: viejo.todos }])
    viejo.todos.forEach((x) =>
      ops.push(['campos', `equipos/${x}/plantel/${id}`, { ...ficha, fl, ...(x === e ? enEquipo : {}) }]),
    )
  }
  await escribir(ops)
  return {}
}
export const fecharBaja = (id, e, baja) => escribir([['campos', `equipos/${e}/plantel/${id}`, { baja }]])

// ---------- ficha: foto y lesiones ----------
export async function detalle(j) {
  const [foto, lesiones] = await Promise.all([db.leer('fotos/' + j), db.listar(`jugadores/${j}/lesiones`)])
  return { foto, lesiones: lesiones.sort((a, b) => b.desde.localeCompare(a.desde)) }
}
const enTodos = (j, datos) => j.todos.map((e) => ['campos', `equipos/${e}/plantel/${j.id}`, datos])

// Las fechas van también en el plantel, para ajustar las listas. El detalle, solo en la ficha.
export function guardarLesion(j, id, { desde, hasta, obs, by }) {
  const l = id || db.nuevoId()
  const les = [...j.les.filter((x) => x.id !== l), { id: l, desde, hasta }]
  return escribir([
    ['set', `jugadores/${j.id}/lesiones/${l}`, { desde, hasta, obs, by, at: HOY() }],
    ...enTodos(j, { les }),
  ])
}
export const borrarLesion = (j, id) =>
  escribir([['borrar', `jugadores/${j.id}/lesiones/${id}`], ...enTodos(j, { les: j.les.filter((x) => x.id !== id) })])

export const ponerFoto = (j, { foto, mini, quien }, by) =>
  escribir([['set', 'fotos/' + j.id, { foto, mini, quien, by, el: HOY() }], ...enTodos(j, { mini }), ...descartes(j)])
const descartes = (j) =>
  S.fotos.some((f) => f.id === j.id) ? j.todos.map((e) => ['borrar', `equipos/${e}/fotos/${j.id}`]) : []
export const rechazarFoto = (j) => escribir(descartes(j))
export const quitarFoto = (j) => escribir([['borrar', 'fotos/' + j.id], ...enTodos(j, { mini: '' })])
export const abrirFotos = (abierto) => escribir([['set', 'config/fotos', { abierto }]])

// Crea los accesos que falten para que todos puedan validar sus datos en /foto.
export async function prepararLinks() {
  const ops = []
  for (const j of S.jug) {
    const fl = await claveFoto(j.dni, j.nac)
    if ((j.fl || '') === fl) continue
    if (j.fl) ops.push(['borrar', 'fotolink/' + j.fl])
    if (fl) ops.push(['set', 'fotolink/' + fl, { j: j.id, eqs: j.todos }])
    ops.push(...enTodos(j, { fl }))
  }
  // De a pocos: los permisos de cada escritura tienen un tope de consultas por lote.
  for (let i = 0; i < ops.length; i += 12) await escribir(ops.slice(i, i + 12))
}

export const crearEquipo = (cat, rama) =>
  escribir([['set', 'equipos/' + db.nuevoId(), { cat, rama, arch: false, hor: [] }]])
export const editarEquipo = (id, datos) => escribir([['campos', 'equipos/' + id, datos]])

// Cambia los días habituales desde una fecha, sin tocar lo anterior.
export function guardarHorarios(e, nuevos, desde, hasta) {
  const igual = (a, b) =>
    a.d === b.d &&
    ['h', 'hf', 'hg', 'hgf'].every((k) => (a[k] || '') === (b[k] || '')) &&
    !!a.p === !!b.p &&
    !!a.g === !!b.g
  const viejos = (S.equipos.find((x) => x.id === e).hor || []).filter((h) => h.desde < desde)
  const cerrados = viejos.map((h) => ({ ...h, hasta: h.hasta < desde ? h.hasta : mas(desde, -1) }))
  const seguidos = []
  const lista = nuevos.map((n) => {
    // Si el día sigue igual, se estira el mismo período en vez de partirlo.
    const i = viejos.findIndex((v, k) => igual(v, n) && v.hasta >= mas(desde, -1) && !seguidos.includes(k))
    if (i >= 0) seguidos.push(i)
    return { ...n, desde: i >= 0 ? viejos[i].desde : desde, hasta }
  })
  return escribir([
    ['campos', 'equipos/' + e, { hor: [...cerrados.filter((_, i) => !seguidos.includes(i)), ...lista] }],
  ])
}

export const asignar = (e, uids) =>
  escribir(
    S.usuarios
      .filter((u) => u.eqs.includes(e) !== uids.includes(u.id))
      .map((u) => [
        'campos',
        'usuarios/' + u.id,
        { eqs: uids.includes(u.id) ? [...u.eqs, e] : u.eqs.filter((x) => x !== e) },
      ]),
  )
export async function crearUsuario({ clave, ...d }) {
  const uid = await db.crearCuenta(d.mail, clave)
  await escribir([['set', 'usuarios/' + uid, { ...d, act: true, cambiar: true }]])
  return uid
}
export const editarUsuario = (id, datos) => escribir([['campos', 'usuarios/' + id, datos]])
export const cargarOps = escribir
export const { entrar, salir, olvide, nuevoId, crearCuenta: crearCuentaSola } = db
