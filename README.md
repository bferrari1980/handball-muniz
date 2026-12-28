# Asistencia Handball Muñiz

App web para tomar asistencia a entrenamientos (pelota y gimnasio), con usuarios admin y entrenadores.

- **App:** HTML, CSS y JavaScript con [Vite](https://vite.dev). No tiene servidor propio.
- **Datos y login:** Firebase (Firestore y Authentication), plan gratis.
- **Publicación:** Vercel. Cada cambio en la rama `main` se publica solo.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `src/config.js` | A qué proyecto de Firebase se conecta |
| `firestore.rules` | Permisos: quién puede leer y escribir cada cosa |
| `src/datos.js` | Conexión con Firebase |
| `src/modelo.js` | Estructura de la base y operaciones |
| `src/app.js` | Pantallas |
| `src/laminas.js` | Láminas para exportar: calendario del mes y uso de cancha (PDF, PNG y JPG) |
| `src/ejemplo.js` | Datos inventados, solo para la base de prueba |
| `docs/bosquejo.md` | Bosquejo funcional original. Algunas decisiones técnicas cambiaron: vale lo que dice este archivo |

## Pasar a otra cuenta de Firebase

1. En [console.firebase.google.com](https://console.firebase.google.com), con la cuenta nueva, crear un proyecto. Analytics y Gemini no hacen falta.
2. **Authentication > Comenzar > Correo electrónico/contraseña:** habilitar.
3. **Firestore > Crear base de datos:** edición Standard, ubicación `southamerica-east1 (São Paulo)`, modo producción. La ubicación no se puede cambiar después.
4. **Firestore > Reglas:** pegar todo `firestore.rules` y publicar.
5. **Configuración del proyecto > Tus apps > Web:** registrar la app y copiar los valores de `firebaseConfig` a `src/config.js`.
6. En `src/config.js`, poner `PRUEBA = false`.
7. Subir el cambio a `main` y esperar a que Vercel lo publique.
8. Abrir la app **enseguida** y crear el primer admin. Esa pantalla aparece una sola vez, y la completa quien entre primero.

No hay claves secretas: los valores de `src/config.js` son públicos por diseño. Lo que protege los datos son las reglas.

## Uso habitual

- **Usuario nuevo:** lo crea un admin con una contraseña provisoria. La app se la hace cambiar al entrar.
- **Contraseña olvidada:** "Olvidé mi contraseña" en el ingreso, o "Mandar mail para cambiar la clave" en Usuarios.
- **Alguien se va del club:** Usuarios > Revocar acceso. El corte es inmediato.
- **Temporada nueva:** en Calendario > Editar días habituales, poner las fechas nuevas de cada equipo.

## Copias de seguridad

El plan gratis de Firebase no las incluye. Mientras no haya una copia automática, conviene bajar el Excel de toda la temporada una vez por mes desde Tablero > Exportar reporte.

## Desarrollo

```bash
npm install
npm run dev      # usa la base configurada en src/config.js
npm run falso    # compila en /tmp/falso con una base en memoria, sin Firebase
npm run build
```

La librería `xlsx` tiene avisos de seguridad que afectan a la **lectura** de archivos. La app solo la usa para escribir.
