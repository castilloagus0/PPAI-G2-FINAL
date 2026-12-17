# CU 28 Registrar recepción de bolsín: auditoría y plan de implementación

Referencia: `analisis/DiagramaDeClases.puml` (DC), `analisis/DiagramaDeSecuencia.puml` (DS) y
`analisis/MaquinaDeEstados.puml` (ME). Están aprobados y esta tarea no los modifica.
El código se adapta al análisis, y nunca al revés.

---

## Fase 1: Auditoría

### 1.1 Estado general

- El flujo básico funciona de punta a punta y persiste en SQLite. Lo probé con Docker.
- El patrón State ya está aplicado en parte: existen `EstadoBolsin`, `EstadoRemito` y
  `EstadoDocumentacion` con sus estados concretos, y el estado vigente se deriva de `CambioEstado*`.
- Quedan **restos del diseño anterior**: métodos que reciben el estado nuevo por parámetro y se
  saltean el State, conversiones por nombre de estado, el filtro por el texto `"Enviado"` en SQL y
  métodos duplicados. Además, varios mensajes del DS no existen en el código o tienen otra forma.

### 1.2 Diferencias contra el DS (flujo)

| Paso | DS (aprobado) | Código actual | Acción |
|---|---|---|---|
| 1 | `Pantalla → Gestor: registrarRecepcionBolsin()` | OK (`GET /api/registrar-recepcion-bolsin`) | Renombrar endpoint al mensaje |
| 2 | `Gestor → Sesion: getCMUsuarioLog() → Usuario: getCMEmpleado() → Empleado: mostrarCM() → CM: getNombre()` | OK | — |
| 3 | `Gestor → CM: buscarBolsinesEstadoEnviado()`; loop **en la CM**: `Bolsin.getCMDestino()`, `Bolsin.sosEnviado()` → `getCambioEstadoActual()` → loop `sosActual()` → `CambioEstadoBolsin.sosEnviado()` → `EstadoBolsin.esEnviado()` | La CM recibe los bolsines por parámetro. El repositorio **ya filtra por destino y por el nombre "Enviado" en SQL**, así que la regla queda duplicada y fuera del State | La CM recorre **sus** bolsines (asociación `CM 1 ↔ 1..* Bolsin`). El repositorio solo hidrata y no filtra por nombre |
| 4 | `Gestor → Pantalla: mostrarBolsinesEstadoEnviado()` | OK (`Bolsin.mostrarDatos()`) | — |
| 5 | `Pantalla → Gestor: tomarSeleccionBolsin()` | **No existe en el gestor.** El server llama directo a `buscarRemitosAsociadosABolsin(precinto)` | Agregar `tomarSeleccionBolsin(numeroPrecinto)`, que llama a `buscarRemitosAsociadosABolsin()` |
| 6 | `Gestor → Bolsin: buscarDatosRemitos()`; loop: `Remito.getNumero()`; loop detalles: `Remito → Detalle: getDocumentacion()`, `Remito → Documentacion: getAsunto()`, `getTipoDocumentacion()` → `Tipo: getNombre()` | `buscarDatosRemitos → Remito.getDatos → DetalleRemitos.mostrarDocumentacion → Documentacion.getDatos` | Rehacer la cadena con los mensajes del DS |
| 7 | `Gestor → Pantalla: mostrarOpcionesRecepcionBolsin()` | OK | — |
| 8 | `Pantalla → Gestor: tomarSeleccionOpcion()` | **No existe.** El server llama directo a `solicitarConfirmacionOpc(...)` | Agregar `tomarSeleccionOpcion(opcion)`, que llama a `solicitarConfirmacionOpc()` |
| 9 | `Gestor → Gestor: solicitarConfirmacionOpc()` → `Pantalla: confirmarSeleccionOpc()` | OK en esencia | Pasa a ser interno de `tomarSeleccionOpcion` |
| 10 | `Pantalla → Gestor: tomarConfirmacionOpc()` | OK | — |
| 11 | `actualizarEstadoBolsin()` → `obtenerFechaHoraActual()` → `Sesion.conocerEmpleado()` → `Bolsin.recibir(datosRecepcion, fechaHoraActual, responsableCE)` → … | Mismo orden, pero con un parámetro extra `preparar` (commit en dos fases) y `Detalle → Documentacion.actualizarEstadoDoc()` en lugar de `recibir()` | Sacar `preparar`, porque la atomicidad ya la da la transacción de BD. `DetalleRemitos.actualizarEstadoDoc` llama a `Documentacion.recibir(...)` |
| 11 (Doc) | `getCambioEstadoActual` → `*sosActual` → `getEstado` → `EstadoDoc.recibir(datosRecepcion)` → `new` → `setEstado` → `crearCambioEstadoDocumentacion` → `setFechaHoraFin` → `new CambioEstadoDocumentacion(...)` | Despacho genérico por texto `#transitar("recibir", …)` con `estado[evento](datos)` y un token `Symbol` | Escribir cada evento explícito, como en el DS |
| 12 | `Gestor → <<include CU 29>>` → `Pantalla: mostrarEjecucionExitosa()` → `Gestor: finCU()` | OK, con la notificación simulada | — |
| Obs. 1 | Cancelar en cualquier momento | `window.location.reload()` sin pasar por el gestor | La Pantalla avisa al Gestor y se llama a `finCU()` |

### 1.3 Diferencias contra el DC (clases, atributos, métodos)

| Clase | Falta en el código | Sobra o difiere en el código |
|---|---|---|
| **Rol** | **Toda la clase** (`denominacion`) y la asociación `Usuario → 1 Rol` | — |
| **Usuario** | atributos `nombre`, `password`, `rol`; método `conocerRol()` | `nombreUsuario` en lugar de `nombre`; `getEmpleado()` duplica `conocerEmpleado()` |
| **Empleado** | `sosGCMI()` | duplicados `esTuCM`/`esTuCMI`, `getCM`/`getCMI`, `sosCM` |
| **ComisionMedica** | asociación con sus bolsines; `buscarBolsinesEstadoEnviado()` sin parámetros | `#empleados` y `registrarEmpleado()` (navegación CM→Empleado que el DC no tiene); `esCentral` (no está en el DC) |
| **Bolsin** | `#setEstado` y `#crearCambioEstadoBolsin` son protegidos en el DC | `esCMdeOrigen()` (compara el **destino**: nombre engañoso), `getEstadoActualNombre`, `sosActual`, `validarRecepcion` |
| **Remito** | `actualizar()`, `aceptar()` y `remitir()` con semántica State | Esos tres métodos hoy reciben `estadoNuevo` por parámetro y **se saltean el State**. También sobran `obtenerTipoDocumentacion` y `getNumerosDocumentacion` |
| **DetalleRemitos** | atributo **`areaCMCDestino`** (el código usa `areaCMDestino`) | `aceptarDocumentacion(estadoNuevo, …)` se saltea el State; `tieneAreaDestino` |
| **Documentacion** | `actualizarEstado()` | `remitir()` duplica `remitar()`; `actualizarEstadoDoc()` (es de DetalleRemitos); conversiones en el constructor por nombre `"Enviada"`/`"Recibida y Aceptada"` |
| **CambioEstado\*** | — | `new()` como método (en el DC, `new` es el constructor), `getCambioEstAct`, `sosInvalido` (el DC dice `sosInvadido`) |
| **Estado** | `esRecibidoAceptado()` | `esAmbitoBolsin`, `esRecibidoEnCMDestino`, `esRecibidaYAceptada` |
| **EstadoDocumentacion** | `ParaRedirigir.recibir(datosRecepcion)`; `rechazar(datosRecepcion)` | `aceptar()` (no existe en el State del DC); `ParaRedirigir.aceptar/rechazar(correspondeAlArea)` |
| **Gestor** | `tomarSeleccionBolsin()`, `tomarSeleccionOpcion()` | `#datosCMUsuarioLog`, `#confirmacionPendiente` (detalles internos aceptables) |
| **Pantalla** | `opcionCancelar` no tiene uso real | — |

### 1.4 Principios de diseño (GRASP) que no se cumplen

1. **El State queda anulado en algunas rutas.** `Remito.aceptar/actualizar/remitir`,
   `DetalleRemitos.aceptarDocumentacion` y `Documentacion.aceptar` reciben el estado destino desde
   afuera. Así, cualquiera puede forzar una transición que el estado actual no permite.
2. **Se compara el estado por su nombre.** El repositorio filtra con `nombre: "Enviado"` en SQL y
   `Documentacion` convierte nombres de texto en clases. Ambas cosas van contra el motivo del patrón,
   y el checklist del profesor ya lo marca.
3. **Responsabilidad duplicada (Experto).** La regla "bolsín enviado a mi CM" está en el repositorio
   *y* en `ComisionMedica`. Debe quedar solo en el dominio.
4. **Bajo acoplamiento.** El flag `preparar` y los objetos `{ aplicar }` atraviesan Bolsin → Remito →
   Detalle → Documentacion. Los cuatro quedan acoplados a un protocolo de commit que el análisis no
   modela y que no hace falta, porque cada pedido rehidrata el agregado desde la BD y guarda en una
   transacción.
5. **Alta cohesión.** `Bolsin.validarRecepcion` concentra reglas de la pantalla, de la CMC y de
   duplicados. `Documentacion.#transitar` mezcla validación, despacho dinámico y aplicación.
6. **Navegaciones que el DC no tiene.** `ComisionMedica → Empleado` (bidireccional) agrega
   acoplamiento sin uso en el CU.
7. **Controlador.** El gestor no recibe los eventos `tomarSeleccionBolsin` ni
   `tomarSeleccionOpcion`, y es el server el que conoce la secuencia interna del gestor.

### 1.5 Observaciones sobre el análisis (para el agente de análisis; no se tocan acá)

- `Remito --> "1" CambioEstadoRemito`, pero el DS crea `nuevo:CambioEstadoRemito` y recorre
  `*sosActual()`. El código mantiene una colección porque el historial lo necesita.
- `sosInvadido()` parece un error de tipeo de `sosInvalido()`. El código usará el nombre del DC.
- `Empleado.sosGCMI()` no tiene un significado claro y no aparece en el DS.
- La guarda `[CM = CMC]` de la ME necesita saber si la CM es la Central, pero `ComisionMedica` no
  tiene ese atributo en el DC. Solo importa si se implementa A5.
- `Remito.actualizar/aceptar/remitir`, `DetalleRemitos.aceptarDocumentacion` y
  `Documentacion.aceptar/actualizarEstado` no tienen un evento equivalente en `EstadoRemito` ni en
  `EstadoDocumentacion`.

---

## Fase 2: Identificación del patrón State

**Problema.** Bolsín, Remito y Documentación cambian su comportamiento según su estado actual. Por
ejemplo, solo un bolsín *Enviado* se puede recibir, y la documentación tiene 9 estados con eventos
distintos (ME). Sin el patrón, cada operación necesita condicionales sobre el nombre del estado,
repartidos entre gestor, entidades y persistencia. Además, agregar un estado obliga a modificar todas
esas clases.

**Solución.** Cada estado concreto sabe qué eventos acepta y cuál es su estado siguiente, y devuelve
una instancia nueva (`new()` en el DS). El contexto pide la transición a su estado vigente, cierra el
`CambioEstado` actual (`setFechaHoraFin`) y crea uno nuevo con el empleado responsable. Los eventos
no habilitados se rechazan por defecto en la clase abstracta.

| Rol del patrón | Bolsín | Remito | Documentación |
|---|---|---|---|
| Context | `Bolsin` | `Remito` | `Documentacion` |
| State (abstracta, `extends Estado`) | `EstadoBolsin` | `EstadoRemito` | `EstadoDocumentacion` |
| ConcreteState | `EnviadoBolsin`, `RecibidoEnCMDestino` | `EnBolsinEnviadoRemito`, `RecibidoYAceptadoRemito`, `RecibidoYAceptadoParcialRemito` | `Registrada`, `EnRemito`, `EnBolsinSaliente`, `EnBolsinEnviado`, `RecibidaYAceptada`, `RecibidaYRechazada`, `ParaRedirigir`, `NoRecibida`, `DeBaja` |
| Historial | `CambioEstadoBolsin` | `CambioEstadoRemito` | `CambioEstadoDocumentacion` |
| Estado actual | derivado: `getCambioEstadoActual().getEstado()` | ídem | ídem |

Todo esto vive en `clases/`: un archivo por jerarquía (`EstadoBolsin.js`, `EstadoRemito.js`,
`EstadoDocumentacion.js`), como hoy.

---

## Fases de implementación (a partir de la aprobación)

| Fase | Alcance | Resultado verificable |
|---|---|---|
| **3. Entidades** (`clases/`) | `Estado` y las 3 jerarquías State según el DC. `CambioEstado*` sin duplicados. `Documentacion`, `DetalleRemitos`, `Remito` y `Bolsin` con los mensajes del DS paso a paso: sin `preparar`, sin despacho por texto y sin métodos que reciban el estado destino. `ComisionMedica` con sus bolsines. `Empleado`, `Usuario`, **`Rol`** y `Sesion` según el DC | Tests unitarios por contexto |
| **4. Gestor, Pantalla y server** | El gestor con exactamente los métodos del DC (agrega `tomarSeleccionBolsin` y `tomarSeleccionOpcion`). Los endpoints llevan el nombre del mensaje del DS (`registrarRecepcionBolsin`, `tomarSeleccionBolsin`, `tomarSeleccionOpcion`, `tomarConfirmacionOpc`, cancelar). La Pantalla mantiene sus métodos del DC. Se agregan los flujos alternativos | Flujo básico y alternativos en el navegador |
| **5. Persistencia** | Tabla y mapper de `Rol`; `Usuario` con `nombre`, `password` y `rol`. La CM se hidrata con sus bolsines. Se quita el filtro por nombre `"Enviado"`. Los estados de documentación pasan por el Identity Map, igual que los demás. Se actualizan el seed y `db:reset` | La recepción sobrevive al reinicio del contenedor |
| **6. Verificación** | Tests `node --test` (flujo básico, alternativos, persistencia). **Matriz de trazabilidad** de cada clase y mensaje del DC/DS contra el archivo y la línea. Build de Docker | Todos los tests en verde y la matriz completa |

## Decisiones tomadas

1. **Flujos alternativos: A1 y A2** (filtro por número de precinto y por CM de origen sin
   resultados). Las opciones 2 a 4 del paso 7 se muestran, pero quedan deshabilitadas porque son A3,
   A4 y A5, que no se implementan.
2. **Métodos del DC que no participan en el CU 28.** Se implementan todos con su nombre. Si tienen un
   evento en la ME, delegan en el State. Si no lo tienen, lanzan un error explícito: no se inventa la
   transición.
3. **Visibilidad `#` del DC** (`setEstado` y `crearCambioEstado*`): son métodos privados de
   JavaScript (`#setEstado`), lo más cercano a `protected`.

---

## Resultado de la implementación (fases 3 a 6)

### Detalles de implementación (punto de la consigna)

| Ítem | Detalle |
|---|---|
| Lenguaje | JavaScript (Node.js 22 en el servidor y JavaScript sin frameworks en el navegador) |
| Framework | No se usa framework web: el servidor es el módulo `http` de Node.js |
| Tecnología | Web. La pantalla corre en el navegador y el gestor, las entidades y la persistencia en el servidor |
| Base de datos y persistencia | SQLite con el ORM **Sequelize 6**. Los mappers y repositorios separan el dominio de las tablas, y un Identity Map conserva la identidad de los objetos de catálogo |
| Despliegue | Docker (`docker compose up -d --build`). La base vive en el volumen `ppai-data` |

### Cómo se conserva el DS en una aplicación web

- **Pantalla ↔ Gestor** (asociación bidireccional del DC):
  - **Pantalla → Gestor:** `POST /api/gestor/<mensaje>`, donde `<mensaje>` es exactamente el del DS:
    `registrarRecepcionBolsin()`, `tomarSeleccionBolsin(numeroPrecinto)`, `tomarSeleccionOpcion(opcionRecepcion)`
    o `tomarConfirmacionOpc()`.
  - **Gestor → Pantalla:** el gestor llama a `mostrarCMUsuarioLog(nombreCMUsuarioLog)`,
    `mostrarBolsinesEstadoEnviado(datosBolsines)`, `mostrarDatosRemitos(datosRemitos)`,
    `mostrarOpcionesRecepcionBolsin(opcionesRecepcionBolsin)`, `mostrarSolicitudConfirmacion(opcionRecepcion)` y
    `mostrarEjecucionExitosa()` sobre un intermediario del lado del servidor (`server.js`). El navegador las
    ejecuta en el mismo orden sobre `PantallaRegistrarRecepcionBolsin`.
- **Paso 2:** `Sesion.getCMUsuarioLog()` → `Usuario.getCMEmpleado()` → `Empleado.getComisionMedica()`. Devuelve la
  instancia, que el gestor guarda como `cmUsuarioLog`.
- **Paso 3:** `cmUsuarioLog.buscarBolsinesEstadoEnviado()` recorre `bolsinesDestino` → `Bolsin.sosEnviado()` →
  `CambioEstadoBolsin.sosEnviado()` → `EstadoBolsin.esEnviado()`. El repositorio solo carga la colección
  `bolsinesDestino` y no filtra por estado.
- **Paso 4:** `Bolsin.mostrarDatos()` → `getNumeroPrecinto()` y `getCMOrigen().getNombre()`.
- **Pasos 5 y 6:** el gestor busca por precinto entre `bolsinesEstadoEnviado` y guarda la instancia en
  `bolsinSeleccionado`. Esa misma instancia se consulta en el paso 6, se recibe en el paso 11 y se pasa al CU 29.
  La cadena es `buscarDatosRemitos()` → `Remito.getDatos()` → `getNumero()` y, por cada detalle,
  `DetalleRemitos.getDocumentacion()` → `Documentacion.getAsunto()` y `getTipoDocumentacion()` →
  `TipoDocumentacion.getNombre()`.
- **Pasos 8 a 10:** `datosRecepcion = opcionRecepcion`, con el código de la opción, por ejemplo
  `"contenidoIgualAlRegistrado"`. El gestor muestra `mostrarSolicitudConfirmacion(opcionRecepcion)`. El actor
  confirma con `confirmarSeleccionOpc()` y la pantalla envía `tomarConfirmacionOpc()`.
- **Paso 11:** la firma del contexto es `recibir(datosRecepcion, fechaHoraActual, responsableCE)` y la firma del
  estado es `recibir(datosRecepcion)`. El estado solo decide el estado siguiente; el contexto cierra el cambio
  vigente (`setFechaHoraFin`) y agrega el nuevo.
  - Bolsín: `EnviadoBolsin` crea `RecibidoEnCMDestino`.
  - Remito: `EnBolsinEnviadoRemito` crea `RecibidoYAceptadoRemito`.
  - Documentación: `EnBolsinEnviado` crea `RecibidaYAceptada`.

  Todo se guarda en una única transacción.
- **Paso 12:** `<<include>> notificarRecepcionBolsin(bolsinSeleccionado)` (CU 29, simulado), luego
  `mostrarEjecucionExitosa()` y `finCU()`.

### Segunda auditoría global: cambios en el análisis y en el código

**Análisis (`analisis/`)**

- **DS:** cubre el flujo básico completo, pasos 1 a 12, con los roles `cmUsuarioLog` y `bolsinSeleccionado`, los
  parámetros tipados, notas para `datosRecepcion` y para el dato que recibe el CU 29, y el CU 29 antes del mensaje
  de éxito.
- **DC, roles:** `Pantalla <-> Gestor` bidireccional.
  - El gestor tiene los roles `cmUsuarioLog 1`, `bolsinesEstadoEnviado 0..*` y `bolsinSeleccionado 0..1`.
  - La CM y el bolsín se relacionan con los roles `cmOrigen` y `cmDestino`/`bolsinesDestino 0..*`.
  - Se agregaron `Remito ..> Documentacion` y las composiciones `1..*` con historiales, con la multiplicidad en
    el extremo y el mismo criterio en los tres contextos.
  - `CambioEstado*` conoce `estado 1` y `responsableCE 1`, y `/estadoActual` tiene una nota.
  - Se agregaron las dependencias `<<create>>` del paso 11.
- **DC, operaciones:** se quitaron las que el CU no usa y que la ME no define como evento. Se renombraron los
  atributos de la pantalla y se pasaron a privadas `getCambioEstadoActual`, `setEstado` y `crearCambioEstado*`.
  - Quitadas: `asociarRemito`, `crearCMOrigen`, `esTuCMOrigen`, `getNumeroBolsin` y `getCMDestino`.
  - Quitadas: `Remito.actualizar`, `aceptar`, `remitir`, `getAsunto` y `getDocumentacion`.
  - Quitadas: `Documentacion.getDatos`, `getDocumentacion`, `aceptar` y `actualizarEstado`.
  - Quitadas: `DetalleRemitos.aceptarDocumentacion`, `getTipoDocumentacion` y `mostrarDocumentacion`.
  - Quitadas: `Empleado.esTuCMI`, `getCMI`, `mostrarCM`, `getEmail`, `getNombre`, `getLegajo` y `sosGCMI`.
  - Quitadas: `Usuario.conocerRol` y `Sesion.getUsuarioLog`.
  - Quitadas: los setters de `TipoDocumentacion` y de `Estado`, `Estado.esAmbito*` y `esRecibidoAceptado`, y
    `sosInvadido`.
  - Quitadas: `EstadoRemito.esEnviado` y `esRecibidoYAceptado*`.
  - Se quitó la clase `RecibidoYAceptadoParcialRemito`, porque ninguna transición llegaba a ella.
- **ME:** los eventos llevan sus parámetros. La guarda del flujo básico es
  `[documentación recibida = documentación registrada]`.

**Código:** se alineó con lo anterior.
- `cargarBolsinesDestino` carga solo por `destinoId`.
- `datosRecepcion` es el código de la opción, el mismo valor que evalúan las guardas.
- El responsable es una variable local que devuelve `sesion.conocerEmpleado()`, ya no un atributo del gestor.

### Verificación

| Control | Resultado |
|---|---|
| `npm test` (8 tests: transiciones de la ME, flujo básico con persistencia e historiales con un único cambio vigente, validaciones del gestor y filtro por CM) | 8 de 8 en verde |
| `npm run trazabilidad`: control automático DC ↔ código (atributos, operaciones, visibilidad, cantidad y nombre de parámetros) | 32 de 32 clases sin diferencias. Lo único público fuera del DC: `filtrarBolsines` (A1/A2) y `getDatosPersistencia` (persistencia) |
| Control automático DS → receptor (cada mensaje existe en el código y en el DC con los mismos parámetros) | 77 de 77 mensajes |
| Navegador: flujo básico, A1, A2 y consola sin errores | OK |
| Docker: build, healthcheck *healthy* y recepción que sobrevive a recrear el contenedor | OK |

### Pendiente para entregas futuras

- Los flujos A3 a A5 (opciones 2 a 4) se muestran deshabilitados. La ME ya define sus transiciones de
  Documentación, pero el análisis no define salidas para Bolsín ni para Remito en esos casos.
