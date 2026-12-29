import './estilos.css'
import { firebaseConfig } from './config.js'

if (firebaseConfig) import('./app.js')
else
  document.querySelector('#app').innerHTML =
    '<header><div class="wrap" style="padding-block:34px 38px"><h1>Handball Muñiz</h1><p>Asistencia a entrenamientos</p></div></header><main class="wrap"><h2>Estamos preparando la app</h2><p>Todavía no está lista para usar. Volvé a entrar en un rato.</p></main>'
