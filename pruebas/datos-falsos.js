// Reemplaza a src/datos.js en "npm run falso": base en memoria, sin Firebase ni permisos.
let docs = new Map()
let cuentas = new Map()
let ses = null
let escuchas = []
let enSesion = () => {}
let n = 0
const clon = (x) => structuredClone(x)
const falla = (code) => Object.assign(new Error(code), { code })
const K = 'falso'
try {
  const g = JSON.parse(sessionStorage.getItem(K))
  if (g) {
    docs = new Map(g.docs)
    cuentas = new Map(g.cuentas)
    ses = g.ses
    n = g.n
  }
} catch {}
// Carga grande para medir: la prueba deja los datos en window.__semilla antes de abrir la app.
if (window.__semilla) {
  docs = new Map(Object.entries(window.__semilla.docs))
  cuentas = new Map(Object.entries(window.__semilla.cuentas))
}
const persistir = () =>
  window.__semilla || sessionStorage.setItem(K, JSON.stringify({ docs: [...docs], cuentas: [...cuentas], ses, n }))
const emitir = () => {
  persistir()
  ;[...escuchas].forEach((f) => f())
}
const pronto = (f) => setTimeout(f, 0)

// Cuenta como cobra Firestore: un documento, una lectura; una consulta sin resultados, una.
// Las escuchas cobran todo al empezar y después solo lo que cambia. Aparte, las reglas leen el usuario.
const cobro = (window.__cobro = { lecturas: 0, reglas: 0, consultas: 0, escrituras: 0, escuchas: 0, det: {} })
const cobrar = (r, n) => {
  cobro.lecturas += n
  const k = r.replace(/^(equipos|jugadores)\/[^/]+(?=\/)/, '$1/*').replace(/^(\w+)\/[^*/]+$/, '$1/x')
  cobro.det[k] = (cobro.det[k] || 0) + n
}
const cobrarConsulta = (r, n) => {
  cobrar(r, Math.max(1, n))
  cobro.consultas++
  cobro.reglas++
  return null
}

export const alCambiarSesion = (fn) => {
  enSesion = fn
  pronto(() => fn(ses))
}
export const entrar = async (mail, clave) => {
  const c = cuentas.get(mail)
  if (!c || c.clave !== clave) throw falla('auth/invalid-credential')
  ses = { uid: c.uid, mail }
  persistir()
  enSesion(ses)
  return { user: { uid: c.uid } }
}
export const olvide = async () => {}
export const cambiarClave = async (clave) => {
  cuentas.get(ses.mail).clave = clave
}
export const crearCuenta = async (mail, clave) => {
  if (cuentas.has(mail)) throw falla('auth/email-already-in-use')
  const uid = 'u' + ++n
  cuentas.set(mail, { uid, clave })
  persistir()
  return uid
}
export const crearYEntrar = async (mail, clave) => {
  const uid = await crearCuenta(mail, clave)
  await entrar(mail, clave)
  return uid
}
export const salir = async () => {
  ses = null
  persistir()
  location.reload()
}
export const leer = async (r) =>
  cobrarConsulta(r, 1) || (docs.has(r) ? { ...clon(docs.get(r)), id: r.split('/').pop() } : null)
const vistas = new Set()
const poner = (r, dar, clave = r) => {
  let antes = null
  const f = () => {
    const [l, fn] = dar()
    const ahora = new Map(l.map((d) => [d.id, JSON.stringify(d)]))
    const nuevos = [...ahora].filter(([k, d]) => antes?.get(k) !== d).length
    if (antes && !nuevos && antes.size === ahora.size) return
    if (!antes) {
      // La misma consulta reabierta antes de 30 minutos solo cobra lo que cambió.
      cobrarConsulta(r, vistas.has(clave) ? 0 : l.length)
      vistas.add(clave)
      cobro.escuchas++
    } else if (nuevos) {
      cobrar(r, nuevos)
      cobro.reglas++
    }
    antes = ahora
    pronto(fn)
  }
  escuchas.push(f)
  f()
  return () => {
    cobro.escuchas--
    escuchas = escuchas.filter((x) => x !== f)
  }
}
const de = (r, desde, hasta) =>
  [...docs]
    .filter(
      ([k, d]) =>
        k.startsWith(r + '/') &&
        !k.slice(r.length + 1).includes('/') &&
        (!desde || d.f >= desde) &&
        (!hasta || d.f < hasta),
    )
    .map(([k, d]) => ({ ...clon(d), id: k.split('/').pop() }))
export const tramo = async (r, desde, hasta) => {
  if (window.__sinRed) throw falla('unavailable')
  return listar(r, desde, hasta)
}
export const escucharConexion = (r, fn) => {
  pronto(() => fn(!window.__caida))
  return () => {}
}
export const listar = async (r, desde, hasta) => {
  const l = de(r, desde, hasta)
  cobrarConsulta(r, l.length)
  return l
}
export const escucharDoc = (r, fn) =>
  poner(r, () => {
    const d = docs.get(r)
    const x = d ? { ...clon(d), id: r.split('/').pop() } : null
    return [x ? [x] : [], () => fn(x)]
  })
export const escuchar = (r, desde, fn) =>
  poner(
    r,
    () => {
      const l = de(r, desde)
      return [l, () => fn(l)]
    },
    r + desde,
  )
export const lote = async (ops) => {
  cobro.escrituras += ops.length
  for (const [op, r, d] of ops) {
    if (op === 'set') docs.set(r, clon(d))
    if (op === 'campos') docs.set(r, { ...docs.get(r), ...clon(d) })
    if (op === 'borrar') docs.delete(r)
  }
  emitir()
}
export const nuevoId = () => 'x' + ++n
window.__db = () => docs
