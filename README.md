# Asistencia Handball Muñiz

App web para tomar asistencia a entrenamientos (pelota y gimnasio), con usuarios admin y entrenadores.

- **App:** HTML, CSS y JavaScript con [Vite](https://vite.dev). No tiene servidor propio.
- **Datos y login:** Firebase (Firestore y Authentication), plan gratis.
- **Publicación:** Vercel. Cada cambio en la rama `main` se publica solo.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `src/config.js` | A qué proyecto de Firebase se conecta cada link: el del club o el de prueba |
| `src/inicio.js` | Arranque: si el link todavía no tiene base, muestra un aviso |
| `firestore.rules` | Permisos: quién puede leer y escribir cada cosa |
| `src/datos.js` | Conexión con Firebase |
| `src/modelo.js` | Estructura de la base y operaciones |
| `src/app.js` | Pantallas |
| `src/fotos.js` | Recorte de fotos y página pública `/foto` |
| `src/laminas.js` | Láminas para exportar: calendario del mes y uso de cancha (PDF, PNG y JPG) |
| `src/ejemplo.js` | Datos inventados, solo para la base de prueba |
| `docs/bosquejo.md` | Bosquejo funcional original. Algunas decisiones técnicas cambiaron: vale lo que dice este archivo |

## Pasar a otra cuenta de Firebase

1. En [console.firebase.google.com](https://console.firebase.google.com), con la cuenta nueva, crear un proyecto. Analytics y Gemini no hacen falta.
2. **Authentication > Comenzar > Correo electrónico/contraseña:** habilitar.
3. **Firestore > Crear base de datos:** edición Standard, ubicación `southamerica-east1 (São Paulo)`, modo producción. La ubicación no se puede cambiar después.
4. **Firestore > Reglas:** pegar todo `firestore.rules` y publicar.
5. **Configuración del proyecto > Tus apps > Web:** registrar la app y pegar los valores de `firebaseConfig` en `CLUB`, dentro de `src/config.js`.
6. No hace falta apagar el modo prueba: solo queda prendido en los links que dicen "ensayo".
7. Subir el cambio a `main` y esperar a que Vercel lo publique.
8. Abrir la app **enseguida** y crear el primer admin. Esa pantalla aparece una sola vez, y la completa quien entre primero.

No hay claves secretas: los valores de `src/config.js` son públicos por diseño. Lo que protege los datos son las reglas.

La secuencia completa del traspaso, con los permisos temporales, está en `docs/traspaso.md`.

## Uso habitual

- **Usuario nuevo:** lo crea un admin con una contraseña provisoria. La app se la hace cambiar al entrar.
- **Contraseña olvidada:** "Olvidé mi contraseña" en el ingreso, o "Mandar mail para cambiar la clave" en Usuarios.
- **Alguien se va del club:** Usuarios > Revocar acceso. El corte es inmediato.
- **Temporada nueva:** en Calendario > Editar días habituales, poner las fechas nuevas de cada equipo.

## Horarios y cancha

En Calendario > Editar días habituales, pelota y gimnasio tienen cada uno su inicio y su fin. La sección Cancha del admin muestra todos los equipos por semana:

- **Cancha** o **Gimnasio** solos: grilla de media hora, con los días libres señalados. En cancha avisa si dos equipos se superponen.
- **Cancha y gimnasio**: por categoría, con día y hora de cada actividad. Se pueden elegir una o varias categorías.

Lo mismo se elige al exportar en PDF, PNG o JPG.

## Fotos

1. En Jugadores > Pedir fotos, un admin abre la carga y copia el mensaje con el link `/foto`.
2. Cada jugador (o su madre, padre o tutor) pone DNI y fecha de nacimiento. Si coinciden con la ficha, sube la foto y deja su autorización.
3. La foto queda pendiente. Cuando el entrenador de ese equipo entra a la app, le salta un aviso para aprobarla o rechazarla. Si lo deja para más tarde, sigue en Jugadores y vuelve a saltar en el próximo ingreso. Recién aprobada se ve en las listas. El admin también puede aprobar, desde Jugadores.
4. Al terminar, conviene cerrar la carga.

El link solo dice si los datos coinciden: no muestra datos de nadie. A quien le falte la fecha de nacimiento en la ficha no lo deja entrar: la ventana de Pedir fotos dice quiénes son. Las fotos se guardan achicadas dentro de Firestore, porque Firebase Storage pide un plan pago.

## Lesiones

Se cargan desde la ficha del jugador. Entre esas fechas las faltas no bajan el porcentaje, y el gimnasio suma si va. Son **datos de salud**: solo los ven los admin y los entrenadores de ese jugador, y no salen en los reportes. En la hoja "Por fecha" del Excel, que sale cuando se filtra un solo equipo, figuran como "J" (falta justificada), sin detalle.

La Ley 25.326 protege especialmente estos datos: el club tiene que pedir el consentimiento por escrito, de los padres si es menor.

## Copias de seguridad

El plan gratis de Firebase no las incluye. Mientras no haya una copia automática, conviene bajar el Excel de toda la temporada una vez por mes desde Tablero > Exportar reporte.

## Desarrollo

```bash
npm install
npm run dev      # usa la base de prueba
npm run falso    # compila en /tmp/falso con una base en memoria, sin Firebase
npm run build
```

La librería `xlsx` tiene avisos de seguridad que afectan a la **lectura** de archivos. La app solo la usa para escribir.
