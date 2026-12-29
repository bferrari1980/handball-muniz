// Pantallas de la app. Los datos y permisos están en modelo.js y firestore.rules.
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow/700.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import './estilos.css'
import ESC from './escudo.png?inline'
import { PRUEBA } from './config.js'
import * as M from './modelo.js'
import * as L from './laminas.js'
import { esFoto, esPaginaFoto, paginaFoto, recortador } from './fotos.js'
import {
  $,
  $$,
  esc,
  p2,
  iso,
  D,
  mas,
  dias,
  HOY,
  DIA,
  DC,
  MES,
  cap,
  fC,
  fL,
  anios,
  edad,
  leerFecha,
  hora,
  horario,
  rango,
  ponerBarras,
  fD,
  pct,
  pt,
  norm,
  PLAZO,
  ACT,
  RAMA,
  PUESTOS,
} from './util.js'

const S = M.S
const TILDE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
const enEq = (j, e) => j.eqs.find((x) => x.e == e)
function plantel(e, f) {
  return S.jug
    .filter((j) => {
      const x = enEq(j, e)
      return x && x.alta <= f && (!x.baja || x.baja > f)
    })
    .sort((a, b) => (a.a + a.n).localeCompare(b.a + b.n))
}

// Lesión vigente en una fecha. En esos días no cuentan las faltas; si vino, el presente sí.
const lesion = (j, f) => j.les.find((l) => l.desde <= f && (!l.hasta || l.hasta >= f))
const exento = (j, f, v) => !v && !!lesion(j, f)
const iniciales = (j) => (j.n[0] || '') + (j.a[0] || '')
const FOTO = (j, cls = '', num = '') =>
  `<span class="foto ${cls}">${esFoto(j.mini) ? `<img src="${j.mini}" alt="">` : `<span aria-hidden="true">${esc(iniciales(j))}</span>`}${num ? `<b>${esc(num)}</b>` : ''}</span>`

/* ---------- estado de pantalla ---------- */
const U = {
  u: null,
  rol: 'ent',
  eq: null,
  tab: 'lista',
  sid: null,
  mes: HOY().slice(0, 7),
  dr: null,
  q: '',
  ord: ['pp', 1],
  fj: '',
  fil: null,
  sem: '',
  ua: 'p',
  cats: null,
  atrasada: false,
}
const filtro0 = () => ({ e: U.rol == 'adm' ? '' : U.eq, r: '', q: '', d: mas(HOY(), -30), h: HOY(), a: 'pg', s: 'act' })
const eq = (id) => S.todos.find((e) => e.id == id),
  nE = (id) => {
    const e = eq(id)
    return e ? e.cat + ' · ' + RAMA[e.rama] : '–'
  }
const nJ = (j) => j.a + ', ' + j.n,
  nU = (u) => u.n + ' ' + u.a
const misEq = () => (U.rol == 'adm' ? S.equipos : S.equipos.filter((e) => U.u.eqs.includes(e.id)))
const sesEq = (e) => S.ses.filter((s) => s.e == e)
const acts = (s) => ['p', 'g'].filter((c) => s[c])
const enPlazo = (f) => U.rol == 'adm' || dias(f, HOY()) <= PLAZO
const pend = (e) => sesEq(e).filter((s) => s.f <= HOY() && acts(s).some((c) => s[c].e == 'sin'))
const estado = (s) => {
  const a = acts(s)
  return a.every((c) => s[c].e == 'sus')
    ? 'sus'
    : a.some((c) => s[c].e == 'sin')
      ? s.f <= HOY()
        ? 'pen'
        : 'fut'
      : 'ok'
}
const habituales = (e) =>
  (eq(e)?.hor || [])
    .filter((h) => h.hasta >= HOY())
    .sort((a, b) => ((a.d + 6) % 7) - ((b.d + 6) % 7) || a.desde.localeCompare(b.desde))
let tT
const toast = (m) => {
  const t = $('#toast')
  t.textContent = m
  try {
    t.hidePopover()
    t.showPopover()
  } catch {}
  clearTimeout(tT)
  tT = setTimeout(() => {
    t.textContent = ''
    try {
      t.hidePopover()
    } catch {}
  }, 4600)
}

const ERRORES = {
  'permission-denied': 'No tenés permiso para ese cambio, o ya pasó el plazo de 15 días.',
  'auth/invalid-credential': 'El mail o la contraseña no coinciden.',
  'auth/wrong-password': 'El mail o la contraseña no coinciden.',
  'auth/user-not-found': 'El mail o la contraseña no coinciden.',
  'auth/invalid-email': 'Revisá el mail: no parece válido.',
  'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos y probá de nuevo.',
  'auth/network-request-failed': 'No hay conexión. Revisá internet y probá de nuevo.',
  unavailable: 'Para esto hace falta conexión a internet.',
  'auth/email-already-in-use': 'Ese mail ya tiene una cuenta.',
  'auth/weak-password': 'La contraseña es muy corta: usá al menos 8 caracteres.',
  'auth/requires-recent-login': 'Por seguridad, salí y volvé a entrar antes de cambiar la contraseña.',
  'resource-exhausted': 'Se alcanzó el límite gratuito de hoy. Probá mañana.',
}
const queja = (e) => {
  if (!e.mensaje) console.warn(e)
  return e.mensaje || ERRORES[e.code] || 'Algo falló y no se guardó. Probá de nuevo.'
}
// Guarda y avisa. Sin señal, el cambio queda en el teléfono y sale solo cuando vuelve.
function guardarYAvisar(promesa, ok) {
  let listo = false
  const t = setTimeout(() => {
    if (!listo)
      toast(navigator.onLine ? 'Guardando…' : 'Sin señal: quedó en este dispositivo y se guarda cuando vuelva.')
  }, 2500)
  return promesa.then(
    () => {
      listo = true
      clearTimeout(t)
      if (ok) toast(ok)
      return true
    },
    (e) => {
      listo = true
      clearTimeout(t)
      toast(queja(e))
      return false
    },
  )
}

/* ---------- diálogos ---------- */
const dlg = $('#dlg')
function abrir(html, ancho, cls) {
  dlg.className = (ancho ? 'ancho ' : '') + (cls || clase())
  dlg.innerHTML = html
  if (!dlg.open) dlg.showModal()
  dlg.scrollTop = 0
}
const cerrar = () => dlg.open && dlg.close()
let resolver = null
dlg.addEventListener('close', () => {
  if (U.atrasada) {
    U.atrasada = false
    repintar()
  }
  if (resolver) {
    const r = resolver
    resolver = null
    r(null)
  }
  // El minuto para avisar empieza al terminar de elegir el equipo.
  if (U.ingreso) U.ingreso = Date.now()
  avisarFotos()
})
const preguntar = (t, m, ops) =>
  new Promise((r) => {
    abrir(
      `<div class="c"><h2>${esc(t)}</h2><p>${esc(m)}</p><div class="row">${ops.map(([v, x, c]) => `<button class="${c || ''}" data-r="${v}">${esc(x)}</button>`).join('')}</div></div>`,
    )
    resolver = r
  })
const sucio = () => U.dr && (U.dr.p.t || U.dr.g.t)
async function puedeSalir() {
  if (!sucio()) return true
  const s = S.ses.find((x) => x.id == U.dr.id)
  if (!s) {
    U.dr = null
    return true
  }
  const r = await preguntar('Hay cambios sin guardar', `Lista de ${nE(s.e)}, ${fD(s.f).toLowerCase()}.`, [
    ['g', 'Guardar y seguir', 'pri'],
    ['d', 'Descartar'],
    ['n', 'Quedarme acá'],
  ])
  if (r == 'g') return guardarLista()
  if (r == 'd') {
    U.dr = null
    return true
  }
  return false
}

/* ---------- marco ---------- */
const clase = () => (!U.u ? 'login0' : U.rol == 'adm' ? 'admin' : eq(U.eq)?.rama || 'admin')
const ESCUDO = `<img class="esc" src="${ESC}" alt="Escudo de Handball Muñiz">`
const CANCHA =
  '<svg class="c" viewBox="0 0 420 200" preserveAspectRatio="xMaxYMid slice" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M420 -45h-20a118 118 0 0 0-118 118v54a118 118 0 0 0 118 118h20" fill="currentColor" fill-opacity=".22"/><path d="M420 -105h-20a178 178 0 0 0-178 178v54a178 178 0 0 0 178 178h20" stroke-dasharray="16 12"/><path d="M330 92v16M404 70v60"/></svg>'
// Etiqueta de color de cada actividad, igual en toda la app.
const FICHA = (c, sus) => `<i class="ch ${c}${sus ? ' x' : ''}">${ACT[c][0]}<span>${ACT[c].slice(1)}</span></i>`
const TABS = {
  ent: [
    ['lista', 'Lista'],
    ['cal', 'Calendario'],
    ['jug', 'Jugadores'],
    ['tab', 'Tablero'],
  ],
  adm: [
    ['tab', 'Tablero'],
    ['lista', 'Listas'],
    ['cal', 'Calendario'],
    ['jug', 'Jugadores'],
    ['uso', 'Cancha'],
    ['eqs', 'Equipos'],
    ['usu', 'Usuarios'],
  ],
}
function pintar() {
  const a = $('#app')
  a.className = clase()
  avisoArriba()
  if (S.fase != 'dentro' || !U.u) {
    a.className = 'login0'
    a.innerHTML = puerta()
    return
  }
  const adm = U.rol == 'adm',
    deEq = !adm || ['lista', 'cal'].includes(U.tab),
    doble = U.u.adm && S.equipos.some((e) => U.u.eqs.includes(e.id))
  const nom = !deEq
    ? 'Todo el club'
    : misEq().length > 1
      ? `<button class="eqb" data-a="elegir" title="Cambiar equipo">${esc(nE(U.eq))}<i aria-hidden="true">▾</i><span class="vh">Cambiar equipo</span></button>`
      : esc(nE(U.eq))
  a.innerHTML = `<header class="barra">${CANCHA}<div class="wrap"><div class="equipo"><div class="marca">${ESCUDO}<div><p>${esc(nU(U.u))} · ${adm ? 'Admin' : 'Entrenador'}</p><h1>${nom}</h1></div></div>
  ${doble ? `<div class="seg" role="group" aria-label="Cambiar de modo"><button data-a="rol" data-v="ent" aria-pressed="${!adm}">Entrenador</button><button data-a="rol" data-v="adm" aria-pressed="${adm}">Admin</button></div>` : ''}
  <button data-a="salir">Salir</button></div></div></header>
  <nav aria-label="Secciones"><div class="wrap">${TABS[U.rol].map(([k, t]) => `<button data-a="tab" data-v="${k}" ${U.tab == k ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</div></nav>
  <main class="wrap" id="main"></main>`
  const nv = $('nav .wrap'),
    on = $('[aria-current]', nv)
  if (on) nv.scrollLeft = on.offsetLeft - (nv.clientWidth - on.offsetWidth) / 2
  cuerpo()
}
function cuerpo() {
  const m = $('#main')
  if (!m) return
  if (!misEq().length && !['eqs', 'usu'].includes(U.tab)) {
    m.innerHTML = vacio()
    return
  }
  m.innerHTML = { lista: vLista, cal: vCal, jug: vJug, tab: vTab, eqs: vEqs, usu: vUsu, uso: vUso }[U.tab]()
  if (U.tab == 'tab') dibujar()
  if (U.tab == 'jug') listaJug()
}

function avisoArriba() {
  const a = $('#aviso'),
    off = !navigator.onLine,
    t = off
      ? 'Sin conexión. Podés seguir tomando lista: se guarda cuando vuelva la señal.'
      : S.sinRespuesta
        ? 'La base no responde. Ves lo último guardado en este dispositivo. Probá de nuevo en un rato.'
        : PRUEBA
          ? 'Base de prueba. No cargues datos reales.'
          : ''
  a.hidden = !t
  a.innerHTML = t ? `<div class="wrap"><span>${t}</span></div>` : ''
}
addEventListener('online', avisoArriba)
addEventListener('offline', avisoArriba)
const CLAVE = (id, t, nueva) =>
  `<label>${t}<input id="${id}" type="password" required ${nueva ? 'minlength="8" autocomplete="new-password"' : 'autocomplete="current-password"'}></label>`
const cabecera = () =>
  `<header>${CANCHA}<div class="wrap" style="padding-block:34px 38px"><div class="marca" style="gap:20px">${ESCUDO}<div><h1>Handball Muñiz</h1><p style="margin-top:6px">Asistencia a entrenamientos de pelota y gimnasio</p></div></div></div></header>`
function puerta() {
  const caja = {
    cargando: '<p class="mut">Cargando…</p>',
    fuera: `<form data-f="entrar" class="puerta"><h2>Entrar</h2><label>Mail<input id="l-m" type="email" required autocomplete="username"></label>${CLAVE('l-c', 'Contraseña')}<p class="dan" id="err" role="alert"></p><button class="pri">Entrar</button><button type="button" class="lnk" data-a="olvide">Olvidé mi contraseña</button><p class="mut">Las cuentas las crea un admin del club.</p></form>`,
    primera: `<form data-f="instalar" class="puerta"><h2>Crear el primer admin</h2><p class="mut">Esta pantalla aparece una sola vez. Esa persona va a tener control total y va a poder crear a los demás usuarios.</p><div class="g2"><label>Nombre<input id="l-n" required maxlength="40"></label><label>Apellido<input id="l-a" required maxlength="40"></label></div><label>Mail<input id="l-m" type="email" required autocomplete="username"></label>${CLAVE('l-c', 'Contraseña (mínimo 8 caracteres)', 1)}${CLAVE('l-r', 'Repetir contraseña', 1)}<p class="dan" id="err" role="alert"></p><button class="pri">Crear y entrar</button></form>`,
    cambiar: `<form data-f="estrenar" class="puerta"><h2>Elegí tu contraseña</h2><p class="mut">Hola${S.yo ? ' ' + esc(S.yo.n) : ''}. Entraste con una contraseña provisoria: cambiala por una que solo sepas vos.</p>${CLAVE('l-c', 'Contraseña nueva (mínimo 8 caracteres)', 1)}${CLAVE('l-r', 'Repetir contraseña', 1)}<p class="dan" id="err" role="alert"></p><button class="pri">Guardar y entrar</button><button type="button" class="lnk" data-a="salir">Salir</button></form>`,
    revocado:
      '<div class="puerta"><h2>Acceso revocado</h2><p>Tu usuario ya no tiene acceso. Si es un error, hablá con un admin del club.</p><button data-a="salir">Salir</button></div>',
    sinperfil:
      '<div class="puerta"><h2>Cuenta sin permisos</h2><p>Esta cuenta no está dada de alta en la app. Pedile a un admin del club que te cree el usuario.</p><button data-a="salir">Salir</button></div>',
    dentro: '<p class="mut">Cargando…</p>',
  }[S.fase]
  return `${cabecera()}<main class="wrap">${caja}</main>`
}
const vacio = () =>
  U.rol == 'adm'
    ? `<div class="st"><h2>Primeros pasos</h2><ol><li>Creá los equipos en <b>Equipos</b>.</li><li>Creá a los entrenadores en <b>Usuarios</b> y asignales sus equipos.</li><li>Cargá los días habituales de cada equipo en <b>Calendario</b>.</li><li>Cada entrenador carga sus jugadores.</li></ol><div class="row"><button class="pri" data-a="tab" data-v="eqs">Ir a Equipos</button>${PRUEBA ? '<button data-a="ejemplo">Cargar datos de ejemplo</button>' : ''}</div></div>`
    : '<div class="nota">Todavía no tenés equipos asignados. Pedile a un admin que te asigne los tuyos.</div>'
/* ---------- lista ---------- */
function sesActual() {
  const l = sesEq(U.eq)
  let s = l.find((x) => x.id == U.sid)
  if (!s && l.length) {
    s = l.find((x) => x.f == HOY()) || l.filter((x) => x.f < HOY()).pop() || l[0]
    U.sid = s?.id
  }
  return s
}
// Lo tildado sin guardar. Lo que no se tocó se actualiza si lo carga otra persona.
function borrador(s) {
  if (U.dr?.id != s.id) U.dr = { id: s.id, p: { t: 0, l: {} }, g: { t: 0, l: {} } }
  for (const c of 'pg') if (!U.dr[c].t) U.dr[c].l = { ...s[c]?.l }
  return U.dr
}
const deLista = (s) => {
  const ids = new Set(plantel(s.e, s.f).map((j) => j.id))
  for (const c of acts(s)) Object.keys(s[c].l).forEach((i) => ids.add(i))
  return S.jug.filter((j) => ids.has(j.id)).sort((a, b) => nJ(a).localeCompare(nJ(b)))
}
const vence = (f) => {
  const q = PLAZO - dias(f, HOY())
  return q < 0 ? 'fuera de plazo' : q == 0 ? 'vence hoy' : q == 1 ? 'vence mañana' : 'vence en ' + q + ' días'
}
const pendientes = () => pend(U.eq).filter((x) => enPlazo(x.f) && x.id != sesActual()?.id)
// "Todos" de una columna: los lesionados no cuentan, se tildan a mano si vinieron.
const cuantos = (s, c, js) => {
  const l = js.filter((j) => !lesion(j, s.f))
  const n = l.filter((j) => U.dr[c].l[j.id]).length
  return !n ? 'false' : n == l.length ? 'true' : 'mixed'
}
function vLista() {
  const s = sesActual()
  if (!s)
    return `<div class="nota">Este equipo todavía no tiene entrenamientos. ${U.rol == 'adm' ? 'Cargá los días habituales desde Calendario.' : 'El admin carga los días habituales. También podés agregar una fecha especial desde Calendario.'}</div>`
  const l = sesEq(U.eq),
    i = l.indexOf(s),
    d = borrador(s),
    js = deLista(s),
    fut = s.f > HOY(),
    ed = enPlazo(s.f),
    A = acts(s),
    viva = A.filter((c) => s[c].e != 'sus'),
    dis = !ed || fut || !viva.length
  const pv = pendientes()
  return `<div class="lp"><div class="lado st">${pv.length ? `<button class="pv" data-a="pendientes"><span><b>${pv.length == 1 ? '1 lista pendiente' : pv.length + ' pendientes'}</b> · ${pv.length == 1 ? '' : 'la primera '}${vence(pv[0].f)}</span><span aria-hidden="true">›</span></button>` : ''}
  <div class="fecha"><button data-a="mover" data-v="-1" aria-label="Entrenamiento anterior" ${i || M.hayAntes([U.eq]) ? '' : 'disabled'}>◀</button><div><h2>${fD(s.f)}</h2><p>${horario(s)}${s.f == HOY() ? ' <span class="tag">Hoy</span>' : ''}${s.t == 'x' ? ` <span class="tag">Especial: ${esc(s.tit)}</span>` : ''}</p></div><button data-a="mover" data-v="1" aria-label="Entrenamiento siguiente" ${i < l.length - 1 ? '' : 'disabled'}>▶</button></div>
  ${!ed ? `<div class="nota">Pasaron más de ${PLAZO} días. Podés ver la lista, pero los cambios los hace un admin.</div>` : fut ? '<div class="nota">Este entrenamiento todavía no pasó. Ya lo podés suspender si no se va a hacer.</div>' : ''}
  ${A.filter((c) => s[c].e == 'sus')
    .map(
      (c) =>
        `<div class="nota row"><span><b>${ACT[c]} suspendido.</b> ${s[c].m ? 'Motivo: ' + esc(s[c].m) + '. ' : ''}No cuenta para el porcentaje.</span>${ed ? `<button data-a="reactivar" data-v="${c}">Reactivar</button>` : ''}</div>`,
    )
    .join('')}
  </div>
  <div><div class="lista"><div class="jug h"><span>${js.length ? js.length + (js.length == 1 ? ' jugador' : ' jugadores') : 'Todavía no hay jugadores'}${ed && viva.length ? '<button class="lnk" data-a="suspender">Suspender</button>' : ''}</span>${['p', 'g'].map((c) => (s[c] ? `<span>${ACT[c]}</span>` : '<span></span>')).join('')}</div>${
    dis || !js.length
      ? ''
      : `<div class="jug t"><b>Todos</b>${['p', 'g'].map((c) => (viva.includes(c) ? `<button class="tk ${c}" data-a="todos" data-v="${c}" aria-pressed="${cuantos(s, c, js)}" aria-label="Todos a ${ACT[c].toLowerCase()}"><i>${TILDE}</i></button>` : '<span></span>')).join('')}</div>`
  }${js
    .map((j) => {
      const le = lesion(j, s.f)
      return `<div class="jug"><button class="quien2" data-a="ficha" data-v="${j.id}" aria-label="Ficha de ${esc(nJ(j))}">${FOTO(j)}<span>${esc(nJ(j))}${le ? '<small><em class="les">Lesión</em></small>' : ''}</span></button>${['p', 'g'].map((c) => (!s[c] ? '<span></span>' : le && c == 'p' && !d.p.l[j.id] ? '<span class="mut nop" title="Lesionado: no cuenta como falta">–</span>' : s[c].e == 'sus' ? '<span class="mut" style="text-align:center">Susp.</span>' : `<button class="tk ${c}" data-a="tk" data-c="${c}" data-j="${j.id}" aria-pressed="${!!d[c].l[j.id]}" aria-label="${ACT[c]}: ${esc(nJ(j))}" ${dis ? 'disabled' : ''}><i>${TILDE}</i></button>`)).join('')}</div>`
    })
    .join(
      '',
    )}</div>${A.some((c) => s[c].e == 'ok') ? `<p class="mut por">Cargada por ${esc(s.p?.by || s.g?.by)}</p>` : ''}
  <div class="guardar"><div id="cuenta">${cuenta(s, js)}</div>${dis ? '' : `<button class="pri" data-a="guardar" ${sucio() ? '' : 'disabled'}>${rotulo(s)}</button>`}</div></div></div>`
}
const rotulo = (s) => (!sucio() && acts(s).some((c) => s[c].e == 'ok') ? 'Lista guardada' : 'Guardar lista')
function cuenta(s, js = deLista(s)) {
  const d = U.dr
  return acts(s)
    .filter((c) => s[c].e != 'sus')
    .map((c) => {
      const n = js.filter((j) => d[c].l[j.id]).length
      const base = js.filter((j) => !exento(j, s.f, d[c].l[j.id])).length
      return `<span>${ACT[c]} <b>${s[c].e == 'sin' && !d[c].t ? 'sin cargar' : n + ' de ' + base}</b></span>`
    })
    .join('')
}
function refrescar() {
  const s = sesActual(),
    js = deLista(s)
  $('#cuenta').innerHTML = cuenta(s, js)
  $$('[data-a=todos]').forEach((b) => b.setAttribute('aria-pressed', cuantos(s, b.dataset.v, js)))
  const b = $('[data-a=guardar]')
  if (b) {
    b.disabled = !sucio()
    b.textContent = rotulo(s)
  }
}
function guardarLista() {
  const s = S.ses.find((x) => x.id == U.dr.id),
    js = deLista(s),
    h = [],
    f = [],
    nuevo = {}
  for (const c of acts(s)) {
    if (U.dr[c].t) {
      s[c] = nuevo[c] = {
        e: 'ok',
        l: Object.fromEntries(js.map((j) => [j.id, U.dr[c].l[j.id] ? 1 : 0])),
        m: '',
        by: nU(U.u),
        at: HOY(),
      }
      h.push(ACT[c])
    } else if (s[c].e == 'sin') f.push(ACT[c])
  }
  U.dr = null
  guardarYAvisar(
    M.guardarSesion(s, nuevo),
    `Lista guardada: ${nE(s.e)}, ${fD(s.f).toLowerCase()}.${f.length ? ' Falta cargar ' + f.join(' y ') + '.' : ''}`,
  )
  return true
}

/* ---------- calendario ---------- */
function vCal() {
  const [y, m] = U.mes.split('-').map(Number),
    n = new Date(y, m, 0).getDate(),
    off = (new Date(y, m - 1, 1).getDay() + 6) % 7,
    l = sesEq(U.eq),
    adm = U.rol == 'adm',
    h = habituales(U.eq)
  const esp = l.filter((s) => s.t == 'x' && s.f.startsWith(U.mes))
  return `<div class="fecha"><button data-a="mes" data-v="-1" aria-label="Mes anterior">◀</button><h2>${cap(MES[m - 1])} ${y}</h2><button data-a="mes" data-v="1" aria-label="Mes siguiente">▶</button></div>
  <div class="mes">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((x) => `<b>${x}</b>`).join('')}${'<span></span>'.repeat(off)}${Array.from(
    { length: n },
    (_, i) => {
      const f = U.mes + '-' + p2(i + 1),
        ss = l.filter((s) => s.f == f),
        s = ss[0],
        hoy = f == HOY() ? ' hoy' : ''
      if (!s) return `<div class="dia v${hoy}">${i + 1}</div>`
      const es = estado(s)
      return `<button class="dia ${es}${hoy}" data-a="dia" data-v="${s.id}" aria-label="${fD(f)}, ${{ ok: 'cargada', pen: 'sin cargar', sus: 'suspendido', fut: 'programado' }[es]}"><span>${i + 1}${ss.some((q) => q.t == 'x') ? '<u>★</u>' : ''}</span>${es == 'ok' ? '<em>✓</em>' : ''}<b class="fi">${[
        'p',
        'g',
      ]
        .filter((c) => ss.some((q) => q[c]))
        .map((c) =>
          FICHA(
            c,
            ss.filter((q) => q[c]).every((q) => q[c].e == 'sus'),
          ),
        )
        .join('')}</b></button>`
    },
  ).join('')}</div>
  <div class="ley"><span>${FICHA('p')} Pelota</span><span>${FICHA('g')} Gimnasio</span><span><i style="background:light-dark(#e2e2e2,#3c3c3c)"></i>✓ Cargada</span><span><i style="background:var(--warn);border:1px solid currentColor"></i>Sin cargar</span><span><i style="border:1px solid var(--mut)"></i>Programada</span><span><s>12</s> Suspendida</span><span>★ Especial</span></div>
  <div class="row"><button class="pri" data-a="especial">Agregar fecha especial</button><button data-a="lamina" data-v="mes">Exportar calendario</button>${adm ? '<button data-a="horarios">Editar días habituales</button>' : ''}</div>
  <div class="dos"><section><h3 class="nob">Días habituales</h3>${h.map((x) => `<div class="it"><div><b>${cap(DIA[x.d])}</b> ${horario(x)}<br><span class="mut">${x.desde > HOY() ? 'Desde el ' + fL(x.desde) + ', hasta' : 'Hasta'} el ${fL(x.hasta)}</span></div><span class="fi larga">${x.p ? FICHA('p') : ''}${x.g ? FICHA('g') : ''}</span></div>`).join('') || '<p class="mut">Sin días cargados.</p>'}${adm ? '' : '<p class="mut" style="margin-top:8px">Los días habituales los carga el admin.</p>'}</section>
  <section><h3 class="nob">Fechas especiales del mes</h3>${
    esp
      .map((s) => {
        const lib = acts(s).every((c) => s[c].e != 'ok')
        return `<div class="it"><div><b>${fD(s.f)}</b> ${horario(s)}<br>${esc(s.tit)}</div><button data-a="dia" data-v="${s.id}">Ver lista</button>${lib && enPlazo(s.f) ? `<button class="lnk dan" data-a="borrarses" data-v="${s.id}">Borrar</button>` : ''}</div>`
      })
      .join('') || '<p class="mut">No hay fechas especiales este mes.</p>'
  }</section></div>`
}
function dEspecial() {
  const min = U.rol == 'adm' ? '' : mas(HOY(), -PLAZO)
  abrir(
    `<form data-f="especial"><h2>Fecha especial</h2><p class="mut">${esc(nE(U.eq))}</p><label>Título<input id="x-tit" required maxlength="50" placeholder="Doble turno, jornada especial…"></label><div class="g2"><label>Fecha<input id="x-f" type="date" required value="${HOY()}" ${min ? `min="${min}"` : ''}></label></div>${TURNO('x', 'p', ['19:00', '20:30'], true)}${TURNO('x', 'g', ['18:00', '19:00'], false)}${PIE('Agregar')}</form>`,
  )
}
// Una actividad con su horario. Las horas aparecen al tildarla.
const TURNO = (id, c, [i, f], on) =>
  `<div class="turno"><label class="ck"><input type="checkbox" id="${id}-${c}" ${on ? 'checked' : ''}>${ACT[c]}</label><span class="hs"><input type="time" id="${id}-${c}i" aria-label="${ACT[c]}, hora de inicio" value="${i}"> a <input type="time" id="${id}-${c}f" aria-label="${ACT[c]}, hora de fin" value="${f}"></span></div>`
// Lee esos campos. Devuelve null si no hay actividad y un texto si hay algo mal.
function leerTurno(id) {
  const v = (c) => ({ on: $(`#${id}-${c}`).checked, i: $(`#${id}-${c}i`).value, f: $(`#${id}-${c}f`).value })
  const p = v('p'),
    g = v('g')
  if (!p.on && !g.on) return null
  for (const [x, c] of [
    [p, 'p'],
    [g, 'g'],
  ]) {
    if (x.on && !x.i) return `falta la hora de inicio de ${ACT[c].toLowerCase()}`
    if (x.on && !x.f) return `falta la hora de fin de ${ACT[c].toLowerCase()}`
    if (x.on && x.f <= x.i) return `${ACT[c].toLowerCase()} tiene que terminar después de empezar`
  }
  const a = p.on ? p : g
  return { h: a.i, hf: a.f, hg: p.on && g.on ? g.i : '', hgf: p.on && g.on ? g.f : '', p: p.on, g: g.on }
}
const PIE = (t, x = '') =>
  `<p class="dan" id="err" role="alert"></p><div class="row"><button class="pri" value="ok">${t}</button>${x}<button type="button" class="lnk" data-a="cerrar">Cancelar</button></div>`
const err = (m) => {
  $('#err').textContent = m
}
function dHorarios() {
  const hoy = HOY(),
    todos = eq(U.eq).hor || [],
    h = todos.filter((x) => x.hasta >= hoy),
    fin =
      h
        .map((x) => x.hasta)
        .sort()
        .pop() || (hoy.slice(5) > '11-30' ? +hoy.slice(0, 4) + 1 : hoy.slice(0, 4)) + '-12-15'
  abrir(
    `<form data-f="horarios"><h2>Días habituales</h2><p class="mut">${esc(nE(U.eq))}. ${todos.length ? 'Los cambios corren desde la fecha que elijas. Lo anterior no se toca.' : 'El calendario se arma solo entre estas dos fechas.'}</p><div class="g2"><label>Desde<input id="h-desde" type="date" required value="${todos.length ? mas(hoy, 1) : hoy}"></label><label>Hasta<input id="h-hasta" type="date" required value="${fin}"></label></div>${[
      1, 2, 3, 4, 5, 6, 0,
    ]
      .map((d) => {
        const x = h.findLast((y) => y.d == d)
        return `<fieldset class="hdia"><legend>${cap(DIA[d])}</legend>${TURNO('h' + d, 'p', x?.p ? hora(x, 'p') : ['20:00', '21:30'], x?.p)}${TURNO('h' + d, 'g', x?.g ? hora(x, 'g') : ['19:00', '20:00'], x?.g)}</fieldset>`
      })
      .join('')}${PIE('Guardar días')}</form>`,
  )
}
/* ---------- uso de cancha (admin) ---------- */
const USO = [
  ['p', 'Cancha'],
  ['g', 'Gimnasio'],
  ['pg', 'Cancha y gimnasio'],
]
const corto = (id) => `${eq(id).cat} ${RAMA[eq(id).rama].slice(0, 3)}.`
// Categorías elegidas para la vista conjunta. null = todas.
const elegidas = () => S.todos.filter((e) => !U.cats || U.cats.has(e.id))
const resumenCat = () => {
  const l = S.equipos.filter((e) => U.cats?.has(e.id))
  return !U.cats
    ? 'Todas'
    : !l.length
      ? 'Ninguna'
      : l.length < 3
        ? l.map((e) => corto(e.id)).join(', ')
        : l.length + ' elegidas'
}
// Desplegable con casillas. Se usa en la pantalla y en la ventana de exportar.
const listaCat = (id) =>
  `<details class="desp" id="${id}"><summary><span>Categorías: <b>${esc(resumenCat())}</b></span></summary><div><label class="ck"><input type="checkbox" data-cat="" ${U.cats ? '' : 'checked'}><b>Todas</b></label>${S.equipos.map((e) => `<label class="ck"><input type="checkbox" data-cat="${e.id}" ${!U.cats || U.cats.has(e.id) ? 'checked' : ''}>${esc(nE(e.id))}</label>`).join('')}</div></details>`
function tildarCat(t) {
  const v = t.dataset.cat,
    caja = t.closest('.desp').id,
    todas = S.equipos.map((e) => e.id)
  if (!v) U.cats = t.checked ? null : new Set()
  else {
    U.cats ??= new Set(todas)
    if (t.checked) U.cats.add(v)
    else U.cats.delete(v)
    if (todas.every((x) => U.cats.has(x))) U.cats = null
  }
  const y = scrollY,
    alto = $('div', t.closest('.desp')).scrollTop
  cuerpo()
  scrollTo(0, y)
  if (caja == 'la-cats') {
    $('#la-cats').outerHTML = listaCat('la-cats')
    armarLamina()
  }
  // Sigue abierto para tildar la siguiente.
  const d = $('#' + caja)
  d.open = true
  $('div', d).scrollTop = alto
  $(`[data-cat="${v}"]`, d).focus({ preventScroll: true })
}
// Se cierra al tocar afuera o con Escape.
document.addEventListener('pointerdown', (e) =>
  $$('.desp[open]').forEach((d) => d.contains(e.target) || (d.open = false)),
)
document.addEventListener(
  'keydown',
  (e) => {
    const d = e.key == 'Escape' && $$('.desp[open]').pop()
    if (!d) return
    e.preventDefault()
    e.stopPropagation()
    d.open = false
    $('summary', d).focus()
  },
  true,
)
// Cancha o gimnasio: grilla de media hora, para ver qué está libre. Los dos juntos: por categoría.
function vUso() {
  U.sem = U.sem || L.lunesDe(HOY())
  const u = L.usoSemana(S.ses, U.sem, U.ua),
    cat = U.ua == 'pg',
    ce = (l) =>
      l
        .map(
          (o) =>
            `<button class="us ${o.k}${o.sus ? ' x' : ''}" data-a="verses" data-v="${o.s.id}" aria-label="${ACT[o.k]}: ${esc(nE(o.s.e))}, ${rango([o.i, o.f])}${o.sus ? ', suspendido' : ''}">${ACT[o.k]}<small>${rango([o.i, o.f])}</small></button>`,
        )
        .join(''),
    lib = (f) => (!cat && u.libre(f) ? '<em class="lib">Libre</em>' : ''),
    filas = elegidas()
      .filter((e) => u.equipos.includes(e.id))
      .map((e) => ({ t: corto(e.id), largo: nE(e.id), l: (f) => u.deEquipo(e.id, f) })),
    sinFin = [...new Set(u.items.filter((o) => !o.f).map((o) => o.s.e))],
    cabeza = (f) => `${DC[D(f).getDay()]} ${fC(f)}`
  return `<div class="row"><h2>${L.TITULO[U.ua]}</h2><span class="sp"></span><button class="pri" data-a="lamina" data-v="uso">Exportar</button></div>
  <div class="fecha"><button data-a="sem" data-v="-1" aria-label="Semana anterior">◀</button><h2>Del ${fC(u.dias[0])} al ${fC(u.dias[6])}</h2><button data-a="sem" data-v="1" aria-label="Semana siguiente">▶</button></div>
  <div class="row"><div class="seg" role="group" aria-label="Actividad">${USO.map(([v, t]) => `<button data-a="usoact" data-v="${v}" aria-pressed="${U.ua == v}">${t}</button>`).join('')}</div><button data-a="sem" data-v="0">Esta semana</button></div>
  ${cat ? listaCat('v-cats') : ''}
  ${
    !(cat ? filas : u.items).length
      ? cat && U.cats?.size == 0
        ? '<div class="nota">Elegí al menos una categoría.</div>'
        : `<div class="nota">No hay entrenamientos ${cat && U.cats ? 'de esas categorías ' : ''}esta semana${cat ? '' : `: ${U.ua == 'p' ? 'la cancha' : 'el gimnasio'} está libre todos los días`}.</div>`
      : cat
        ? `<table class="uso cat"><thead><tr><th>Categoría</th>${u.dias.map((f) => `<th class="${f == HOY() ? 'hoy' : ''}">${cabeza(f)}</th>`).join('')}</tr></thead><tbody>${filas
            .map((r) => `<tr><th>${esc(r.t)}</th>${u.dias.map((f) => `<td>${ce(r.l(f))}</td>`).join('')}</tr>`)
            .join('')}</tbody></table>
  <div class="usom">${filas
    .map(
      (r) =>
        `<section><h3 class="nob">${esc(r.largo)}</h3>${u.dias
          .filter((f) => r.l(f).length)
          .map((f) => `<div class="uh"><b>${DC[D(f).getDay()]} ${+f.slice(8)}</b><div>${ce(r.l(f))}</div></div>`)
          .join('')}</section>`,
    )
    .join('')}</div>`
        : vGrilla(u, cabeza, lib)
  }
  ${sinFin.length && !cat ? `<div class="nota w">Falta la hora de fin en ${sinFin.map((e) => esc(corto(e))).join(', ')}: se ve solo la primera media hora. Cargala en Calendario > Editar días habituales.</div>` : ''}
  <div class="ley">${U.ua.includes('p') ? `<span>${FICHA('p')} Pelota</span>` : ''}${U.ua.includes('g') ? `<span>${FICHA('g')} Gimnasio</span>` : ''}${U.ua == 'p' ? '<span><i style="background:light-dark(#ffd35c,#a87b00)"></i>Equipos que se superponen en la cancha</span>' : ''}<span><s>Equipo</s> Suspendido</span></div>
  <p class="mut">Tocá un entrenamiento para ver su lista.</p>`
}

function vGrilla(u, cabeza, lib) {
  const g = L.grilla(u.items, u.dias)
  const pc = (n) => +(n * 100).toFixed(3) + '%'
  return `<div class="scroll"><div class="gr" style="--n:${g.horas.length}"><b class="gh"></b>${u.dias.map((f) => `<b class="gh${f == HOY() ? ' hoy' : ''}">${cabeza(f)}${lib(f)}</b>`).join('')}<div class="ghs">${g.horas.map((h) => `<span>${h}</span>`).join('')}</div>${u.dias
    .map(
      (f) =>
        `<div class="gd${u.libre(f) ? ' v' : ''}">${g
          .bloques(f)
          .map(({ o, x, y, ancho, alto }) => {
            const t = `${nE(o.s.e)}, ${fD(f)}, ${rango([o.i, o.f])}${o.sus ? ', suspendido' : ''}`
            return `<button class="us ${o.k}${o.sus ? ' x' : ''}${U.ua == 'p' && u.choca(o) ? ' jun' : ''}${ancho < 0.5 ? ' fino' : ''}" style="left:${pc(x)};width:${pc(ancho)};top:calc(var(--fh)*${y});height:calc(var(--fh)*${alto})" data-a="verses" data-v="${o.s.id}" aria-label="${esc(t)}" title="${esc(t)}"><span>${esc(corto(o.s.e))}</span></button>`
          })
          .join('')}</div>`,
    )
    .join('')}</div></div>`
}

/* ---------- exportar calendario ---------- */
const meses = () => {
  const l = [],
    fin = mas(HOY(), 330).slice(0, 7)
  for (let f = D(M.inicioTemporada().slice(0, 7) + '-01'); iso(f).slice(0, 7) <= fin; f.setMonth(f.getMonth() + 1))
    l.push(iso(f).slice(0, 7))
  if (!l.includes(X.mes)) l.push(X.mes)
  return l.sort()
}
const X = { que: 'mes', mes: '', lista: [], n: 0 }
function dLamina(que) {
  X.que = que
  X.mes = que == 'uso' ? mas(U.sem, 3).slice(0, 7) : U.mes
  X.alc = que == 'uso' ? 'sem' : ''
  X.act = que == 'uso' ? U.ua : 'pg'
  const cual = (m) => cap(MES[+m.slice(5) - 1]) + ' ' + m.slice(0, 4)
  abrir(
    `<div class="c"><h2>${que == 'uso' ? 'Exportar calendario de cancha' : 'Exportar calendario'}</h2><p class="mut">${que == 'uso' ? 'Todos los equipos, por semana. Cancha o gimnasio solos muestran qué está libre; los dos juntos, a qué hora entrena cada categoría.' : esc(nE(U.eq)) + '. Muestra días, horarios y actividad, sin asistencias.'}</p>
    <div class="g2"><label>Actividad<select id="la-act">${(que == 'uso'
      ? USO
      : [
          ['pg', 'Pelota y gimnasio'],
          ['p', 'Solo pelota'],
          ['g', 'Solo gimnasio'],
        ]
    )
      .map(([v, t]) => `<option value="${v}" ${v == X.act ? 'selected' : ''}>${t}</option>`)
      .join(
        '',
      )}</select></label>${que == 'uso' ? `<label>Período<select id="la-alc"><option value="sem">Semana del ${fC(U.sem)}</option><option value="mes">Mes completo</option></select></label>` : ''}<label id="la-mesl" ${que == 'uso' ? 'hidden' : ''}>Mes<select id="la-mes">${meses()
      .map((m) => `<option value="${m}" ${m == X.mes ? 'selected' : ''}>${cual(m)}</option>`)
      .join('')}</select></label></div>
    ${que == 'uso' ? `<div id="la-catsc" ${X.act == 'pg' ? '' : 'hidden'}>${listaCat('la-cats')}</div>` : ''}
    <div id="la-ver" class="ver"><p class="mut">Preparando…</p></div>
    <div class="row"><button class="pri" data-a="bajarlam" data-v="pdf">PDF</button><button data-a="bajarlam" data-v="png">PNG</button><button data-a="bajarlam" data-v="jpg">JPG</button>${puedeCompartir() ? '<button data-a="compartir">Compartir</button>' : ''}<button class="lnk" data-a="cerrar">Cerrar</button></div></div>`,
    1,
  )
  armarLamina()
}
// Compartir abre WhatsApp y otras apps del teléfono con la imagen lista.
const puedeCompartir = () => {
  try {
    return !!navigator.canShare?.({ files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] })
  } catch {
    return false
  }
}
async function armarLamina() {
  const n = ++X.n
  X.lista = []
  X.foto = null
  $$('[data-a=bajarlam],[data-a=compartir]').forEach((b) => (b.disabled = true))
  if (X.act == 'pg' && X.que == 'uso' && U.cats?.size == 0) {
    $('#la-ver').innerHTML = '<p class="mut">Elegí al menos una categoría.</p>'
    return
  }
  try {
    const desde = X.alc == 'sem' ? U.sem : L.lunesDe(X.mes + '-01')
    await M.ampliar(desde, X.que == 'mes' ? [U.eq] : null)
    const pie = PRUEBA ? 'Datos de prueba' : '',
      l =
        X.que == 'mes'
          ? [await L.laminaMes({ escudo: ESC, titulo: nE(U.eq), mes: X.mes, sesiones: sesEq(U.eq), act: X.act, pie })]
          : (
              await Promise.all(
                (X.alc == 'sem' ? [U.sem] : L.semanasDelMes(X.mes)).map((lunes) =>
                  L.laminasSemana({
                    escudo: ESC,
                    sesiones: S.ses,
                    lunes,
                    act: X.act,
                    equipos: X.act == 'pg' ? elegidas() : S.todos,
                    pie,
                  }),
                ),
              )
            ).flat()
    const foto = await L.aArchivo(L.apilar(l), 'jpg')
    if (n != X.n || !$('#la-ver')) return
    X.lista = l
    X.foto = foto
    $('#la-ver').innerHTML = ''
    l.forEach((c) => $('#la-ver').append(c))
    $$('[data-a=bajarlam],[data-a=compartir]').forEach((b) => (b.disabled = false))
  } catch (e) {
    console.warn(e)
    if (n == X.n && $('#la-ver'))
      $('#la-ver').innerHTML = '<p class="dan">No se pudo armar la lámina. Probá de nuevo.</p>'
  }
}
const nombreLamina = (t) =>
  norm(
    X.que == 'mes'
      ? `calendario-${nE(U.eq)}-${{ p: 'pelota-', g: 'gimnasio-', pg: '' }[X.act]}${X.mes}`
      : `${{ p: 'uso-cancha', g: 'uso-gimnasio', pg: 'entrenamientos' }[X.act]}-${X.alc == 'sem' ? U.sem : X.mes}`,
  ).replace(/[^a-z0-9]+/g, '-') +
  '.' +
  t
function descargar(data, n) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = n
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5e3)
}

/* ---------- jugadores ---------- */
function vJug() {
  const adm = U.rol == 'adm'
  return `<div class="row"><h2>Jugadores</h2><span class="sp"></span><button data-a="linkfotos">Pedir fotos</button><button class="pri" data-a="nuevoj">Agregar jugador</button></div>
<div class="fil"><label>Buscar por nombre o DNI<input id="jq" type="search" value="${esc(U.q)}"></label>${adm ? `<label>Equipo<select id="jf"><option value="">Todos los equipos</option>${S.equipos.map((e) => `<option value="${e.id}" ${U.fj == e.id ? 'selected' : ''}>${esc(nE(e.id))}</option>`).join('')}</select></label>` : ''}</div><div id="lj"></div>`
}
const coincide = (j, q) => {
  q = norm(q).trim()
  return (
    !q || norm(j.a + ' ' + j.n + ' ' + j.a).includes(q.replace(/,/g, '')) || j.dni.includes(q.replace(/\D/g, '') || '#')
  )
}
function listaJug() {
  const adm = U.rol == 'adm',
    f = adm ? U.fj : U.eq
  const l = S.jug.filter((j) => (!f || enEq(j, f)) && coincide(j, U.q)).sort((a, b) => nJ(a).localeCompare(nJ(b)))
  $('#lj').innerHTML =
    (porRevisar().length
      ? `<div class="nota w row"><span><b>${porRevisar().length} ${porRevisar().length == 1 ? 'foto espera' : 'fotos esperan'} aprobación.</b></span><button data-a="revisar">Revisar</button></div>`
      : '') +
    `<p class="mut">${l.length} ${l.length == 1 ? 'jugador' : 'jugadores'}</p>` +
    l
      .map((j) => {
        const x = f ? enEq(j, f) : null,
          baja = x ? x.baja : j.eqs.every((y) => y.baja)
        return `<div class="it"><button class="solo" data-a="ficha" data-v="${j.id}" aria-label="Ficha de ${esc(nJ(j))}">${FOTO(j, '', x?.num)}</button><div><button class="nom" data-a="ficha" data-v="${j.id}"><b>${esc(nJ(j))}</b></button> ${lesion(j, HOY()) ? '<em class="les">Lesión</em> ' : ''}${baja ? '<span class="tag">Baja</span>' : ''}<br><span class="mut">DNI ${esc(j.dni)}${x?.pos ? ' · ' + esc(x.pos) : ''}${j.nac ? ' · ' + anios(j.nac) : ''}${j.todos.length > 1 || !x ? '<br>' + j.todos.map((y) => esc(nE(y))).join(', ') : ''}</span></div><span class="mut g" style="flex:1 1 170px">${esc(j.tel) || 'Sin teléfono'}<br><span style="overflow-wrap:anywhere">${esc(j.mail) || 'Sin mail'}</span></span><button class="g" data-a="editj" data-v="${j.id}">Editar</button></div>`
      })
      .join('')
}
const pista = (nac) => (nac ? 'Tiene ' + anios(nac) + '.' : 'Hace falta para que mande su foto.')
function dJug(id, e) {
  const j = S.jug.find((x) => x.id == id),
    adm = U.rol == 'adm'
  e = e || (adm ? U.fj || j?.eqs[0].e || S.equipos[0].id : U.eq)
  const x = (j && enEq(j, e)) || {}
  abrir(`<form data-f="jugador" data-id="${id || ''}"><h2>${j ? 'Editar jugador' : 'Agregar jugador'}</h2>${adm ? `<label>Equipo<select id="j-e" ${j ? 'data-cambia="' + id + '"' : ''}>${(j ? j.eqs.map((y) => eq(y.e)) : S.equipos).map((y) => `<option value="${y.id}" ${y.id == e ? 'selected' : ''}>${esc(nE(y.id))}</option>`).join('')}</select></label>` : `<p class="mut">${esc(nE(e))}</p><input type="hidden" id="j-e" value="${e}">`}
  <label>DNI<input id="j-dni" inputmode="numeric" required maxlength="11" value="${esc(j?.dni || '')}"></label><p id="dup" class="nota" hidden></p>
  <div class="g2"><label>Nombre<input id="j-n" required maxlength="40" value="${esc(j?.n || '')}"></label><label>Apellido<input id="j-a" required maxlength="40" value="${esc(j?.a || '')}"></label>
  <label>Fecha de nacimiento<input id="j-nac" inputmode="numeric" maxlength="10" placeholder="dd/mm/aaaa" autocomplete="off" value="${fL(j?.nac)}"><small class="mut" id="j-edad">${pista(j?.nac)}</small></label>
  <label>Camiseta (opcional)<input id="j-num" inputmode="numeric" maxlength="2" value="${esc(x.num || '')}"></label><label>Puesto (opcional)<select id="j-pos"><option value="">Sin definir</option>${PUESTOS.map((p) => `<option ${x.pos == p ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
  <label>Teléfono (opcional)<input id="j-tel" type="tel" maxlength="30" value="${esc(j?.tel || '')}"></label><label>Mail (opcional)<input id="j-mail" type="email" maxlength="80" value="${esc(j?.mail || '')}"></label></div><div class="g2"><label>Madre, padre o tutor (opcional)<input id="j-tut" maxlength="60" value="${esc(j?.tut || '')}"></label><label>Entrena desde<input id="j-alta" type="date" required value="${x.alta || HOY()}"></label></div>
  ${j && x.baja ? `<p class="nota">Dado de baja el ${fL(x.baja)}.</p>` : ''}${PIE('Guardar', j ? `<button type="button" class="dan" data-a="baja" data-v="${id}">${x.baja ? 'Reincorporar' : 'Dar de baja'}</button>` : '<button value="otro">Guardar y cargar otro</button>')}</form>`)
}

/* ---------- ficha del jugador ---------- */
const wsp = (t) => {
  const n = String(t || '').replace(/\D/g, '')
  return n.length >= 10 ? 'https://wa.me/' + (n.startsWith('54') ? n : '549' + n.replace(/^0/, '')) : ''
}
const periodo = (l) => (l.hasta ? `Del ${fL(l.desde)} al ${fL(l.hasta)}` : `Desde el ${fL(l.desde)}, sin alta`)
function numeros(j, desde) {
  const o = { p: [0, 0], g: [0, 0], ses: [], just: 0, ult: '' }
  for (const s of S.ses) {
    const x = enEq(j, s.e)
    if (!x || s.f < desde || s.f > HOY()) continue
    for (const c of acts(s))
      if (s[c].e == 'ok' && s[c].l[j.id] != null) {
        const v = s[c].l[j.id]
        o.ses.push({ s, c, v, l: exento(j, s.f, v) })
        if (exento(j, s.f, v)) {
          o.just++
          continue
        }
        o[c][0] += v
        o[c][1]++
        if (v && s.f > o.ult) o.ult = s.f
      }
  }
  return o
}
const Fi = { id: null, per: 30, det: null }
async function dFicha(id) {
  Object.assign(Fi, { id, per: 30, det: null })
  pintarFicha()
  await traerDetalle()
}
async function traerDetalle() {
  const id = Fi.id
  try {
    const d = await M.detalle(id)
    if (Fi.id == id) Fi.det = d
  } catch (e) {
    console.warn(e)
    if (Fi.id == id) Fi.det = { mal: true, lesiones: [] }
  }
  if (Fi.id == id && $('#ficha')) pintarFicha()
}
function pintarFicha() {
  const j = S.jug.find((x) => x.id == Fi.id)
  if (!j) return cerrar()
  const desde = Fi.per == 30 ? mas(HOY(), -30) : M.inicioTemporada(),
    o = numeros(j, desde),
    le = lesion(j, HOY()),
    d = Fi.det,
    w = wsp(j.tel),
    grande = esFoto(d?.foto?.foto) ? d.foto.foto : esFoto(j.mini) ? j.mini : ''
  abrir(
    `<div class="c" id="ficha">
    <div class="fcab"><span class="foto xl">${grande ? `<img src="${grande}" alt="Foto de ${esc(nJ(j))}">` : `<span aria-hidden="true">${esc(iniciales(j))}</span>`}</span>
    <div><h2>${esc(j.n + ' ' + j.a)}</h2>${le ? `<p><em class="les">Lesión</em> ${periodo(le).toLowerCase()}</p>` : ''}${j.eqs.map((x) => `<p>${esc(nE(x.e))}${x.num ? ' · N.º ' + esc(x.num) : ''}${x.pos ? ' · ' + esc(x.pos) : ''}${x.baja ? ' · <span class="tag">Baja</span>' : ''}</p>`).join('')}</div></div>
    <div class="row"><button data-a="editj" data-v="${j.id}">Editar datos</button><button data-a="cambiarfoto">${grande ? 'Cambiar foto' : 'Agregar foto'}</button></div>
    <dl class="datos"><div><dt>DNI</dt><dd>${esc(j.dni)}</dd></div><div><dt>Nacimiento</dt><dd>${j.nac ? fL(j.nac) + ' · ' + anios(j.nac) : 'Sin cargar'}</dd></div><div><dt>Teléfono</dt><dd>${j.tel ? (w ? `<a href="${w}" target="_blank" rel="noopener">${esc(j.tel)}</a>` : esc(j.tel)) : 'Sin cargar'}</dd></div><div><dt>Mail</dt><dd>${j.mail ? `<a href="mailto:${esc(j.mail)}">${esc(j.mail)}</a>` : 'Sin cargar'}</dd></div>${j.tut ? `<div><dt>Madre, padre o tutor</dt><dd>${esc(j.tut)}</dd></div>` : ''}<div><dt>Entrena desde</dt><dd>${fL(j.eqs.map((x) => x.alta).sort()[0])}</dd></div></dl>
    <section class="st2"><div class="row"><h3 class="nob">Asistencia</h3><span class="sp"></span><div class="seg" role="group" aria-label="Período">${[
      [30, '30 días'],
      ['temp', 'Temporada'],
    ]
      .map(([v, t]) => `<button data-a="fper" data-v="${v}" aria-pressed="${Fi.per == v}">${t}</button>`)
      .join('')}</div></div>
    <div class="kpi k4"><div><b>${pt(pct(...o.p))}</b><span>pelota, ${o.p[0]} de ${o.p[1]}</span></div><div><b>${pt(pct(...o.g))}</b><span>gimnasio, ${o.g[0]} de ${o.g[1]}</span></div><div><b>${o.just}</b><span>faltas justificadas por lesión</span></div><div><b class="ch2">${o.ult ? fC(o.ult) : '–'}</b><span>última asistencia</span></div></div>
    ${
      o.ses.length
        ? `<div class="tira">${o.ses
            .slice(-16)
            .map(
              (q) =>
                `<span title="${fD(q.s.f)}, ${ACT[q.c]}: ${q.v ? 'presente' : q.l ? 'lesionado' : 'ausente'}">${q.l ? '<i class="cu l">L</i>' : `<i class="cu ${q.c} ${q.v ? '' : 'a'}" style="background:var(--${q.c == 'p' ? 'pel' : 'gim'})"></i>`}<small>${fC(q.s.f)}</small></span>`,
            )
            .join(
              '',
            )}</div><p class="mut">Últimas listas. Círculo: pelota. Cuadrado: gimnasio. Vacío: ausente. L: lesionado.</p>`
        : '<p class="mut">Todavía no tiene listas en este período.</p>'
    }</section>
    <section class="st2"><div class="row"><h3 class="nob">Lesiones</h3><span class="sp"></span><button data-a="lesion">Cargar lesión</button></div>
    ${
      !d
        ? '<p class="mut">Cargando…</p>'
        : d.mal
          ? '<p class="mut">No se pudo cargar el historial. Revisá la conexión.</p>'
          : d.lesiones
              .map(
                (l) =>
                  `<div class="it"><div><b>${periodo(l)}</b>${l.obs ? `<br>${esc(l.obs).replace(/\n/g, '<br>')}` : ''}<br><span class="mut">Cargó ${esc(l.by)}, ${fL(l.at)}</span></div>${l.hasta ? '' : `<button data-a="altalesion" data-v="${l.id}">Dar el alta</button>`}<button data-a="lesion" data-v="${l.id}">Editar</button></div>`,
              )
              .join('') || '<p class="mut">Sin lesiones registradas.</p>'
    }<p class="mut">Solo lo ven los admin y los entrenadores de sus equipos. No sale en los reportes.</p></section>
    <div class="row"><button class="lnk" data-a="cerrar">Cerrar</button></div></div>`,
    1,
  )
}
function dLesion(id) {
  const j = S.jug.find((x) => x.id == Fi.id),
    l = Fi.det?.lesiones.find((x) => x.id == id)
  abrir(`<form data-f="lesion" data-id="${id || ''}"><h2>${l ? 'Editar lesión' : 'Cargar lesión'}</h2><p class="mut">${esc(j.n + ' ' + j.a)}</p>
  <div class="g2"><label>Desde<input id="le-d" type="date" required value="${l?.desde || HOY()}"></label><label>Hasta (vacío si sigue lesionado)<input id="le-h" type="date" value="${l?.hasta || ''}"></label></div>
  <label>Observaciones<textarea id="le-o" rows="4" maxlength="1000" placeholder="Qué lesión es, de qué lado, indicaciones para el gimnasio…">${esc(l?.obs || '')}</textarea></label>
  <p class="nota">En esos días no hace pelota y sus faltas no bajan el porcentaje. El gimnasio es optativo: si va, se le marca el presente y suma.</p>
  ${PIE('Guardar', l ? `<button type="button" class="dan" data-a="borrarlesion" data-v="${id}">Borrar</button>` : '')}</form>`)
}

/* ---------- fotos ---------- */
function dFoto() {
  recorte = null
  const j = S.jug.find((x) => x.id == Fi.id)
  abrir(`<form data-f="foto"><h2>Foto de ${esc(j.n + ' ' + j.a)}</h2><label class="subir">Sacar o elegir foto<input id="fo" type="file" accept="image/*"></label><div id="fo-r" class="rec"></div>
  <label class="ck"><input type="checkbox" id="fo-ok" required><span>El jugador, o su madre, padre o tutor si es menor, autorizó el uso de esta foto.</span></label>${PIE('Guardar foto', j.mini ? '<button type="button" class="dan" data-a="quitarfoto">Quitar foto</button>' : '')}</form>`)
}
let recorte = null
const linkFotos = () => location.origin + '/foto'
function dLinkFotos() {
  const con = S.jug.filter((j) => j.mini).length,
    adm = U.u.adm,
    faltan = S.jug.filter((j) => !j.nac && j.eqs.some((x) => !x.baja)).sort((a, b) => nJ(a).localeCompare(nJ(b)))
  abrir(`<div class="c" id="lf"><h2>Pedir fotos</h2><p>Mandales este link. Cada uno pone su DNI y fecha de nacimiento, sube la foto y vos la aprobás.</p>
  <p class="nota" style="overflow-wrap:anywhere"><b>${esc(linkFotos())}</b></p>
  <p>La carga está <b>${S.fotosAbierto ? 'abierta' : 'cerrada'}</b>. ${con} de ${S.jug.length} jugadores ya tienen foto.${adm || S.fotosAbierto ? '' : ' La abre un admin.'}</p>${faltan.length ? `<details class="nota w"><summary><b>${faltan.length == 1 ? 'A 1 jugador le falta' : `A ${faltan.length} jugadores les falta`} la fecha de nacimiento</b> y no va${faltan.length == 1 ? '' : 'n'} a poder entrar.</summary><p>${faltan.map((j) => `<button class="nom" data-a="editj" data-v="${j.id}">${esc(nJ(j))}</button>`).join(' · ')}</p></details>` : ''}<p class="dan" id="err" role="alert"></p>
  <div class="row">${S.fotosAbierto ? `<button class="pri" data-a="copiarlink">Copiar mensaje</button>${navigator.share ? '<button data-a="mandarlink">Compartir</button>' : ''}` : ''}${adm ? `<button class="${S.fotosAbierto ? '' : 'pri'}" data-a="abrirfotos" data-v="${S.fotosAbierto ? '' : 'si'}">${S.fotosAbierto ? 'Cerrar la carga' : 'Abrir la carga'}</button>` : ''}<button class="lnk" data-a="cerrar">Cerrar</button></div>
  <p class="mut">Cerrala cuando estén todas. El link no muestra datos de nadie.</p></div>`)
}
const mensajeFotos = () =>
  `¡Hola! Para tomar lista más fácil necesitamos tu foto. Entrá acá, poné tu DNI y tu fecha de nacimiento, y subila: ${linkFotos()}\nSi el jugador es menor de 18, la tiene que mandar su madre, padre o tutor.`
// El admin ve las de todo el club; el entrenador, las de sus equipos.
const porRevisar = () => {
  const mios = new Set(misEq().map((e) => e.id))
  return S.fotos.filter((f) => S.jug.find((j) => j.id == f.id)?.todos.some((e) => mios.has(e)))
}
// Al entrar, el entrenador ve las fotos que esperan su aprobación. Una vez por ingreso,
// y solo durante el primer minuto, para no interrumpir mientras toma lista.
function avisarFotos() {
  if (!U.ingreso || S.fase != 'dentro' || !U.u) return
  if (Date.now() - U.ingreso > 60000) return (U.ingreso = 0)
  if (U.rol != 'ent' || dlg.open || sucio() || !porRevisar().length) return
  U.ingreso = 0
  dRevisar()
}
// Volver a la app después de un rato también cuenta como ingreso.
let oculta = 0
document.addEventListener('visibilitychange', () => {
  if (document.hidden) oculta = Date.now()
  else if (oculta && Date.now() - oculta > 30 * 60000) {
    U.ingreso = Date.now()
    avisarFotos()
  }
})
function dRevisar() {
  const l = porRevisar()
  if (!l.length) {
    cerrar()
    return toast('No quedan fotos para revisar.')
  }
  abrir(
    `<div class="c" id="rv"><h2>${l.length == 1 ? 'Hay 1 foto para aprobar' : `Hay ${l.length} fotos para aprobar`}</h2><p class="mut">Fijate que sea la persona correcta. Hasta que la apruebes, no se ve en las listas.</p>${l
      .map((f) => {
        const j = S.jug.find((x) => x.id == f.id)
        return `<div class="it"><span class="foto xl">${esFoto(f.foto) ? `<img src="${f.foto}" alt="Foto enviada">` : ''}</span><div><b>${esc(nJ(j))}</b><br><span class="mut">${j.todos.map((e) => esc(nE(e))).join(', ')}<br>Autorizó ${esc(f.quien)}, ${fL(f.el)}${j.mini ? '<br>Reemplaza a la foto actual' : ''}</span></div><div class="row"><button class="pri" data-a="aprobar" data-v="${j.id}">Aprobar</button><button class="dan" data-a="rechazar" data-v="${j.id}">Rechazar</button></div></div>`
      })
      .join('')}<div class="row"><button class="lnk" data-a="cerrar">Más tarde</button></div></div>`,
    1,
  )
}

/* ---------- tablero ---------- */
function calc(F) {
  const es = new Set(
      misEq()
        .filter((e) => (!F.e || e.id == F.e) && (!F.r || e.rama == F.r))
        .map((e) => e.id),
    ),
    A = [...F.a]
  const activo = (j) => j.eqs.some((x) => es.has(x.e) && !x.baja),
    js = S.jug.filter(
      (j) => j.eqs.some((x) => es.has(x.e)) && coincide(j, F.q) && (F.s == 'todos' || (F.s == 'act') == activo(j)),
    ),
    ok = new Map(js.map((j) => [j.id, j]))
  const z = () => ({ p: [0, 0], g: [0, 0] }),
    R = {
      es,
      js,
      tot: z(),
      real: 0,
      sus: 0,
      sin: 0,
      sem: new Map(),
      eq: new Map(),
      jug: new Map(js.map((j) => [j.id, { ...z(), pri: '', ult: '' }])),
      ses: [],
    }
  es.forEach((e) => R.eq.set(e, { ...z(), sin: 0 }))
  for (const s of S.ses) {
    if (!es.has(s.e) || s.f < F.d || s.f > F.h || s.f > HOY()) continue
    const a = acts(s).filter((c) => A.includes(c))
    if (!a.length) continue
    R.ses.push(s)
    if (a.some((c) => s[c].e == 'ok')) R.real++
    else if (a.every((c) => s[c].e == 'sus')) R.sus++
    if (a.some((c) => s[c].e == 'sin')) {
      R.sin++
      R.eq.get(s.e).sin++
    }
    const d = D(s.f),
      w = mas(s.f, -((d.getDay() + 6) % 7))
    for (const c of a)
      if (s[c].e == 'ok') {
        if (!R.sem.has(w)) R.sem.set(w, z())
        for (const id in s[c].l)
          if (ok.has(id)) {
            const v = s[c].l[id],
              q = R.jug.get(id)
            if (exento(ok.get(id), s.f, v)) continue
            for (const o of [R.tot, R.sem.get(w), R.eq.get(s.e), q]) {
              o[c][0] += v
              o[c][1]++
            }
            if (v) {
              if (!q.pri || s.f < q.pri) q.pri = s.f
              if (s.f > q.ult) q.ult = s.f
            }
          }
      }
  }
  R.ses.sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h))
  return R
}
function vTab() {
  const F = (U.fil = U.fil || filtro0()),
    adm = U.rol == 'adm',
    E = misEq()
  const sel = (id, t, ops, v) =>
    `<label>${t}<select id="${id}">${ops.map(([k, x]) => `<option value="${k}" ${k == v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`
  return `<div class="row"><h2>Tablero</h2><span class="sp"></span><button class="pri" data-a="exportar">Exportar reporte</button></div>
  <div class="fil">${adm || E.length > 1 ? sel('f-e', 'Equipo', [['', adm ? 'Todos los equipos' : 'Todos mis equipos'], ...E.map((e) => [e.id, nE(e.id)])], F.e) : ''}${
    adm
      ? sel(
          'f-r',
          'Rama',
          [
            ['', 'Ambas'],
            ['F', 'Femenino'],
            ['M', 'Masculino'],
          ],
          F.r,
        )
      : ''
  }<label>Nombre o DNI<input id="f-q" type="search" value="${esc(F.q)}"></label><label>Desde<input id="f-d" type="date" value="${F.d}"></label><label>Hasta<input id="f-h" type="date" value="${F.h}"></label>${sel(
    'f-a',
    'Actividad',
    [
      ['pg', 'Pelota y gimnasio'],
      ['p', 'Solo pelota'],
      ['g', 'Solo gimnasio'],
    ],
    F.a,
  )}${sel(
    'f-s',
    'Jugadores',
    [
      ['act', 'Activos'],
      ['baja', 'Dados de baja'],
      ['todos', 'Todos'],
    ],
    F.s,
  )}</div>
  <div class="row">${[
    [30, 'Últimos 30 días'],
    [90, 'Últimos 90 días'],
    ['temp', 'Toda la temporada'],
  ]
    .map(([n, t]) => `<button data-a="rango" data-v="${n}">${t}</button>`)
    .join('')}</div><div id="res" class="st"></div>`
}
function dibujar() {
  if (M.hayAntes(deFiltro(), U.fil.d)) {
    $('#res').innerHTML = '<p class="mut">Cargando las listas de ese período…</p>'
    return
  }
  const F = U.fil,
    R = calc(F),
    A = [...F.a],
    col = { p: 'var(--pel)', g: 'var(--gim)' }
  const ley = `<div class="ley">${A.map((c) => `<span><i class="${c}" style="background:${col[c]}"></i>${ACT[c]}</span>`).join('')}</div>`
  const E = [...R.eq]
    .map(([e, o]) => ({ e, o, v: pct(o.p[0] + o.g[0], o.p[1] + o.g[1]) }))
    .sort((a, b) => (b.v ?? -1) - (a.v ?? -1))
  const fila = R.js.map((j) => {
    const q = R.jug.get(j.id)
    return {
      j,
      q,
      n: nJ(j),
      dni: j.dni,
      eq: j.eqs
        .filter((x) => R.es.has(x.e))
        .map((x) => nE(x.e))
        .join(', '),
      pp: pct(...q.p),
      pg: pct(...q.g),
      ult: q.ult,
    }
  })
  const [k, s] = U.ord
  fila.sort((a, b) => {
    const x = a[k],
      y = b[k]
    if (x == null || x === '') return 1
    if (y == null || y === '') return -1
    return (typeof x == 'number' ? x - y : String(x).localeCompare(y)) * s
  })
  const cols = [
    ['n', 'Jugador'],
    ['pp', 'Pelota', 'p'],
    ['pg', 'Gimnasio', 'g'],
    ['ult', 'Última'],
    ['dni', 'DNI'],
    ['eq', 'Equipo'],
  ].filter((c) => !c[2] || A.includes(c[2]))
  $('#res').innerHTML =
    `<div class="kpi">${A.map((c) => `<div><b>${pt(pct(...R.tot[c]))}</b><span>asistencia a ${ACT[c].toLowerCase()}</span></div>`).join('')}<div><b>${R.real}</b><span>entrenamientos con lista</span></div><div><b>${R.sus}</b><span>suspendidos</span></div><div><b>${R.sin}</b><span>con lista sin cargar</span></div><div><b>${R.js.length}</b><span>jugadores</span></div></div>
  <section class="st"><h3>Asistencia por semana</h3>${ley}<svg id="lin" role="img" aria-label="Porcentaje de asistencia por semana"></svg></section>
  <section class="st"><h3>Asistencia por equipo</h3>${ley}<div class="eqg">${E.map(
    ({ e, o }) =>
      `<div><div class="row" style="font-size:15px"><b>${esc(nE(e))}</b><span class="sp"></span>${o.sin ? `<span class="tag w">${o.sin} sin cargar</span>` : ''}</div>${A.map(
        (c) => {
          const v = pct(...o[c])
          return `<div class="bar" title="${ACT[c]}: ${o[c][0]} de ${o[c][1]}"><u style="width:${v || 0}%;background:${col[c]}"></u><span class="n">${pt(v)}</span></div>`
        },
      ).join('')}</div>`,
  ).join('')}</div></section>
  <section class="st"><h3>Asistencia por jugador</h3><p class="mut">Tocá un encabezado para ordenar, o un nombre para ver su ficha. Menos de 50% aparece marcado como bajo. Las faltas por lesión no cuentan.</p><div class="scroll"><table><thead><tr>${cols.map(([c, t, n]) => `<th class="${c == 'n' ? 'name' : n ? 'n' : ''}" ${c == k ? `aria-sort="${s > 0 ? 'ascending' : 'descending'}"` : ''}><button data-a="ord" data-v="${c}">${t}${c == k ? (s > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead><tbody>${fila.map((f) => `<tr>${cols.map(([c, , n]) => `<td class="${c == 'n' ? 'name' : n ? 'n' : ''}">${n ? `${f[c] != null && f[c] < 50 ? '<span class="tag w">bajo</span> ' : ''}<b>${pt(f[c])}</b> <span class="mut">${f.q[n][0]}/${f.q[n][1]}</span>` : c == 'ult' ? fL(f.ult) || '–' : c == 'n' ? `<button class="nom" data-a="ficha" data-v="${f.j.id}">${esc(f.n)}</button>` : esc(f[c])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="6">No hay jugadores con esos filtros.</td></tr>`}</tbody></table></div></section>
  <section class="st"><h3>Planilla por fecha</h3>${R.es.size == 1 ? planilla(R, A, ley) : '<p class="mut">Elegí un solo equipo en el filtro para ver la planilla jugador por fecha.</p>'}</section>`
  linea(R, A)
}
function planilla(R, A, ley) {
  const ss = R.ses.slice(-20)
  if (!ss.length) return '<p class="mut">No hay entrenamientos en ese período.</p>'
  const col = { p: 'var(--pel)', g: 'var(--gim)' }
  return `<div class="row">${ley}<span class="ley"><span><i class="cu a"></i>Ausente</span><span>S suspendido</span><span>L lesionado</span><span>? sin cargar</span></span></div><div class="scroll"><table class="pla"><thead><tr><th class="name">Jugador</th>${ss.map((s) => `<th>${DC[D(s.f).getDay()]}<br>${fC(s.f)}</th>`).join('')}</tr></thead><tbody>${R.js
    .slice()
    .sort((a, b) => nJ(a).localeCompare(nJ(b)))
    .map(
      (j) =>
        `<tr><td class="name"><button class="nom" data-a="ficha" data-v="${j.id}">${esc(nJ(j))}</button></td>${ss
          .map(
            (s) =>
              `<td>${acts(s)
                .filter((c) => A.includes(c))
                .map((c) =>
                  s[c].e == 'sus'
                    ? 'S'
                    : s[c].e == 'sin'
                      ? '?'
                      : s[c].l[j.id] == null
                        ? ''
                        : exento(j, s.f, s[c].l[j.id])
                          ? '<i class="cu l">L</i>'
                          : `<i class="cu ${c} ${s[c].l[j.id] ? '' : 'a'}" style="background:${col[c]}" role="img" aria-label="${ACT[c]} ${s[c].l[j.id] ? 'presente' : 'ausente'}"></i>`,
                )
                .join('')}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('')}</tbody></table></div>`
}
let ro = null
function linea(R, A) {
  const el = $('#lin'),
    W = [...R.sem].sort((a, b) => a[0].localeCompare(b[0]))
  if (ro) ro.disconnect()
  const dib = () => {
    const w = el.clientWidth,
      h = 240,
      l = 38,
      r = 62,
      t = 24,
      b = 28
    if (!w) return
    if (!W.length) {
      el.innerHTML = `<text x="0" y="30">No hay listas cargadas en ese período.</text>`
      return
    }
    const X = (i) => (W.length == 1 ? (l + w - r) / 2 : l + (i * (w - l - r)) / (W.length - 1)),
      Y = (v) => t + ((100 - v) * (h - t - b)) / 100,
      col = { p: 'var(--pel)', g: 'var(--gim)' }
    let o = [0, 50, 100]
      .map(
        (v) =>
          `<line x1="${l}" x2="${w - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${v}%</text>`,
      )
      .join('')
    const paso = Math.ceil(W.length / Math.max(2, Math.floor((w - l - r) / 58)))
    o += W.map(([f], i) =>
      (W.length - 1 - i) % paso ? '' : `<text x="${X(i)}" y="${h - 6}" text-anchor="middle">${fC(f)}</text>`,
    ).join('')
    const fin = []
    for (const c of A) {
      const P = W.map(([, z], i) => [X(i), z[c][1] ? Y(pct(...z[c])) : null]).filter((q) => q[1] != null)
      if (!P.length) continue
      o +=
        `<polyline points="${P.map((q) => q.join()).join(' ')}" fill="none" stroke="${col[c]}" stroke-width="2.5" stroke-linejoin="round"/>` +
        P.map(
          (q) => `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="${col[c]}" stroke="var(--bg)" stroke-width="2"/>`,
        ).join('')
      fin.push([c, ...P.at(-1)])
    }
    if (fin.length == 2 && Math.abs(fin[0][2] - fin[1][2]) < 16) {
      const m = (fin[0][2] + fin[1][2]) / 2,
        up = fin[0][2] <= fin[1][2]
      fin[0][2] = m + (up ? -8 : 8)
      fin[1][2] = m + (up ? 8 : -8)
    }
    o +=
      fin
        .map(
          ([c, x, y]) =>
            `<text x="${x + 8}" y="${y + 4}" style="fill:var(--ink)">${c == 'p' ? 'Pelota' : 'Gim.'}</text>`,
        )
        .join('') + `<line id="cz" y1="${t}" y2="${h - b}" stroke="var(--mut)" visibility="hidden"/>`
    el.setAttribute('viewBox', `0 0 ${w} ${h}`)
    el.innerHTML = o
    el.onpointermove = (ev) => {
      const bx = el.getBoundingClientRect(),
        i = Math.max(
          0,
          Math.min(W.length - 1, Math.round((ev.clientX - bx.left - l) / ((w - l - r) / Math.max(1, W.length - 1)))),
        )
      $('#cz').setAttribute('x1', X(i))
      $('#cz').setAttribute('x2', X(i))
      $('#cz').setAttribute('visibility', 'visible')
      let T = $('.tip')
      if (!T) {
        T = document.createElement('div')
        T.className = 'tip'
        document.body.append(T)
      }
      T.innerHTML = `Semana del ${fC(W[i][0])}` + A.map((c) => `<br>${ACT[c]}: ${pt(pct(...W[i][1][c]))}`).join('')
      T.style.left = Math.max(8, Math.min(innerWidth - 170, ev.clientX + 12)) + 'px'
      T.style.top = bx.top + 4 + 'px'
    }
    el.onpointerleave = () => {
      $('.tip')?.remove()
      $('#cz')?.setAttribute('visibility', 'hidden')
    }
  }
  ro = new ResizeObserver(dib)
  ro.observe(el)
  dib()
}

/* ---------- reportes ---------- */
// Un solo reporte: lo que sale lo deciden los filtros del tablero.
function reporte() {
  const F = U.fil,
    R = calc(F),
    A = [...F.a],
    alc =
      R.es.size == 1
        ? nE([...R.es][0])
        : U.rol == 'adm'
          ? F.r
            ? 'Rama ' + RAMA[F.r].toLowerCase()
            : 'Todo el club'
          : 'Mis equipos',
    sub = [
      alc,
      `Del ${fL(F.d)} al ${fL(F.h)}`,
      A.length == 1 ? 'Solo ' + ACT[A[0]].toLowerCase() : 'Pelota y gimnasio',
      { act: 'Jugadores activos', baja: 'Jugadores dados de baja', todos: 'Activos y dados de baja' }[F.s],
      ...(F.q.trim() ? [`Búsqueda: ${F.q.trim()}`] : []),
    ].join('. '),
    pie = `Emitido el ${fL(HOY())}.${PRUEBA ? ' Base de prueba.' : ''}`,
    bajas = F.s != 'act'
  const js = R.js.slice().sort((a, b) => nJ(a).localeCompare(nJ(b)))
  const datos = (j) => {
    const x = j.eqs.filter((y) => R.es.has(y.e))
    const baja = x.every((y) => y.baja)
      ? x
          .map((y) => y.baja)
          .sort()
          .pop()
      : ''
    return {
      q: R.jug.get(j.id),
      quien: [j.dni, j.a, j.n, fL(j.nac), edad(j.nac) ?? '', x.map((y) => nE(y.e)).join(' / ')],
      fechas: [fL(x.map((y) => y.alta).sort()[0]), ...(bajas ? [fL(baja)] : [])],
    }
  }
  const quien = ['DNI', 'Apellido', 'Nombre', 'Nacimiento', 'Edad', 'Equipos'],
    fechas = ['Alta', ...(bajas ? ['Baja'] : [])],
    asis = ['Primera asistencia', 'Última asistencia'],
    d = js.map(datos)
  return {
    R,
    A,
    js,
    sub: `${sub}. ${pie}`,
    filtros: sub,
    tit: 'Reporte de asistencia',
    arch: 'asistencia-' + norm(alc).replace(/[^a-z0-9]+/g, '-'),
    // Excel, CSV y copiar: cada número en su columna, para ordenar y calcular.
    cols: [
      ...quien,
      ...fechas,
      ...A.flatMap((c) => [`${ACT[c]}: presentes`, `${ACT[c]}: listas`, `${ACT[c]}: %`]),
      ...asis,
    ],
    filas: d.map(({ q, quien, fechas }) => [
      ...quien,
      ...fechas,
      ...A.flatMap((c) => [q[c][0], q[c][1], pct(...q[c]) ?? '']),
      fL(q.pri),
      fL(q.ult),
    ]),
    // Vista previa y PDF: lo mismo, más angosto.
    colsV: [...quien, ...fechas, ...A.map((c) => ACT[c]), ...asis],
    filasV: d.map(({ q, quien, fechas }) => [
      ...quien,
      ...fechas,
      ...A.map((c) => (q[c][1] ? `${pt(pct(...q[c]))} (${q[c][0]} de ${q[c][1]})` : '–')),
      fL(q.pri),
      fL(q.ult),
    ]),
  }
}
// Con un solo equipo filtrado, el Excel suma una hoja con el detalle de cada fecha.
function porFecha({ R, A, js }) {
  const cs = R.ses.flatMap((s) =>
    acts(s)
      .filter((c) => A.includes(c))
      .map((c) => ({ s, c })),
  )
  const v = (j, { s, c }) =>
    s[c].e == 'sus'
      ? 'S'
      : s[c].e == 'sin'
        ? '?'
        : s[c].l[j.id] == null
          ? ''
          : s[c].l[j.id]
            ? 'P'
            : exento(j, s.f, 0)
              ? 'J'
              : 'A'
  return {
    cols: ['Apellido', 'Nombre', ...cs.map(({ s, c }) => `${fC(s.f)} ${ACT[c].toLowerCase()}`)],
    filas: js.map((j) => [j.a, j.n, ...cs.map((x) => v(j, x))]),
  }
}
function dExp() {
  const r = reporte(),
    una = r.R.es.size == 1
  abrir(
    `<div class="c" id="exp"><h2>Exportar reporte</h2><p><b>${r.js.length} ${r.js.length == 1 ? 'jugador' : 'jugadores'}.</b> ${esc(r.filtros)}.</p><p class="mut">Sale lo que muestran los filtros del tablero. Para cambiarlo, cerrá y ajustalos.${una ? ' El Excel trae además una hoja con el detalle por fecha.' : ''}</p>
  <div class="scroll"><table><thead><tr>${r.colsV.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${
    r.filasV
      .slice(0, 6)
      .map((f) => `<tr>${f.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`)
      .join('') || `<tr><td colspan="${r.colsV.length}">No hay jugadores con esos filtros.</td></tr>`
  }</tbody></table></div>${r.filas.length > 6 ? `<p class="mut">Vista previa de las primeras 6 filas.</p>` : ''}
  <div class="row"><button class="pri" data-a="bajar" data-v="xlsx">Excel</button><button data-a="bajar" data-v="pdf">PDF</button><button data-a="bajar" data-v="csv">CSV</button><button data-a="copiar">Copiar tabla</button><button class="lnk" data-a="cerrar">Cerrar</button></div></div>`,
    1,
  )
}
const seguro = (v) => (typeof v == 'string' && /^[=+\-@\t]/.test(v) ? "'" + v : v)
async function bajar(t) {
  const r = reporte(),
    n = r.arch + '-' + HOY() + '.' + t
  let data
  if (t == 'csv')
    data = new Blob(
      [
        '\ufeff' +
          [r.cols, ...r.filas]
            .map((f) => f.map((v) => '"' + String(seguro(v)).replace(/"/g, '""') + '"').join(';'))
            .join('\r\n'),
      ],
      { type: 'text/csv' },
    )
  if (t == 'xlsx') {
    const XLSX = await import('xlsx')
    const w = XLSX.utils.book_new()
    const hoja = (nombre, tit, sub, cols, filas) => {
      const h = XLSX.utils.aoa_to_sheet([['Handball Muñiz: ' + tit], [sub], [], cols, ...filas])
      h['!cols'] = cols.map((c, i) => ({
        wch: Math.min(44, Math.max(i ? c.length : 12, ...filas.map((f) => String(f[i]).length)) + 2),
      }))
      h['!autofilter'] = {
        ref: XLSX.utils.encode_range({ s: { r: 3, c: 0 }, e: { r: 3 + filas.length, c: cols.length - 1 } }),
      }
      XLSX.utils.book_append_sheet(w, h, nombre)
    }
    hoja('Asistencia', r.tit.toLowerCase(), r.sub, r.cols, r.filas)
    if (r.R.es.size == 1 && r.R.ses.length) {
      const f = porFecha(r)
      hoja(
        'Por fecha',
        'detalle por fecha',
        r.sub + ' P: presente. A: ausente. J: falta justificada. S: suspendido. ?: sin cargar.',
        f.cols,
        f.filas,
      )
    }
    data = new Blob([XLSX.write(w, { type: 'array', bookType: 'xlsx' })], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
  }
  if (t == 'pdf') {
    const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
    const d = new jsPDF({ orientation: 'landscape', unit: 'mm' })
    d.setFont('helvetica', 'bold')
      .setFontSize(18)
      .text('Handball Muñiz: ' + r.tit.toLowerCase(), 14, 18)
    d.setFont('helvetica', 'normal').setFontSize(10).text(r.sub, 14, 25)
    let y = 34
    d.addImage(ESC, 'PNG', 268, 8, 15, 16)
    const C = { p: [215, 25, 32], g: [26, 26, 26] }
    d.setFontSize(10)
    r.A.forEach((c, i) => {
      d.setFillColor(...C[c]).rect(14 + i * 70, y - 3, 4, 4, 'F')
      d.text(`${ACT[c]}: ${pt(pct(...r.R.tot[c]))} de asistencia`, 20 + i * 70, y)
    })
    y += 7
    // Hasta 14 equipos entran en una columna; con más, van en dos, y con más de 28 sigue en otra hoja.
    const POR = 14,
      equipos = [...r.R.eq],
      dos = equipos.length > POR,
      esc1 = dos ? 0.7 : 1.5,
      y0 = y
    equipos.forEach(([e, o], n) => {
      const k = n % (2 * POR)
      if (n && !k) {
        d.addPage()
        y = 16
      }
      const x = 14 + (k >= POR ? 138 : 0),
        yy = (n < 2 * POR ? y0 : 16) + (k % POR) * 11
      d.text(nE(e), x, yy + 3)
      r.A.forEach((c, i) => {
        const v = pct(...o[c])
        d.setFillColor(...C[c]).rect(x + 46, yy + i * 4 - 0.5, Math.max(0.1, (v || 0) * esc1), 3, 'F')
        d.setFontSize(8)
          .text(pt(v), x + 48 + (v || 0) * esc1, yy + i * 4 + 2)
          .setFontSize(10)
      })
      y = Math.max(y, yy + 11)
    })
    autoTable(d, {
      startY: y + 3,
      head: [r.colsV],
      body: r.filasV,
      styles: { fontSize: 8, cellPadding: 1.4 },
      headStyles: { fillColor: [196, 22, 28] },
    })
    data = d.output('blob')
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = n
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5e3)
  toast('Reporte listo: ' + n)
}

/* ---------- equipos y usuarios ---------- */
function vEqs() {
  const ar = S.todos.filter((e) => e.arch)
  return `<div class="row"><h2>Equipos</h2><span class="sp"></span><button class="pri" data-a="nuevoe">Crear equipo</button></div>${S.equipos.length ? '' : `<div class="nota">Todavía no hay equipos. Creá el primero${PRUEBA ? ', o cargá los datos de ejemplo' : ''}.</div>`}${PRUEBA && !S.jug.some((j) => j.dni.startsWith('991')) ? '<div><button data-a="ejemplo">Cargar datos de ejemplo</button></div>' : ''}<div class="dos">${[
    'F',
    'M',
  ]
    .map(
      (r) =>
        `<section class="${r}"><h3 class="rama">${RAMA[r]}</h3>${
          S.equipos
            .filter((e) => e.rama == r)
            .map((e) => {
              const en = S.usuarios.filter((u) => u.act && u.eqs.includes(e.id))
              return `<div class="it"><div><b>${esc(e.cat)}</b><br><span class="mut">${en.map((u) => esc(nU(u))).join(', ') || 'Sin entrenador asignado'}<br>${plantel(e.id, HOY()).length} jugadores · ${[...new Set(habituales(e.id).map((h) => DC[h.d]))].join(', ') || 'sin días cargados'}</span></div><button data-a="edite" data-v="${e.id}">Editar</button></div>`
            })
            .join('') || '<p class="mut" style="padding:10px 0">Sin equipos.</p>'
        }</section>`,
    )
    .join(
      '',
    )}</div>${ar.length ? `<section><h3 class="nob">Archivados</h3>${ar.map((e) => `<div class="it"><div>${esc(nE(e.id))}</div><button data-a="archivar" data-v="${e.id}">Recuperar</button></div>`).join('')}</section>` : ''}`
}
function dEq(id) {
  const e = id && eq(id)
  abrir(
    `<form data-f="equipo" data-id="${id || ''}"><h2>${e ? 'Editar equipo' : 'Crear equipo'}</h2><label>Categoría<input id="e-c" list="cats" required maxlength="30" placeholder="Mayores C, Cadetes…" value="${esc(e?.cat || '')}"></label><datalist id="cats">${S.cats.map((c) => `<option value="${esc(c)}">`).join('')}</datalist><label>Rama<select id="e-r"><option value="F">Femenino</option><option value="M" ${e?.rama == 'M' ? 'selected' : ''}>Masculino</option></select></label>${
      e
        ? `<div><b>Entrenadores</b>${S.usuarios
            .filter((u) => u.act)
            .map(
              (u) =>
                `<label class="ck"><input type="checkbox" class="en" id="en-${u.id}" value="${u.id}" ${u.eqs.includes(id) ? 'checked' : ''}>${esc(nU(u))}</label>`,
            )
            .join('')}</div>`
        : ''
    }${PIE(e ? 'Guardar' : 'Crear', e ? `<button type="button" class="dan" data-a="archivar" data-v="${id}">Archivar</button>` : '')}</form>`,
  )
}
function vUsu() {
  return `<div class="row"><h2>Usuarios</h2><span class="sp"></span><button class="pri" data-a="editu" data-v="">Crear usuario</button></div><div>${S.usuarios
    .map(
      (u) =>
        `<div class="it"><div><b>${esc(nU(u))}</b> ${u.id == U.u.id ? '<span class="mut">(vos)</span>' : ''}<br><span class="mut" style="overflow-wrap:anywhere">${esc(u.mail)}</span></div><div style="flex:2 1 260px" class="row">${u.act ? '' : '<span class="tag w">Acceso revocado</span>'}${u.cambiar && u.act ? '<span class="tag">Falta que entre y cambie la clave</span>' : ''}${u.adm ? '<span class="tag">Admin</span>' : ''}${
          u.eqs
            .filter(eq)
            .map(
              (e) => `<span class="tag ${eq(e).rama}" style="background:var(--mode);color:#fff">${esc(nE(e))}</span>`,
            )
            .join('') || (u.adm ? '' : '<span class="mut">Sin equipos</span>')
        }</div><div class="row"><button data-a="editu" data-v="${u.id}">Editar</button>${u.id == U.u.id ? '' : `<button class="${u.act ? 'dan' : ''}" data-a="acceso" data-v="${u.id}">${u.act ? 'Revocar acceso' : 'Devolver acceso'}</button>`}</div></div>`,
    )
    .join('')}</div>`
}
function dUsu(id) {
  const u = S.usuarios.find((x) => x.id == id),
    yo = id == U.u.id
  abrir(
    `<form data-f="usuario" data-id="${id || ''}"><h2>${u ? 'Editar usuario' : 'Crear usuario'}</h2><div class="g2"><label>Nombre<input id="u-n" required maxlength="40" value="${esc(u?.n || '')}"></label><label>Apellido<input id="u-a" required maxlength="40" value="${esc(u?.a || '')}"></label></div>${u ? `<p class="mut">${esc(u.mail)}. El mail no se puede cambiar: si hace falta, creá otro usuario y revocá este.</p>` : `<label>Mail<input id="u-m" type="email" required maxlength="80" autocomplete="off"></label>${CLAVE('u-c', 'Contraseña provisoria (mínimo 8 caracteres)', 1)}<p class="mut">Pasásela a la persona. La app se la hace cambiar la primera vez que entra.</p>`}<label class="ck"><input type="checkbox" id="u-adm" ${u?.adm ? 'checked' : ''} ${yo ? 'disabled' : ''}>Es admin: control total del club</label><div><b>Entrena a</b>${S.equipos.length ? `<div class="g2" style="gap:0 12px">${S.equipos.map((e) => `<label class="ck"><input type="checkbox" class="ue" id="ue-${e.id}" value="${e.id}" ${u?.eqs.includes(e.id) ? 'checked' : ''}>${esc(nE(e.id))}</label>`).join('')}</div>` : '<p class="mut">Todavía no hay equipos creados.</p>'}</div>${PIE(u ? 'Guardar' : 'Crear', u && !yo ? `<button type="button" data-a="mailclave" data-v="${id}">Mandar mail para cambiar la clave</button>` : '')}</form>`,
  )
}

/* ---------- acciones ---------- */
const irA = () => {
  U.dr = null
  U.sid = null
}
const A_ = {
  async salir() {
    if (!(await puedeSalir())) return
    if (
      S.pendientes &&
      (await preguntar(
        'Hay listas sin subir',
        'Todavía no llegaron a la base porque falta conexión. Si salís ahora, se pierden.',
        [
          ['', 'Quedarme', 'pri'],
          ['si', 'Salir igual'],
        ],
      )) != 'si'
    )
      return
    M.salir()
  },
  async olvide() {
    const m = $('#l-m').value.trim()
    if (!m) return err('Escribí tu mail y volvé a tocar "Olvidé mi contraseña".')
    try {
      await M.olvide(m)
    } catch (e) {
      if (e.code != 'auth/user-not-found') return err(queja(e))
    }
    toast('Si ese mail tiene cuenta, te llega un correo para cambiar la contraseña. Revisá también el spam.')
  },
  ejemplo() {
    abrir(
      `<form data-f="ejemplo"><h2>Cargar datos de ejemplo</h2><p>Crea 8 equipos, más de 100 jugadores inventados, 16 semanas de listas y 4 usuarios para probar la vista de entrenador.</p>${CLAVE('ej-c', 'Contraseña para esos 4 usuarios (mínimo 8 caracteres)', 1)}<p class="mut">Usá una que no uses en otro lado.</p>${PIE('Cargar')}</form>`,
    )
  },
  async rol(v) {
    if (v == U.rol || !(await puedeSalir())) return
    if (v == 'adm') {
      const t = setTimeout(() => toast('Cargando todos los equipos…'), 400)
      await M.verTodo()
      clearTimeout(t)
    }
    U.rol = v
    U.tab = TABS[v][0][0]
    if (v == 'ent' && !misEq().some((e) => e.id == U.eq)) U.eq = misEq()[0].id
    U.fil = null
    U.q = ''
    irA()
    pintar()
    toast(v == 'adm' ? 'Estás en modo admin: ves todo el club.' : 'Estás en modo entrenador: ' + nE(U.eq) + '.')
  },
  async tab(v) {
    if (v == U.tab || !(await puedeSalir())) return
    U.tab = v
    U.dr = null
    pintar()
    $('nav').scrollIntoView({ block: 'nearest' })
  },
  async elegir() {
    if (!(await puedeSalir())) return
    abrir(
      `<div class="c"><h2>¿Con qué equipo vas a trabajar?</h2>${misEq()
        .map((e) => {
          const n = pend(e.id).filter((s) => enPlazo(s.f)).length
          return `<button class="op ${e.rama}" data-a="equipo" data-v="${e.id}" ${e.id == U.eq ? 'aria-current="true"' : ''}>${esc(nE(e.id))}<small>${n ? n + (n == 1 ? ' lista pendiente' : ' listas pendientes') : 'Listas al día'}</small></button>`
        })
        .join('')}</div>`,
    )
  },
  equipo(v) {
    cerrar()
    U.eq = v
    U.fil = null
    U.q = ''
    irA()
    pintar()
  },
  async mover(v) {
    if (!(await puedeSalir())) return
    let l = sesEq(U.eq),
      i = l.findIndex((s) => s.id == U.sid)
    if (!i && v < 0 && M.hayAntes([U.eq])) {
      if (!(await bajarViejas(mas(M.desdeDe(U.eq), -60), [U.eq]))) return
      l = sesEq(U.eq)
      i = l.findIndex((s) => s.id == U.sid)
    }
    i += +v
    if (l[i]) U.sid = l[i].id
    U.dr = null
    cuerpo()
  },
  async ir(v) {
    cerrar()
    if (!(await puedeSalir())) return
    U.sid = v
    U.dr = null
    cuerpo()
  },
  dia(v) {
    U.sid = v
    U.dr = null
    U.tab = 'lista'
    pintar()
  },
  pendientes() {
    abrir(
      `<div class="c"><h2>Listas pendientes</h2>${pendientes()
        .map(
          (x) =>
            `<button class="op" data-a="ir" data-v="${x.id}"><b>${fD(x.f)}, ${horario(x)}</b><br><span class="mut">${cap(vence(x.f))}</span></button>`,
        )
        .join('')}<div class="row"><button class="lnk" data-a="cerrar">Cerrar</button></div></div>`,
    )
  },
  tk(v, b) {
    const { c, j } = b.dataset,
      d = U.dr[c]
    d.l[j] = d.l[j] ? 0 : 1
    d.t = 1
    b.setAttribute('aria-pressed', !!d.l[j])
    refrescar()
  },
  todos(c) {
    const s = sesActual(),
      js = deLista(s),
      v = cuantos(s, c, js) == 'true' ? 0 : 1
    U.dr[c].t = 1
    // A los lesionados no los marca: se tildan a mano si vinieron.
    js.forEach((j) => (v && lesion(j, s.f)) || (U.dr[c].l[j.id] = v))
    cuerpo()
  },
  guardar() {
    guardarLista()
    cuerpo()
  },
  suspender() {
    const s = sesActual(),
      v = acts(s).filter((c) => s[c].e != 'sus')
    abrir(
      `<form data-f="suspender"><h2>Suspender entrenamiento</h2><p>${esc(nE(s.e))}, ${fD(s.f).toLowerCase()}. No va a contar para el porcentaje de nadie.</p><div class="row">${v.map((c) => `<label class="ck"><input type="checkbox" id="su-${c}" checked>${ACT[c]}</label>`).join('')}</div><label>Motivo (opcional)<input id="su-m" maxlength="60" placeholder="Lluvia, cancha ocupada…"></label>${PIE('Suspender')}</form>`,
    )
  },
  async reactivar(v) {
    const s = sesActual(),
      x = s[v]
    U.dr = null
    await guardarYAvisar(
      M.guardarSesion(s, { [v]: { ...x, e: Object.keys(x.l).length ? 'ok' : 'sin', m: '' } }),
      ACT[v] + ' reactivado.',
    )
  },
  sem(v) {
    U.sem = +v ? mas(U.sem, 7 * v) : L.lunesDe(HOY())
    cuerpo()
    bajarViejas(U.sem)
  },
  usoact(v) {
    U.ua = v
    cuerpo()
  },
  verses(v) {
    U.eq = S.ses.find((s) => s.id == v).e
    U.mes = v.split('|')[1].slice(0, 7)
    A_.dia(v)
  },
  lamina(v) {
    dLamina(v)
  },
  async bajarlam(v, b) {
    b.disabled = true
    try {
      const n = nombreLamina(v)
      descargar(v == 'pdf' ? await L.aPdf(X.lista) : v == 'jpg' ? X.foto : await L.aArchivo(L.apilar(X.lista), v), n)
      toast('Archivo listo: ' + n)
    } catch (e) {
      console.warn(e)
      toast('No se pudo generar el archivo. Probá de nuevo.')
    }
    b.disabled = false
  },
  async compartir() {
    try {
      await navigator.share({ files: [new File([X.foto], nombreLamina('jpg'), { type: 'image/jpeg' })] })
    } catch (e) {
      if (e.name != 'AbortError') toast('No se pudo compartir. Bajá el JPG y mandalo desde la galería.')
    }
  },
  ficha(v) {
    dFicha(v)
  },
  async fper(v) {
    Fi.per = v
    if (v == 'temp') {
      const ids = S.jug.find((j) => j.id == Fi.id).eqs.map((x) => x.e)
      await bajarViejas(M.inicioTemporada(ids), ids)
    }
    if ($('#ficha')) pintarFicha()
  },
  lesion(v) {
    dLesion(v)
  },
  async altalesion(v) {
    const l = Fi.det.lesiones.find((x) => x.id == v),
      j = S.jug.find((x) => x.id == Fi.id)
    if (
      await guardarYAvisar(
        M.guardarLesion(j, v, { ...l, hasta: HOY(), by: nU(U.u) }),
        'Alta registrada con fecha de hoy.',
      )
    )
      await traerDetalle()
  },
  async borrarlesion(v) {
    const j = S.jug.find((x) => x.id == Fi.id)
    if (
      (await preguntar('Borrar lesión', 'Se borra del historial y esas faltas vuelven a contar.', [
        ['si', 'Borrar', 'pri'],
        ['', 'Cancelar'],
      ])) == 'si'
    )
      await guardarYAvisar(M.borrarLesion(j, v), 'Lesión borrada.')
    dFicha(j.id)
  },
  cambiarfoto: dFoto,
  async quitarfoto() {
    const j = S.jug.find((x) => x.id == Fi.id)
    await guardarYAvisar(M.quitarFoto(j), 'Foto quitada.')
    dFicha(j.id)
  },
  linkfotos: dLinkFotos,
  async abrirfotos(v, b) {
    await conBoton(b, async () => {
      if (v) {
        await M.verTodo()
        await M.prepararLinks()
      }
      await M.abrirFotos(!!v)
      S.fotosAbierto = !!v
      dLinkFotos()
    })
  },
  async copiarlink() {
    try {
      await navigator.clipboard.writeText(mensajeFotos())
      toast('Mensaje copiado. Pegalo en el grupo.')
    } catch {
      toast('No se pudo copiar. Copiá el link a mano.')
    }
  },
  async mandarlink() {
    try {
      await navigator.share({ text: mensajeFotos() })
    } catch {}
  },
  revisar: dRevisar,
  async aprobar(v, b) {
    b.disabled = true
    const j = S.jug.find((x) => x.id == v),
      f = S.fotos.find((x) => x.id == v)
    if (await guardarYAvisar(M.ponerFoto(j, f, nU(U.u)), 'Foto aprobada: ' + nJ(j) + '.')) sacarDeRevision(v)
    else b.disabled = false
  },
  async rechazar(v, b) {
    b.disabled = true
    const j = S.jug.find((x) => x.id == v)
    if (await guardarYAvisar(M.rechazarFoto(j), 'Foto rechazada. Puede mandar otra.')) sacarDeRevision(v)
    else b.disabled = false
  },
  async mes(v) {
    const [y, m] = U.mes.split('-').map(Number)
    U.mes = iso(new Date(y, m - 1 + +v, 1)).slice(0, 7)
    cuerpo()
    await bajarViejas(U.mes + '-01', [U.eq])
  },
  especial: dEspecial,
  horarios: dHorarios,
  cerrar,
  borrarses(v) {
    const s = S.ses.find((x) => x.id == v)
    if (U.sid == v) irA()
    guardarYAvisar(M.borrarSesion(s), 'Fecha especial borrada.')
  },
  nuevoj() {
    dJug()
  },
  editj(v) {
    dJug(v)
  },
  baja(v) {
    const j = S.jug.find((x) => x.id == v),
      e = $('#j-e').value,
      x = enEq(j, e),
      b = x.baja ? '' : HOY()
    cerrar()
    guardarYAvisar(
      M.fecharBaja(v, e, b),
      b ? `${nJ(j)} quedó de baja en ${nE(e)}. Se conserva su historial.` : `${nJ(j)} volvió a ${nE(e)}.`,
    )
  },
  async rango(v) {
    U.fil.d = v == 'temp' ? M.inicioTemporada() : mas(HOY(), -v)
    U.fil.h = HOY()
    cuerpo()
    await traer()
  },
  ord(v) {
    U.ord = [v, U.ord[0] == v ? -U.ord[1] : 1]
    const y = scrollY
    dibujar()
    scrollTo(0, y)
  },
  async exportar() {
    if (await traer()) dExp()
  },
  async bajar(v, b) {
    b.disabled = true
    try {
      await bajar(v)
    } catch (e) {
      toast(e?.code == 'declined' ? 'Descarga cancelada.' : 'No se pudo generar el archivo. Probá con "Copiar tabla".')
    }
    b.disabled = false
  },
  async copiar() {
    const r = reporte()
    try {
      await navigator.clipboard.writeText([r.cols, ...r.filas].map((f) => f.map(seguro).join('\t')).join('\n'))
      toast('Tabla copiada. Pegala en Excel o Google Sheets.')
    } catch {
      toast('El navegador no dejó copiar la tabla.')
    }
  },
  nuevoe() {
    dEq()
  },
  edite(v) {
    dEq(v)
  },
  editu(v) {
    dUsu(v)
  },
  acceso(v) {
    const u = S.usuarios.find((x) => x.id == v)
    guardarYAvisar(
      M.editarUsuario(v, { act: !u.act }),
      u.act ? `${nU(u)} ya no puede entrar.` : `${nU(u)} puede entrar otra vez.`,
    )
  },
  async archivar(v) {
    const e = eq(v)
    cerrar()
    if (
      !e.arch &&
      (await preguntar(
        'Archivar ' + nE(v),
        'Deja de aparecer en la app, pero se conserva su historial. Lo podés recuperar cuando quieras.',
        [
          ['si', 'Archivar', 'pri'],
          ['', 'Cancelar'],
        ],
      )) != 'si'
    )
      return
    guardarYAvisar(
      M.editarEquipo(v, { arch: !e.arch }),
      e.arch ? 'Equipo recuperado: ' + nE(v) + '.' : 'Equipo archivado: ' + nE(v) + '.',
    )
  },
  mailclave(v) {
    const u = S.usuarios.find((x) => x.id == v)
    cerrar()
    guardarYAvisar(M.olvide(u.mail), 'Mail enviado a ' + u.mail + '. Que revise también el spam.')
  },
}
// Listas anteriores al último mes. Devuelve false si no se pudieron bajar.
async function bajarViejas(f, ids) {
  if (!M.hayAntes(ids, f)) return true
  try {
    await M.ampliar(f, ids)
    return true
  } catch (e) {
    toast(queja(e))
    return false
  }
}
// Equipos que alcanzan los filtros del tablero.
const deFiltro = () => {
  const F = U.fil
  return misEq()
    .filter((e) => (!F.e || e.id == F.e) && (!F.r || e.rama == F.r))
    .map((e) => e.id)
}
// Con el tramo a medio bajar no se muestran porcentajes: serían incompletos.
const traer = async () => {
  if (!U.fil || !M.hayAntes(deFiltro(), U.fil.d)) return true
  const ok = await bajarViejas(U.fil.d, deFiltro())
  if (!ok) U.fil.d = S.desde
  if (U.tab == 'tab') cuerpo()
  return ok
}
// Bloquea el botón mientras se guarda y muestra el error en el formulario.
async function conBoton(btn, fn) {
  if (btn) btn.disabled = true
  try {
    return await fn()
  } catch (e) {
    err(queja(e))
  } finally {
    if (btn) btn.disabled = false
  }
}
const iguales = () => $('#l-c').value == $('#l-r').value || (err('Las contraseñas no coinciden.'), false)
const sacarDeRevision = (id) => {
  S.fotos = S.fotos.filter((f) => f.id != id)
  if ($('#rv')) dRevisar()
}
const F_ = {
  lesion(form, b) {
    const id = form.dataset.id,
      desde = $('#le-d').value,
      hasta = $('#le-h').value
    if (hasta && hasta < desde) return err('"Hasta" tiene que ser posterior a "Desde".')
    const j = S.jug.find((x) => x.id == Fi.id)
    return conBoton(b, async () => {
      await M.guardarLesion(j, id, { desde, hasta, obs: $('#le-o').value.trim(), by: nU(U.u) })
      toast('Lesión guardada. Las listas de esos días ya están ajustadas.')
      dFicha(j.id)
    })
  },
  foto(form, b) {
    const j = S.jug.find((x) => x.id == Fi.id)
    if (!recorte) return err('Elegí una foto.')
    return conBoton(b, async () => {
      await M.ponerFoto(j, { ...recorte.sacar(), quien: 'Confirmado por ' + nU(U.u) }, nU(U.u))
      toast('Foto guardada.')
      dFicha(j.id)
    })
  },
  entrar(f, b) {
    return conBoton(b, () => M.entrar($('#l-m').value.trim(), $('#l-c').value))
  },
  instalar(f, b) {
    if (iguales())
      return conBoton(b, () =>
        M.instalar({
          n: $('#l-n').value.trim(),
          a: $('#l-a').value.trim(),
          mail: $('#l-m').value.trim().toLowerCase(),
          clave: $('#l-c').value,
        }),
      )
  },
  estrenar(f, b) {
    if (iguales()) return conBoton(b, () => M.estrenarClave($('#l-c').value))
  },
  ejemplo(f, b) {
    return conBoton(b, async () => {
      const { cargarEjemplo } = await import('./ejemplo.js')
      await cargarEjemplo($('#ej-c').value, (t) => err(t))
      cerrar()
      toast('Datos de ejemplo cargados.')
    })
  },
  suspender() {
    const s = sesActual(),
      c = acts(s).filter((x) => $('#su-' + x)?.checked)
    if (!c.length) return err('Elegí al menos una actividad.')
    const n = {},
      m = $('#su-m').value.trim()
    c.forEach((x) => {
      n[x] = { e: 'sus', l: s[x].l, m, by: nU(U.u), at: HOY() }
      U.dr[x].t = 0
    })
    if (!sucio()) U.dr = null
    cerrar()
    guardarYAvisar(
      M.guardarSesion(s, n),
      `${c.map((x) => ACT[x]).join(' y ')} suspendido: ${nE(s.e)}, ${fD(s.f).toLowerCase()}.`,
    )
  },
  especial() {
    const f = $('#x-f').value,
      t = leerTurno('x')
    if (!t) return err('Elegí pelota, gimnasio o ambos.')
    if (typeof t == 'string') return err(`${cap(t)}.`)
    const { p, g, ...hs } = t,
      act = (p ? 'p' : '') + (g ? 'g' : '')
    if (!enPlazo(f)) return err('Como entrenador podés agregar fechas de hasta 15 días atrás.')
    if (S.ses.some((s) => s.e == U.eq && s.f == f && s.h == hs.h))
      return err('Ya hay un entrenamiento ese día a esa hora.')
    U.mes = f.slice(0, 7)
    const tit = $('#x-tit').value.trim()
    cerrar()
    guardarYAvisar(M.crearEspecial(U.eq, { f, ...hs, tit, act }), 'Fecha especial agregada: ' + fD(f) + '.')
  },
  horarios() {
    const n = [],
      de = $('#h-desde').value,
      a = $('#h-hasta').value
    if (a < de) return err('"Hasta" tiene que ser posterior a "Desde".')
    if (dias(de, a) > 400) return err('El período puede ser de hasta un año.')
    for (let d = 0; d < 7; d++) {
      const t = leerTurno('h' + d)
      if (typeof t == 'string') return err(`${cap(DIA[d])}: ${t}.`)
      if (t) n.push({ d, ...t })
    }
    irA()
    cerrar()
    guardarYAvisar(M.guardarHorarios(U.eq, n, de, a), 'Días habituales guardados. El calendario ya está actualizado.')
  },
  jugador(form, btn) {
    const id = form.dataset.id,
      e = $('#j-e').value,
      v = (k) => $('#j-' + k).value.trim(),
      dni = v('dni').replace(/\D/g, '')
    if (dni.length < 7 || dni.length > 9) return err('Revisá el DNI: tiene que tener entre 7 y 9 números.')
    const nac = leerFecha(v('nac')) || ''
    if (v('nac') && !nac) return err('Revisá la fecha de nacimiento. Va con día, mes y año: 25/03/2010.')
    return conBoton(btn, async () => {
      if (!navigator.onLine) throw { mensaje: 'Para cargar o editar jugadores hace falta conexión.' }
      const j = id && S.jug.find((x) => x.id == id),
        r = await M.guardarJugador(
          id,
          e,
          { dni, n: v('n'), a: v('a'), nac, mail: v('mail'), tel: v('tel'), tut: v('tut') },
          { num: v('num'), pos: v('pos'), alta: v('alta'), baja: (j && enEq(j, e)?.baja) || '' },
        )
      toast(
        r.sumado
          ? `${nJ(r.sumado)} ya estaba en el club: se sumó a ${nE(e)}.${r.sumado.nac ? '' : ' Falta su fecha de nacimiento.'}`
          : `${v('a')}, ${v('n')} guardado en ${nE(e)}.`,
      )
      if (btn?.value == 'otro') {
        dJug('', e)
        $('#j-dni').focus()
      } else cerrar()
    })
  },
  equipo(form, b) {
    const id = form.dataset.id,
      c = $('#e-c').value.trim(),
      r = $('#e-r').value
    if (S.equipos.some((e) => norm(e.cat) == norm(c) && e.rama == r && e.id != id)) return err('Ese equipo ya existe.')
    return conBoton(b, async () => {
      if (id) {
        await M.editarEquipo(id, { cat: c, rama: r })
        await M.asignar(
          id,
          $$('.en', form)
            .filter((i) => i.checked)
            .map((i) => i.value),
        )
      } else await M.crearEquipo(c, r)
      cerrar()
      toast(id ? 'Equipo guardado.' : `Equipo creado: ${c} · ${RAMA[r]}. Falta asignarle entrenador y días.`)
    })
  },
  usuario(form, b) {
    const id = form.dataset.id,
      adm = $('#u-adm').checked,
      eqs = $$('.ue', form)
        .filter((i) => i.checked)
        .map((i) => i.value),
      n = $('#u-n').value.trim(),
      a = $('#u-a').value.trim()
    return conBoton(b, async () => {
      if (id) await M.editarUsuario(id, { n, a, adm, eqs })
      else await M.crearUsuario({ n, a, adm, eqs, mail: $('#u-m').value.trim().toLowerCase(), clave: $('#u-c').value })
      cerrar()
      toast('Usuario guardado: ' + n + ' ' + a + '.')
    })
  },
}
document.addEventListener('click', (e) => {
  const r = e.target.closest('[data-r]')
  if (r) {
    const f = resolver
    resolver = null
    cerrar()
    f?.(r.dataset.r)
    return
  }
  const b = e.target.closest('[data-a]')
  if (b && !b.disabled) A_[b.dataset.a](b.dataset.v, b)
  else if (e.target == dlg) cerrar()
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  F_[e.target.dataset.f]?.(e.target, e.submitter)
})
document.addEventListener('input', (e) => {
  const t = e.target
  if (t.id == 'jq') {
    U.q = t.value
    listaJug()
  }
  if (t.id == 'f-q') {
    U.fil.q = t.value
    dibujar()
  }
  if (t.id == 'j-nac') {
    ponerBarras(e)
    $('#j-edad').textContent = pista(leerFecha(t.value))
  }
  if (t.id == 'j-dni') {
    clearTimeout(tD)
    $('#dup').hidden = true
    tD = setTimeout(() => mirarDni(t), 350)
  }
})
let tD
async function mirarDni(t) {
  const f = t.form,
    dni = t.value.replace(/\D/g, ''),
    n = $('#dup')
  if (dni.length < 7 || !f.isConnected) return
  let o = S.jug.find((j) => j.dni == dni)
  if (!o)
    try {
      const x = await M.buscarDni(dni)
      o = x && { ...x, todos: x.eqs }
    } catch {}
  if (!o || o.id == f.dataset.id || !f.isConnected || t.value.replace(/\D/g, '') != dni) return
  n.hidden = false
  if (f.dataset.id) n.textContent = `Ese DNI ya es de ${nJ(o)}.`
  else {
    n.textContent = `Ya está en el club: ${nJ(o)} (${o.todos.map(nE).join(', ')}). Al guardar se suma a este equipo con la misma ficha.`
    $('#j-n').value = o.n
    $('#j-a').value = o.a
  }
}
document.addEventListener('change', (e) => {
  const t = e.target,
    m = { 'f-e': 'e', 'f-r': 'r', 'f-a': 'a', 'f-s': 's', 'f-d': 'd', 'f-h': 'h' }[t.id]
  if (m && (t.value || !'dh'.includes(m))) {
    U.fil[m] = t.value
    if (m == 'e') U.fil.r = ''
    if (m == 'r' && U.fil.e && t.value && eq(U.fil.e).rama != t.value) U.fil.e = ''
    if ('er'.includes(m)) cuerpo()
    else dibujar()
    if ('der'.includes(m)) traer()
  }
  if (t.id == 'jf') {
    U.fj = t.value
    listaJug()
  }
  if (t.id == 'fo' && t.files[0]) {
    recorte = null
    err('')
    const k = recortador($('#fo-r'), t.files[0])
    k.listo.then(
      () => (recorte = k),
      (x) => {
        $('#fo-r').innerHTML = ''
        err(x.mensaje)
      },
    )
  }
  if (t.dataset.cat != null) return tildarCat(t)
  if (t.id == 'la-act') {
    X.act = t.value
    if ($('#la-catsc')) $('#la-catsc').hidden = X.act != 'pg'
    armarLamina()
  }
  if (t.id == 'la-mes') {
    X.mes = t.value
    armarLamina()
  }
  if (t.id == 'la-alc') {
    X.alc = t.value
    $('#la-mesl').hidden = X.alc == 'sem'
    armarLamina()
  }
  if (t.dataset.cambia) dJug(t.dataset.cambia, t.value)
})
addEventListener('beforeunload', (e) => {
  if (sucio()) e.preventDefault()
})

/* ---------- cambios que llegan de la base ---------- */
let firma = ''
function repintar() {
  avisoArriba()
  if (S.fase != 'dentro') {
    U.u = null
    firma = ''
    cerrar()
    return pintar()
  }
  const nuevo = !U.u
  U.u = S.yo
  if (nuevo) {
    U.ingreso = Date.now()
    U.rol = U.u.adm && !S.equipos.some((e) => U.u.eqs.includes(e.id)) ? 'adm' : 'ent'
    U.tab = TABS[U.rol][0][0]
    U.fil = null
    irA()
  }
  if (U.rol == 'adm' && !U.u.adm) {
    U.rol = 'ent'
    U.tab = 'lista'
    irA()
  }
  if (U.rol == 'ent' && U.u.adm && !misEq().length) {
    U.rol = 'adm'
    U.tab = 'tab'
  }
  if (!misEq().some((e) => e.id == U.eq)) {
    U.eq = misEq()[0]?.id || null
    U.fil = null
    irA()
  }
  if (U.fil?.e && !misEq().some((e) => e.id == U.fil.e)) U.fil = null
  const f = [U.rol, U.eq, U.tab, U.u.adm, U.u.eqs, U.u.n, S.todos.map((e) => e.id + e.cat + e.rama + e.arch)].join('|')
  if (f != firma) {
    firma = f
    pintar()
    if (nuevo && U.rol == 'ent' && misEq().length > 1) A_.elegir()
    return
  }
  if (U.tab == 'jug' && $('#lj')) return listaJug()
  if (U.tab == 'tab' && $('#res')) return dibujar()
  const y = scrollY
  cuerpo()
  scrollTo(0, y)
}
if (esPaginaFoto()) paginaFoto(cabecera())
else pintar()
if (!esPaginaFoto())
  M.iniciar(() => {
    if (dlg.open && S.fase == 'dentro') U.atrasada = true
    else {
      repintar()
      // Después de pintar: si hay que elegir equipo, esa pregunta va primero.
      setTimeout(avisarFotos)
    }
  })
