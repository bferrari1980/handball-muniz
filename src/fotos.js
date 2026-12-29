// Fotos: recorte en el dispositivo y página pública /foto para que cada jugador mande la suya.
import * as db from './datos.js'
import { $, HOY, edad, leerFecha, ponerBarras } from './util.js'

const LADO = 360
const MINI = 96

// Solo se muestran imágenes JPEG incrustadas: nunca una dirección externa.
export const esFoto = (x) => typeof x === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x)

// Clave del link: resume DNI + fecha de nacimiento, sin guardarlos a la vista.
// Sin fecha cargada no hay clave: ese jugador no puede mandar la foto.
export async function claveFoto(dni, nac) {
  if (!nac) return ''
  const t = `${String(dni).replace(/\D/g, '')}|${nac}`
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// Recorte cuadrado: se arrastra para mover y se acerca con la barra.
export function recortador(caja, archivo) {
  caja.innerHTML =
    '<canvas id="rec" width="360" height="360" aria-label="Recorte de la foto"></canvas><label>Acercar<input id="rec-z" type="range" min="1" max="4" step="0.01" value="1"></label><p class="mut">Arrastrá la foto para centrar la cara.</p>'
  const c = $('#rec', caja)
  const x = c.getContext('2d')
  const z = $('#rec-z', caja)
  let img = null
  let cx = 0
  let cy = 0
  const pintar = () => {
    const base = LADO / Math.min(img.naturalWidth, img.naturalHeight)
    const e = base * z.value
    const w = img.naturalWidth * e
    const h = img.naturalHeight * e
    cx = Math.min(0, Math.max(LADO - w, cx))
    cy = Math.min(0, Math.max(LADO - h, cy))
    x.fillStyle = '#fff'
    x.fillRect(0, 0, LADO, LADO)
    x.drawImage(img, cx, cy, w, h)
    return e
  }
  const listo = new Promise((ok, mal) => {
    const i = new Image()
    i.onload = () => {
      URL.revokeObjectURL(i.src)
      img = i
      const e = LADO / Math.min(i.naturalWidth, i.naturalHeight)
      cx = (LADO - i.naturalWidth * e) / 2
      cy = (LADO - i.naturalHeight * e) * 0.3
      pintar()
      ok()
    }
    i.onerror = () => mal({ mensaje: 'No se pudo abrir esa imagen. Probá con una foto JPG o PNG.' })
    i.src = URL.createObjectURL(archivo)
  })
  let antes = 1
  z.oninput = () => {
    const r = z.value / antes
    antes = +z.value
    cx = LADO / 2 - (LADO / 2 - cx) * r
    cy = LADO / 2 - (LADO / 2 - cy) * r
    pintar()
  }
  let ult = null
  c.onpointerdown = (ev) => {
    ult = [ev.clientX, ev.clientY]
    c.setPointerCapture(ev.pointerId)
  }
  c.onpointermove = (ev) => {
    if (!ult || !img) return
    const k = LADO / c.getBoundingClientRect().width
    cx += (ev.clientX - ult[0]) * k
    cy += (ev.clientY - ult[1]) * k
    ult = [ev.clientX, ev.clientY]
    pintar()
  }
  c.onpointerup = c.onpointercancel = () => (ult = null)
  // Al pasar por el canvas se pierden la ubicación y los demás datos ocultos de la foto.
  const sacar = () => {
    if (!img) throw { mensaje: 'Esperá a que cargue la foto.' }
    const m = document.createElement('canvas')
    m.width = m.height = MINI
    const mx = m.getContext('2d')
    mx.imageSmoothingQuality = 'high'
    mx.drawImage(c, 0, 0, MINI, MINI)
    return { foto: c.toDataURL('image/jpeg', 0.82), mini: m.toDataURL('image/jpeg', 0.8) }
  }
  return { listo, sacar }
}

// ---------- página pública ----------
export const esPaginaFoto = () => location.pathname.replace(/\/$/, '') === '/foto' || location.hash === '#foto'

export function paginaFoto(cabecera) {
  const app = $('#app')
  app.className = 'login0'
  document.title = 'Mandá tu foto · Handball Muñiz'
  const marco = (html) => {
    app.innerHTML = `${cabecera}<main class="wrap"><div class="puerta">${html}</div></main>`
  }
  const err = (t) => ($('#err').textContent = t)
  let rec = null
  let link = null
  let clave = ''

  const paso1 = () => {
    marco(`<form id="p1" class="puerta"><h2>Mandá tu foto</h2><p class="mut">Es para que tu entrenador te reconozca al tomar lista. Poné los datos del jugador.</p>
      <label>DNI<input id="p-d" inputmode="numeric" required maxlength="11" autocomplete="off"></label>
      <label>Fecha de nacimiento<input id="p-n" inputmode="numeric" required maxlength="10" placeholder="dd/mm/aaaa" autocomplete="off"></label>
      <p class="dan" id="err" role="alert"></p><button class="pri">Continuar</button></form>`)
    $('#p-n').oninput = ponerBarras
    $('#p1').onsubmit = async (e) => {
      e.preventDefault()
      const nac = leerFecha($('#p-n').value)
      if (!nac) return err('Revisá la fecha de nacimiento. Va con día, mes y año: 25/03/2010.')
      const b = $('.pri', e.target)
      b.disabled = true
      try {
        const conf = await db.leer('config/fotos')
        if (!conf?.abierto) return err('La carga de fotos está cerrada. Consultá con tu entrenador.')
        clave = await claveFoto($('#p-d').value, nac)
        link = await db.leer('fotolink/' + clave)
        if (!link)
          return err(
            'Los datos no coinciden. Revisalos, o pedile a tu entrenador que se fije si tenés bien cargados el DNI y la fecha de nacimiento.',
          )
        paso2(edad(nac) < 18)
      } catch (x) {
        console.warn(x)
        err('No se pudo verificar. Revisá la conexión y probá de nuevo.')
      } finally {
        b.disabled = false
      }
    }
  }

  const paso2 = (menor) => {
    marco(`<form id="p2" class="puerta"><h2>Elegí la foto</h2><p class="mut">De frente, con buena luz y sin lentes de sol.</p>
      <label class="subir">Sacar o elegir foto<input id="p-f" type="file" accept="image/*"></label><div id="p-r" class="rec"></div>
      <label class="ck"><input type="checkbox" id="p-ok" required><span>${menor ? 'Soy la madre, el padre o el tutor del jugador, y autorizo al club a usar esta foto solo para identificarlo al tomar lista.' : 'Soy el jugador y autorizo al club a usar esta foto solo para identificarme al tomar lista.'}</span></label>
      <label>${menor ? 'Nombre y apellido de la madre, padre o tutor' : 'Tu nombre y apellido'}<input id="p-q" required maxlength="80" autocomplete="name"></label>
      <p class="dan" id="err" role="alert"></p><button class="pri" disabled>Enviar foto</button></form>`)
    $('#p-f').onchange = async (e) => {
      if (!e.target.files[0]) return
      err('')
      try {
        rec = recortador($('#p-r'), e.target.files[0])
        await rec.listo
        $('#p2 .pri').disabled = false
      } catch (x) {
        $('#p-r').innerHTML = ''
        err(x.mensaje || 'No se pudo abrir la foto.')
      }
    }
    $('#p2').onsubmit = async (e) => {
      e.preventDefault()
      const b = $('.pri', e.target)
      b.disabled = true
      try {
        const f = rec.sacar()
        const datos = { clave, ...f, quien: $('#p-q').value.trim(), el: HOY() }
        await db.lote(link.eqs.map((q) => ['set', `equipos/${q}/fotos/${link.j}`, datos]))
        marco('<h2>¡Listo!</h2><p>La foto se envió. Se va a ver en la app cuando tu entrenador la apruebe.</p>')
      } catch (x) {
        console.warn(x)
        b.disabled = false
        err(
          x.mensaje ||
            (x.code === 'permission-denied'
              ? 'No se pudo enviar: ya hay una foto tuya esperando aprobación, o la carga se cerró.'
              : 'No se pudo enviar. Revisá la conexión y probá de nuevo.'),
        )
      }
    }
  }
  paso1()
}
