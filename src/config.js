// Configuración pública de la app web de Firebase (Configuración del proyecto > Tus apps).
// No es secreta: lo que protege los datos son las reglas de firestore.rules.
// Para pasar a otra cuenta de Firebase alcanza con cambiar estos valores.
export const firebaseConfig = {
  apiKey: 'AIzaSyCchTnz24CQkuF86QsKwhrs7wrpimiWSYQ',
  authDomain: 'hm-ensayo-2812.firebaseapp.com',
  projectId: 'hm-ensayo-2812',
  storageBucket: 'hm-ensayo-2812.firebasestorage.app',
  messagingSenderId: '253779490539',
  appId: '1:253779490539:web:f699169d39e89ee432f0ae',
}

// true: muestra el aviso de base de prueba y permite cargar datos de ejemplo.
// En la base definitiva del club tiene que ser false.
export const PRUEBA = true
