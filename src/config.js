// A qué base de Firebase se conecta la app. Estos valores son públicos por diseño
// (Configuración del proyecto > Tus apps): lo que protege los datos son las reglas.

// Base de prueba, con datos inventados. La usan los links que dicen "ensayo" y la compu de desarrollo.
const ENSAYO = {
  apiKey: 'AIzaSyCchTnz24CQkuF86QsKwhrs7wrpimiWSYQ',
  authDomain: 'hm-ensayo-2812.firebaseapp.com',
  projectId: 'hm-ensayo-2812',
  storageBucket: 'hm-ensayo-2812.firebasestorage.app',
  messagingSenderId: '253779490539',
  appId: '1:253779490539:web:f699169d39e89ee432f0ae',
}

// Base del club, con datos reales.
const CLUB = {
  apiKey: 'AIzaSyBH_zdAA52Qj_mLtGpAcgwf7OEz1TmC-PE',
  authDomain: 'handball-muniz.firebaseapp.com',
  projectId: 'handball-muniz',
  storageBucket: 'handball-muniz.firebasestorage.app',
  messagingSenderId: '989090896760',
  appId: '1:989090896760:web:0ac96b8a96087a9c8b468d',
}

// PRUEBA muestra el aviso de base de prueba y permite cargar datos de ejemplo.
// El link definitivo nunca usa la base de prueba: sin la del club, no se conecta a ninguna.
export const elegir = (host, club) => {
  const prueba = /ensayo|^localhost$|^127\.0\.0\.1$/.test(host)
  return { firebaseConfig: prueba ? ENSAYO : club, PRUEBA: prueba }
}
export const { firebaseConfig, PRUEBA } = elegir(location.hostname, CLUB)
