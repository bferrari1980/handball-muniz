# Asistencia Handball Muñiz: bosquejo del proyecto

Webapp para tomar asistencia a entrenamientos de Handball Muñiz, en ramas femenina y masculina, con reportes para la administración.

- **Estado:** bosquejo previo al desarrollo, con una demo navegable de datos inventados para que la apruebe el admin
- **Fecha:** 28/12/2026
- **Uso:** herramienta interna del club, sin fines comerciales. Reemplaza lo que hoy se lleva en Google Sheets
- **Convención:** lo marcado con 💡 es una propuesta agregada, no un pedido original. Se puede aceptar, cambiar o sacar.

**Decisiones ya tomadas**

| Tema | Decisión |
|---|---|
| Base de datos y login | Firebase |
| Hosting | Vercel |
| Jugador en dos equipos | Permitido, con una sola ficha |
| Lista "sin cargar" | Distinta de "ausente" |
| Correcciones del entrenador | Hasta 15 días para atrás. Después, solo el admin |
| Mail y teléfono del jugador | Opcionales |
| Identidad | Escudo del club. Rojo, negro y blanco |
| Dispositivos | Celular, tablet y computadora, con todas las funciones en los tres |
| Datos iniciales | Se arranca de cero, con carga manual. No se importa nada del Google Sheets |

---

## 1. Objetivo

1. Que cada entrenador tome lista desde el celular en menos de un minuto.
2. Que el admin vea el presentismo de todo el club y de cada equipo.
3. Que la administración pueda cotejar quién entrena contra quién tiene cuota y seguro al día.

**Fuera de alcance por ahora:** cobro de cuotas, gestión de seguros, partidos y estadísticas, acceso de jugadores o familias.

---

## 2. Usuarios y roles

No hay registro público. La pantalla inicial es solo el login, y las cuentas las crea un admin.

Los roles **no son excluyentes**. Una persona puede ser admin, entrenador o ambos, y un entrenador puede tener varios equipos. Por eso "admin" es un permiso del usuario, y "entrenador" surge de tener equipos asignados.

| Acción | Admin | Entrenador |
|---|:---:|:---:|
| Crear usuarios, dar roles, revocar acceso | ✅ | ❌ |
| Crear y editar equipos, asignar entrenadores | ✅ | ❌ |
| Cargar días habituales de entrenamiento | ✅ | ❌ |
| Agregar fechas especiales | ✅ | Solo sus equipos, hasta 15 días atrás |
| Suspender un entrenamiento | ✅ | Solo sus equipos, hasta 15 días atrás |
| Alta, edición y baja de jugadores | ✅ | Solo sus equipos |
| Tomar y corregir asistencia | ✅ Sin límite de fecha | Solo sus equipos, hasta 15 días atrás |
| Dashboard y exportación | Todo el club | Solo sus equipos |
| Ver historial de cambios 💡 | ✅ | ❌ |

**Reglas**

- Puede haber varios admin, pero el sistema no permite quitar o desactivar al último. 💡
- Revocar acceso desactiva al usuario y no lo borra, así se conserva quién cargó cada lista. El corte es inmediato aunque tenga la sesión abierta.
- Un equipo puede tener más de un entrenador (por ejemplo, técnico y preparador físico).
- El admin crea la cuenta con una contraseña provisoria, y el sistema obliga a cambiarla en el primer ingreso. 💡

---

## 3. Equipos

Un equipo es la combinación de **categoría + rama + temporada**.

- Ejemplos: `Mayores A · Femenino · 2027`, `Mayores B · Masculino · 2027`, `Juniors · Femenino · 2027`
- La lista de categorías la edita el admin, no está fija en el código.
- Ambas ramas funcionan exactamente igual.
- 💡 **Cierre de temporada:** se crea la nueva copiando equipos y eligiendo qué jugadores pasan. La anterior queda como consulta.

---

## 4. Jugadores

| Campo | Obligatorio | Notas |
|---|:---:|---|
| Nombre | Sí | |
| Apellido | Sí | |
| DNI | Sí | Único en todo el club. Se guarda como texto, sin puntos |
| Mail | No | Serviría a futuro para mandarle su resumen de asistencia |
| Teléfono | No | |
| Número de camiseta | No | Es por equipo: puede ser distinto en cada uno |
| Puesto | No | Lista: arquero/a, extremo, lateral, central, pivote. Es por equipo |
| Contacto de madre, padre o tutor 💡 | No | Para categorías con menores |

**Reglas**

- **Un jugador puede estar en más de un equipo** (un junior que sube a mayores). Es una sola ficha con varios equipos, y no se carga dos veces.
- Si un entrenador carga un DNI que ya existe, el sistema avisa y ofrece sumarlo al equipo en vez de duplicarlo.
- 💡 El alta tiene un botón **"Guardar y cargar otro"**, para armar el plantel completo de corrido.
- Una baja no borra: se registra la fecha y se conserva el historial. El jugador deja de aparecer en las listas nuevas.
- Se guarda la fecha de alta en cada equipo. A quien entró en julio no se le cuentan como faltas los entrenamientos de marzo.

---

## 5. Calendario de entrenamientos

**El admin carga los días habituales:** equipo, días de la semana, horario, si hay pelota, gimnasio o ambos, y el rango de fechas. El sistema genera el calendario completo.

Ejemplo: `Mayores A Femenino · martes y jueves 20:30 · Pelota + Gimnasio · 01/03 al 30/11`

**El entrenador agrega fechas especiales** en sus equipos: entrenamiento fuera de día, jornada especial, doble turno, concentración. Quedan identificadas como "especial", con un título libre.

**Reglas**

- Cada fecha tiene una o dos **actividades**: Pelota y Gimnasio. Cada una lleva su propia lista.
- El entrenador puede suspender una fecha habitual, pero no borrarla. Las especiales que creó sí las puede borrar, si todavía no tienen lista cargada. 💡
- El admin puede cargar feriados o recesos que afecten a todos los equipos de una vez. 💡
- Si el admin cambia los días habituales a mitad de año, solo se modifican las fechas futuras sin lista cargada. 💡

---

## 6. Toma de asistencia

Es la pantalla más usada, sobre todo desde el celular.

```
┌──────────────────────────────────┐
│ ENTRENADOR ▾                     │
│ MAYORES A · FEMENINO           ▾ │  ← siempre visible, con color
├──────────────────────────────────┤
│ ◀   Martes 16/03 · 20:30       ▶ │
│                                  │
│ [Todos presentes]  [Desmarcar]   │
│ [Suspender entrenamiento]        │
│                                  │
│ Jugadora             Pelota  Gim │
│ 1   Apellido, Nombre   [✓]   [✓] │
│ 7   Apellido, Nombre   [✓]   [ ] │
│ 10  Apellido, Nombre   [ ]   [ ] │
│                                  │
│ Presentes: Pelota 2/3 · Gim 1/3  │
│ [        GUARDAR LISTA         ] │
└──────────────────────────────────┘
```

**Acciones masivas**

- Marcar o desmarcar a todos, en Pelota, en Gimnasio o en ambos. Después se corrige a mano a los que hagan falta.
- **Suspender:** marca la actividad completa como suspendida, con motivo opcional (lluvia, cancha ocupada). Se puede suspender solo Pelota o solo Gimnasio, y se puede revertir.

**Estados de cada lista**

| Estado | Significado | ¿Cuenta para el porcentaje? |
|---|---|:---:|
| Sin cargar | Nadie tomó lista todavía | No |
| Cargada | Tildado = presente, sin tildar = ausente | Sí |
| Suspendida | No se entrenó | No |

> **Importante:** "sin cargar" y "ausente" no son lo mismo. Si se mezclan, un entrenador que olvidó tomar lista le pone falta a todo el equipo.

> **Día suspendido:** lo recomendado es usar "Suspender" y no "Todos presentes". Marcar presentes en un día sin entrenamiento infla el presentismo que después se coteja con cuotas y seguros. Las dos opciones quedan disponibles.

**Límite de 15 días**

- El entrenador puede cargar, corregir, suspender o revertir una lista hasta 15 días después del entrenamiento, con el día 15 incluido.
- Desde el día 16 la ve en solo lectura, con el aviso *"Fuera de plazo: pedile el cambio a un admin"*.
- El límite alcanza también a las listas que nunca se cargaron y a las fechas especiales. Si no, se podría crear una fecha vieja para esquivarlo.
- El admin puede modificar cualquier fecha.
- La fecha de un entrenamiento con lista cargada solo la cambia el admin. 💡

**Otros detalles** 💡

- Aviso de "listas pendientes" al entrar, con los días que quedan para cargarlas: *"Jueves 04/03 sin cargar, vence en 3 días"*.
- El admin ve qué listas vencieron sin cargar, por equipo.
- Si se corta la señal en el gimnasio, lo tildado no se pierde y se puede reintentar.
- Se registra quién cargó o modificó cada lista, y cuándo.

---

## 7. Cambio de equipo y de rol

El riesgo principal es tomar lista en el equipo equivocado. Para evitarlo:

1. **Encabezado fijo** en todas las pantallas, con rol activo, equipo y rama en letra grande.
2. **Color por modo**, con la paleta del club y siempre acompañado de texto:

   | Modo | Encabezado |
   |---|---|
   | Entrenador, rama femenina | Rojo |
   | Entrenador, rama masculina | Negro |
   | Admin | Blanco |

3. **Selector de vista** `Admin | Entrenador`, visible solo para quien tiene ambos roles.
4. **Selector de equipo** con los equipos propios. Quien tiene uno solo entra directo.
5. Si hay cambios sin guardar, avisa antes de cambiar de equipo.
6. La confirmación al guardar nombra el equipo: *"Lista guardada: Mayores A Femenino, martes 16/03"*.
7. El equipo va en la dirección de la página, así dos pestañas abiertas no se pisan.

---

## 8. Dashboard

El mismo tablero para ambos roles. El admin ve todo el club y el entrenador solo sus equipos.

**Filtros:** equipo, rama, categoría, nombre o apellido, DNI, rango de fechas, actividad (Pelota, Gimnasio o ambas), jugadores activos o dados de baja.

**Indicadores**

- Porcentaje de asistencia global, por equipo y por jugador, con Pelota y Gimnasio separados
- Entrenamientos realizados, suspendidos y sin cargar
- Jugadores activos

**Gráficos**

- Evolución de la asistencia por semana o mes
- Comparación entre equipos (solo admin, o entrenador con varios equipos)
- Pelota contra Gimnasio

**Tablas**

- Ranking de asistencia por jugador
- Grilla jugador × fecha, como la planilla en papel
- Alerta de jugadores con baja asistencia o varias faltas seguidas 💡

**Cómo se calcula el porcentaje**

```
asistencia % = presentes / listas cargadas mientras el jugador estaba en el equipo
```

No cuentan las suspendidas, las sin cargar ni las fechas anteriores al alta o posteriores a la baja. El cálculo se hace en una única función compartida, para que el dashboard y los reportes den siempre igual.

---

## 9. Reportes y exportación

Todo reporte respeta los filtros activos y muestra arriba el período, los equipos y la fecha de emisión.

| Formato | Uso |
|---|---|
| Excel (.xlsx) | Tablas filtradas para la administración |
| CSV | Importar en otros sistemas |
| PDF | Informe con gráficos y tablas para imprimir o mandar |
| PNG | Un gráfico suelto 💡 |

**Reporte clave: cotejo con cuotas y seguros**

Una fila por persona, sin repetir a quien está en dos equipos:

`DNI · Apellido · Nombre · Equipos · Fecha de alta · Fecha de baja · Primera asistencia del período · Última asistencia · Presentes Pelota · Presentes Gimnasio · % Asistencia`

El **DNI** es la clave para cruzar con cualquier otro sistema.

**A futuro: resumen por mail al jugador**

- Mail mensual o a pedido, con su historial y porcentaje de Pelota y Gimnasio.
- Solo a quien tenga mail cargado. En menores, al mail de madre, padre o tutor.
- Requiere un servicio de envío aparte y una forma de darse de baja.

**A futuro, cuando se conozca el sistema de la administración**

- Plantillas de exportación con las columnas y el formato que use ese sistema.
- Importar su padrón (DNI, cuota, seguro) y mostrar el cruce directo: *"entrenó este mes y no tiene seguro vigente"*.

---

## 10. Tecnología

| Parte | Elección | Notas |
|---|---|---|
| Frontend | React + Vite + TypeScript | App liviana |
| Estilos | Tailwind | Rápido para interfaz de celular |
| Base de datos | **Firebase Firestore** | Región San Pablo (`southamerica-east1`). No se puede cambiar después de crearla |
| Login | **Firebase Auth**, mail y contraseña | Incluye el mail de recuperación de contraseña |
| Permisos | Firestore Security Rules | Los valida la base, no solo la pantalla |
| Operaciones de admin | Funciones en Vercel con Firebase Admin SDK | Crear usuarios y revocar acceso. La clave de servicio queda en variables de entorno, nunca en el navegador |
| Hosting | **Vercel** | Deploy automático desde GitHub, dirección `*.vercel.app`, dominio propio cuando haga falta |
| Gráficos | Recharts | |
| Exportación | Librerías de Excel y PDF en el navegador | Se eligen al desarrollar |

### Costos y límites (consultado el 28/12/2026, revisar al arrancar)

**Firebase, plan gratis (Spark)**

- 1 GB de datos, 50.000 lecturas y 20.000 escrituras **por día**.
- **Las copias de seguridad administradas exigen el plan pago por uso (Blaze).** Alternativa gratis: una tarea semanal que lea la base y guarde una copia en Drive o en un repositorio **privado**.

**Vercel, plan gratis (Hobby)**

- Es para uso personal y no comercial. El proyecto no se monetiza. Si algún día se cobra por la app o se suma cobro de cuotas, hay que revisar el plan.

### Cómo no gastar lecturas de más

En Firestore se cuenta cada documento leído. Si cada tilde fuera un documento, abrir el dashboard del club costaría decenas de miles de lecturas.

Por eso **cada entrenamiento es un solo documento con toda su lista adentro**. Estimación con 20 equipos, 2 entrenamientos por semana y 40 semanas:

| Consulta | Lecturas aproximadas |
|---|---:|
| Tomar una lista | Menos de 50 |
| Dashboard de un equipo, temporada completa | 80 |
| Dashboard de todo el club, último mes | 160 |
| Dashboard de todo el club, temporada completa | 1.600 |

Además, el dashboard abre por defecto en los últimos 30 días y usa la caché del navegador.

---

## 11. Modelo de datos (Firestore)

```
usuarios/{uid}
categorias/{categoriaId}
temporadas/{temporadaId}
jugadores/{jugadorId}                  ficha única del club
indice_dni/{dni}                       evita DNI repetidos
equipos/{equipoId}                     ej.: 2027_mayores-a_F
  ├─ plantel/{jugadorId}               jugadores de ese equipo
  ├─ horarios/{horarioId}              días habituales
  └─ entrenamientos/{entrenamientoId}  fecha + listas
auditoria/{id}
```

| Documento | Campos principales |
|---|---|
| `usuarios` | nombre, apellido, mail, esAdmin, activo, equipos (lista de ids), debeCambiarClave |
| `categorias` | nombre, orden |
| `temporadas` | nombre, desde, hasta, cerrada |
| `jugadores` | dni, nombre, apellido, mail, telefono, contactoTutor, equipos |
| `indice_dni` | jugadorId |
| `equipos` | temporadaId, categoriaId, rama (`F`/`M`), nombre, activo |
| `plantel` | copia de los datos del jugador, camiseta, puesto, fechaAlta, fechaBaja |
| `horarios` | diaSemana, hora, pelota, gimnasio, desde, hasta |
| `entrenamientos` | equipoId, fecha, hora, tipo (`habitual`/`especial`), titulo, creadoPor, pelota, gimnasio |
| `auditoria` | usuarioId, accion, documento, detalle, fecha |

**Ejemplo de entrenamiento**

```json
{
  "equipoId": "2027_mayores-a_F",
  "fecha": "2027-03-16 (timestamp, 00:00 de Buenos Aires)",
  "hora": "20:30",
  "tipo": "habitual",
  "pelota": {
    "estado": "cargada",
    "lista": { "jug_01": true, "jug_07": true, "jug_10": false },
    "cargadaPor": "uid_entrenador",
    "cargadaEl": "2027-03-16 20:41"
  },
  "gimnasio": { "estado": "suspendida", "motivo": "Sala ocupada" }
}
```

**Por qué así**

- La lista guarda a todos los jugadores que integraban el equipo ese día, presentes y ausentes. Quien no figura no suma falta, y eso resuelve las altas a mitad de año.
- Pelota y Gimnasio se guardan por separado. Si el técnico y el preparador físico cargan a la vez, no se pisan.
- El plantel está dentro de cada equipo, así el permiso del entrenador se resuelve por equipo.
- Los datos del jugador quedan copiados en cada equipo que integra. Se editan mediante una función del servidor, que actualiza la ficha y todas las copias juntas.
- El alta también pasa por el servidor: busca el DNI y, si existe, ofrece sumar a esa persona al equipo.

**Base de las reglas de seguridad**

```
function usuario() {
  return get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data;
}
function activo()          { return request.auth != null && usuario().activo == true; }
function esAdmin()         { return activo() && usuario().esAdmin == true; }
function entrena(equipoId) { return activo() && equipoId in usuario().equipos; }

// Vale hasta el final del día 15. Usa la hora del servidor, no la del celular.
function enPlazo(fecha)    { return request.time < fecha + duration.value(16, 'd'); }
```

Para modificar una lista: `esAdmin()`, o bien `entrena(equipoId)` y `enPlazo(fecha)` sin cambiar la fecha.

---

## 12. Seguridad y datos personales

- Los permisos se aplican en la base con Security Rules: un entrenador no puede leer ni modificar otro equipo aunque manipule la app.
- Cada consulta verifica que el usuario siga activo.
- Hay DNI y contactos, y probablemente **menores de edad**. En Argentina aplica la Ley 25.326 de Protección de Datos Personales. Conviene que el club confirme cómo pide el consentimiento, sobre todo a madres, padres o tutores.
- Pedir solo los datos necesarios. No cargar información médica en esta app.
- Los reportes exportados salen del control del sistema: queda registrado quién exportó y cuándo. 💡

---

## 13. Pantallas

**Comunes:** login · cambio de contraseña · selector de vista y equipo

**Entrenador:** inicio (próximo entrenamiento y listas pendientes) · tomar asistencia · calendario · jugadores · dashboard y reportes

**Admin:** dashboard general · usuarios y roles · equipos y entrenadores · jugadores de todo el club · horarios y calendario · temporadas y categorías · reportes · historial de cambios

---

### Diseño adaptable a cada dispositivo

Toda la app, no solo la toma de lista, se tiene que usar igual de bien en cualquier pantalla.

| Dispositivo | Ancho | Cómo se acomoda |
|---|---|---|
| Celular | hasta 600 px | Una columna, botones grandes, "Guardar" siempre a mano |
| Tablet vertical | 601 a 899 px | Una columna más amplia, casillas de asistencia más grandes |
| Tablet horizontal y computadora | desde 900 px | Fecha y acciones a la izquierda, lista a la derecha |

- Nada se corta ni obliga a mover la página de costado. Solo las tablas anchas se desplazan dentro de su recuadro, con el nombre siempre visible.
- Botones y casillas de al menos 44 px, para usarlos con el dedo.
- Las mismas funciones en todos los dispositivos, con modo claro y oscuro.

### Identidad visual

- Escudo del club en la pantalla de ingreso, en el encabezado y en los reportes PDF.
- Colores principales: rojo `#C4161C`, negro `#171717` y blanco. Son aproximados al escudo: si el club tiene los códigos oficiales, se reemplazan.
- En listas y gráficos, Pelota va en rojo y Gimnasio en negro. En la planilla además cambia la forma: círculo para Pelota y cuadrado para Gimnasio.
- El amarillo queda reservado para avisos (listas pendientes, asistencia baja).
- Conviene conseguir el escudo en alta resolución o vectorial. El actual mide 174 × 180 px. 💡

---

## 14. Etapas

**Etapa 1. Lo mínimo para usarlo**
- [ ] Login, usuarios, roles y asignación de equipos
- [ ] Equipos, categorías y temporada
- [ ] Alta, edición y baja de jugadores
- [ ] Horarios habituales y fechas especiales
- [ ] Toma de asistencia con acciones masivas y suspensión
- [ ] Límite de 15 días para entrenadores
- [ ] Security Rules probadas con el emulador de Firebase
- [ ] Backup automático

**Etapa 2. Dashboard y reportes**
- [ ] Indicadores, filtros y gráficos
- [ ] Exportación a Excel, CSV y PDF
- [ ] Reporte de cotejo con cuotas y seguros

**Etapa 3. Mejoras**
- [ ] Instalable en el celular y tolerante a cortes de señal
- [ ] Alertas de baja asistencia
- [ ] Historial de cambios visible
- [ ] Cierre y apertura de temporada

**Etapa 4. Integración**
- [ ] Formatos del sistema de la administración
- [ ] Importar padrón de cuotas y seguros, y cruzarlo por DNI
- [ ] Resumen de asistencia por mail al jugador
- [ ] Dominio propio

**Puesta en marcha, con la base vacía**

1. El admin crea la temporada, las categorías y los equipos.
2. El admin crea los usuarios y asigna los equipos a cada entrenador.
3. El admin carga los días habituales de cada equipo.
4. Cada entrenador carga a mano sus jugadores.
5. Se empieza a tomar lista. El Google Sheets queda como archivo de consulta.

💡 Antes de abrirlo a todo el club, probar la etapa 1 durante 2 o 3 semanas con dos equipos, uno de cada rama.

---

## 15. Pruebas que tiene que pasar

- [ ] Un entrenador no puede ver ni editar un equipo ajeno, ni cambiando la dirección a mano
- [ ] Un usuario revocado pierde el acceso en el momento, aun con la sesión abierta
- [ ] Un usuario admin y entrenador distingue siempre en qué vista está
- [ ] Un entrenador con dos equipos no puede guardar una lista en el equivocado sin que se le avise
- [ ] Un entrenador puede corregir una lista de hace 15 días y no una de hace 16, aun cambiando la fecha del celular
- [ ] Un entrenador no puede crear una fecha especial de hace más de 15 días
- [ ] Un admin puede corregir una lista de cualquier fecha
- [ ] Dos personas cargan Pelota y Gimnasio a la vez y no se pierde nada
- [ ] Un DNI repetido no genera dos fichas
- [ ] Un jugador en dos equipos aparece una sola vez en el reporte de cotejo
- [ ] Un entrenamiento suspendido o sin cargar no baja el porcentaje de nadie
- [ ] Un jugador dado de alta a mitad de año no arrastra faltas anteriores
- [ ] Todas las pantallas se usan sin cortes en celular, tablet (vertical y horizontal) y computadora
- [ ] El dashboard y el Excel dan los mismos números con los mismos filtros

---

## 16. Preguntas abiertas

| # | Pregunta | Mientras tanto se asume |
|---|---|---|
| 1 | ¿Hace falta "ausente con aviso" o "lesionado", además de presente y ausente? | No, solo presente y ausente |
| 2 | ¿El presentismo que mira la administración es Pelota, Gimnasio o ambos? | Ambos, por separado |
| 3 | ¿La administración va a tener usuario propio de solo lectura? | No, recibe los archivos exportados |
| 4 | ¿Qué sistema usa la administración y qué puede importar? | Desconocido: Excel y CSV genéricos |
| 5 | ¿Cuántos equipos, jugadores y entrenadores son? | Hasta 20 equipos y 400 jugadores |
| 6 | ¿Dónde se guarda la copia de seguridad semanal? | En una carpeta de Drive del club |
