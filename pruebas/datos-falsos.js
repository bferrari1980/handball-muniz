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
const persistir = () => sessionStorage.setItem(K, JSON.stringify({ docs: [...docs], cuentas: [...cuentas], ses, n }))
const emitir = () => {
  persistir()
  ;[...escuchas].forEach((f) => f())
}
const pronto = (f) => setTimeout(f, 0)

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
export const leer = async (r) => (docs.has(r) ? { ...clon(docs.get(r)), id: r.split('/').pop() } : null)
const poner = (dar) => {
  let antes
  const f = () => {
    const [k, fn] = dar()
    if (k !== antes) {
      antes = k
      pronto(fn)
    }
  }
  escuchas.push(f)
  f()
  return () => (escuchas = escuchas.filter((x) => x !== f))
}
export const listar = async (r) =>
  [...docs]
    .filter(([k]) => k.startsWith(r + '/') && !k.slice(r.length + 1).includes('/'))
    .map(([k, d]) => ({ ...clon(d), id: k.split('/').pop() }))
export const escucharDoc = (r, fn) =>
  poner(() => {
    const d = docs.get(r)
    return [JSON.stringify(d) || 'null', () => fn(d ? { ...clon(d), id: r.split('/').pop() } : null)]
  })
export const escuchar = (r, desde, fn) =>
  poner(() => {
    const l = [...docs]
      .filter(([k, d]) => k.startsWith(r + '/') && !k.slice(r.length + 1).includes('/') && (!desde || d.f >= desde))
      .map(([k, d]) => ({ ...clon(d), id: k.split('/').pop() }))
    return [JSON.stringify(l), () => fn(l)]
  })
export const lote = async (ops) => {
  for (const [op, r, d] of ops) {
    if (op === 'set') docs.set(r, clon(d))
    if (op === 'campos') docs.set(r, { ...docs.get(r), ...clon(d) })
    if (op === 'borrar') docs.delete(r)
  }
  emitir()
}
export const nuevoId = () => 'x' + ++n
window.__db = () => docs
