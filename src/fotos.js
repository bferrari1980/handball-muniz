// Fotos: recorte en el dispositivo y página pública /foto para que cada jugador mande la suya.
import * as db from './datos.js'
import { $, esc, norm, HOY } from './util.js'

const LADO = 360
const MINI = 96

// Solo se muestran imágenes JPEG incrustadas: nunca una dirección externa.
export const esFoto = (x) => typeof x === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x)

const primera = (t) =>
  norm(t)
    .replace(/[^a-z ]/g, ' ')
    .trim()
    .split(/\s+/)[0] || ''
// Clave del link: resume DNI + primer apellido + primer nombre. No permite recuperar los datos.
export async function claveFoto(dni, apellido, nombre) {
  const t = `${String(dni).replace(/\D/g, '')}|${primera(apellido)}|${primera(nombre)}`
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
    marco(`<form id="p1" class="puerta"><h2>Mandá tu foto</h2><p class="mut">Es para que tu entrenador te reconozca al tomar lista.</p>
      <label>DNI<input id="p-d" inputmode="numeric" required maxlength="11" autocomplete="off"></label>
      <div class="g2"><label>Nombre<input id="p-n" required maxlength="40" autocomplete="given-name"></label><label>Apellido<input id="p-a" required maxlength="40" autocomplete="family-name"></label></div>
      <p class="dan" id="err" role="alert"></p><button class="pri">Continuar</button></form>`)
    $('#p1').onsubmit = async (e) => {
      e.preventDefault()
      const b = $('.pri', e.target)
      b.disabled = true
      try {
        const conf = await db.leer('config/fotos')
        if (!conf?.abierto) return err('La carga de fotos está cerrada. Consultá con tu entrenador.')
        clave = await claveFoto($('#p-d').value, $('#p-a').value, $('#p-n').value)
        link = await db.leer('fotolink/' + clave)
        if (!link) return err('Los datos no coinciden. Revisalos, o pedile a tu entrenador que se fije cómo te cargó.')
        paso2()
      } catch (x) {
        console.warn(x)
        err('No se pudo verificar. Revisá la conexión y probá de nuevo.')
      } finally {
        b.disabled = false
      }
    }
  }

  const paso2 = () => {
    marco(`<form id="p2" class="puerta"><h2>Elegí la foto</h2><p class="mut">De frente, con buena luz y sin lentes de sol.</p>
      <label class="subir">Sacar o elegir foto<input id="p-f" type="file" accept="image/*"></label><div id="p-r" class="rec"></div>
      <label class="ck"><input type="checkbox" id="p-ok" required><span>Autorizo al club a usar esta foto solo para identificar al jugador al tomar lista. Soy el jugador y tengo 18 años o más, o soy su madre, padre o tutor.</span></label>
      <label>Nombre y apellido de quien autoriza<input id="p-q" required maxlength="80" autocomplete="name"></label>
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
