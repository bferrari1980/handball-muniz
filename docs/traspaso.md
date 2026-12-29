# Traspaso al club

## Hecho el 29/12/2026

- Firebase `handball-muniz`, en la cuenta de Google del club: ingreso con mail y contraseña, Firestore en San Pablo y reglas publicadas.
- La app definitiva usa esa base. El primer admin ya está creado.
- Repositorio y publicación en las cuentas del club.
- Diego tiene permisos temporales para los ajustes de la primera semana.

## Primera semana

El repositorio es **público** solo durante estos días. El plan gratis de Vercel no publica cambios de colaboradores
si el repositorio es privado. No contiene claves ni datos de jugadores.

## Cierre

1. [ ] Pasar el repositorio a privado: GitHub > Settings > General > Change visibility.
2. [ ] Sacar a Diego de tres lugares: GitHub (Settings > Collaborators), Firebase (Configuración del proyecto > Usuarios y permisos) y la app (Usuarios > Revocar acceso, si tiene usuario).
3. [ ] Quitar la app de Claude: GitHub > Settings > Applications > Claude > Configure > Uninstall. Dejar la de Vercel: es la que publica.
4. [ ] Hacer un cambio mínimo desde la cuenta del club y comprobar que Vercel lo publica.
5. [ ] Borrar el proyecto de prueba `hm-ensayo-2812` de Firebase y de Vercel (cuentas de Diego), y su base en `src/config.js`.
6. [ ] Confirmar que al menos dos personas del club son admin en la app y que el Gmail del club tiene teléfono y mail de recuperación.
