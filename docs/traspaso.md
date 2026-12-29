# Traspaso al club

## Etapa 1: Firebase del club (los datos)

Con la cuenta de Google del club abierta en el navegador.

1. [ ] Crear el proyecto de Firebase, sin Analytics ni Gemini. El club acepta los términos.
2. [ ] Authentication: habilitar correo y contraseña. Plantillas en español y nombre público "Asistencia Handball Muñiz".
3. [ ] Firestore: edición Standard, `southamerica-east1 (São Paulo)`, modo producción. **La ubicación no se cambia después.**
4. [ ] Publicar `firestore.rules` y comparar con el archivo.
5. [ ] Registrar la app web y pegar su `firebaseConfig` en `CLUB` (`src/config.js`).
6. [ ] Publicar en el link definitivo.
7. [ ] Abrir el link **enseguida** y crear el primer admin. La contraseña la escribe la persona del club.
8. [ ] Probar: crear equipo, días habituales, un entrenador y un jugador; entrar como entrenador y guardar una lista.
9. [ ] Dar permiso temporal a Diego: Configuración del proyecto > Usuarios y permisos > Editor.
10. [ ] Quitar la cuenta del club del navegador. No guardar la contraseña ni activar la sincronización.

## Etapa 2: primera semana

GitHub y Vercel siguen en las cuentas de Diego, que publica los ajustes. El plan gratis de Vercel solo publica
cambios de un repositorio privado si los hizo el dueño de esa cuenta de Vercel.

## Etapa 3: cierre

1. [ ] El club crea su cuenta de GitHub y, con ella, la de Vercel.
2. [ ] Transferir el repositorio en GitHub (Settings > Transfer). El club lo acepta por mail dentro del día.
3. [ ] Pasar el proyecto de Vercel a la cuenta del club, conservando el link.
4. [ ] Hacer un cambio mínimo desde la cuenta del club y comprobar que se publica.
5. [ ] Sacar a Diego de tres lugares: GitHub (Settings > Collaborators), Firebase (Usuarios y permisos) y la app (Usuarios > Revocar acceso).
6. [ ] Borrar el proyecto de prueba `hm-ensayo-2812` de Firebase y de Vercel, y su base en `src/config.js`.
7. [ ] Confirmar que al menos dos personas del club son admin en la app y que el Gmail del club tiene teléfono y mail de recuperación.
