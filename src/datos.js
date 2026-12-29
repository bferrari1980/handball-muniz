// Única puerta a Firebase. El resto de la app no conoce Firestore.
import { initializeApp, deleteApp } from 'firebase/app'
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updatePassword,
  signOut,
} from 'firebase/auth'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  query,
  where,
  writeBatch,
  terminate,
  clearIndexedDbPersistence,
} from 'firebase/firestore'
import { firebaseConfig } from './config.js'

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
auth.languageCode = 'es'
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

export const alCambiarSesion = (fn) => onAuthStateChanged(auth, (u) => fn(u && { uid: u.uid, mail: u.email }))
export const entrar = (mail, clave) => signInWithEmailAndPassword(auth, mail, clave)
export const olvide = (mail) => sendPasswordResetEmail(auth, mail)
export const cambiarClave = (clave) => updatePassword(auth.currentUser, clave)

// Crea la cuenta y queda con la sesión abierta (solo para el primer admin).
export const crearYEntrar = async (mail, clave) => (await createUserWithEmailAndPassword(auth, mail, clave)).user.uid

// Crea la cuenta de otra persona sin cerrar la sesión del admin.
export async function crearCuenta(mail, clave) {
  const aux = initializeApp(firebaseConfig, 'alta-' + Date.now())
  try {
    const otra = getAuth(aux)
    const { user } = await createUserWithEmailAndPassword(otra, mail, clave)
    await signOut(otra)
    return user.uid
  } finally {
    await deleteApp(aux)
  }
}

export async function salir() {
  await signOut(auth)
  // Borra la copia local: el teléfono puede ser prestado.
  try {
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch (e) {
    console.warn('No se pudo borrar la copia local', e.code)
  }
  location.reload()
}

export const leer = async (ruta) => {
  const d = await getDoc(doc(db, ruta))
  return d.exists() ? { ...d.data(), id: d.id } : null
}
const filas = (s) => s.docs.map((d) => ({ ...d.data(), id: d.id }))
export const listar = async (ruta) => filas(await getDocs(collection(db, ruta)))
// Un tramo de fechas, una sola vez. Sin conexión falla: no muestra un historial incompleto.
export const tramo = async (ruta, desde, hasta) =>
  filas(await getDocsFromServer(query(collection(db, ruta), where('f', '>=', desde), where('f', '<', hasta))))
export const escucharDoc = (ruta, fn, error) =>
  onSnapshot(
    doc(db, ruta),
    (d) => (d.exists() || !d.metadata.fromCache) && fn(d.exists() ? { ...d.data(), id: d.id } : null),
    error,
  )
export const escuchar = (ruta, desde, fn, error) =>
  onSnapshot(
    desde ? query(collection(db, ruta), where('f', '>=', desde)) : collection(db, ruta),
    (s) => fn(filas(s)),
    error,
  )
// Avisa si lo que se ve viene de la base (true) o solo de la copia guardada en el dispositivo.
export const escucharConexion = (ruta, fn) =>
  onSnapshot(
    doc(db, ruta),
    { includeMetadataChanges: true },
    (d) => fn(!d.metadata.fromCache),
    () => fn(false),
  )

// Todas las escrituras pasan por acá: o entran todas, o ninguna.
// ops: ['set', ruta, datos] | ['campos', ruta, datos] | ['borrar', ruta]
export function lote(ops) {
  const b = writeBatch(db)
  for (const [op, ruta, datos] of ops) {
    const r = doc(db, ruta)
    if (op === 'set') b.set(r, datos)
    if (op === 'campos') b.set(r, datos, { mergeFields: Object.keys(datos) })
    if (op === 'borrar') b.delete(r)
  }
  return b.commit()
}
export const nuevoId = () => doc(collection(db, 'x')).id
