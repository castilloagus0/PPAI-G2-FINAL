# PPAI G2: CU 28 Registrar recepción de bolsín

Implementación del caso de uso 28 con el patrón **State** (Bolsín, Remito y Documentación).

- **Servidor:** Node.js 22, sin framework web.
- **Pantalla:** JavaScript en el navegador.
- **Persistencia:** SQLite con el ORM Sequelize 6.

El análisis (diagrama de clases, diagrama de secuencia y máquina de estados) está en [`analisis/`](analisis/). La auditoría y las decisiones de diseño están en [`PLAN_CU28.md`](PLAN_CU28.md).

## Requisitos

Elegí una de estas dos opciones:

- **Node.js 22** y npm
- **Docker** con Docker Compose

> **No corras `npm audit fix --force`.** Para "arreglar" las vulnerabilidades baja Sequelize a la versión 3 (de 2017), que es incompatible con el proyecto: el servidor no arranca (`no such column: remito_id`). Las dependencias ya están en versiones sin vulnerabilidades conocidas. Si ya lo corriste, volvé atrás con `git checkout -- package.json package-lock.json`, corré `npm ci` y después `npm run db:reset`.

**No hace falta instalar SQLite.** El motor viene incluido en la dependencia `sqlite3`, que se instala con `npm ci`. La base de datos es un único archivo y se crea sola la primera vez, con datos de ejemplo.

## Opción 1: correr con Node.js

```bash
npm ci          # instala las dependencias (incluido el motor de SQLite)
npm start       # http://localhost:3000
```

Abrí http://localhost:3000 en el navegador.

| Comando | Qué hace |
|---|---|
| `npm start` | Inicia el sistema con el usuario `ebolsines` (CM 01 Villa María) |
| `npm run start:central` | Inicia el sistema con el usuario `ebolsines.central` (Comisión Médica Central) |
| `npm test` | Corre los tests: transiciones del State, flujo básico con persistencia y validaciones |
| `npm run trazabilidad` | Compara el análisis con el código: clases, atributos, operaciones, parámetros y mensajes del DS |
| `npm run db:reset` | Borra la base y la vuelve a crear con los datos iniciales |

Variables de entorno opcionales:

| Variable | Valor por defecto | Para qué sirve |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `USUARIO` | `ebolsines` | Usuario con el que se inicia la sesión. También existe `ebolsines.cordoba` |
| `DB_STORAGE` | `data/ppai.sqlite` | Ruta del archivo de la base |

Ejemplo: `PORT=4000 USUARIO=ebolsines.cordoba npm start`.

## Opción 2: correr con Docker

```bash
docker compose up -d --build     # http://localhost:3000
docker compose logs -f           # ver los logs, incluida la notificación simulada del CU 29
docker compose down              # detener (la base se conserva en el volumen ppai-data)
docker compose down -v           # detener y borrar la base
```

## Dónde está la base de datos

| Cómo lo corrés | Dónde queda el archivo |
|---|---|
| Node.js (`npm start`) | `data/ppai.sqlite`, dentro de la carpeta del proyecto |
| Docker | `/app/data/ppai.sqlite`, dentro del volumen `ppai-data` |

La carpeta `data/` no se sube al repositorio porque está en `.gitignore`.

### Ver el contenido desde el sistema (sin instalar nada)

Con el servidor corriendo, entrá a **http://localhost:3000/datos**, o tocá **Datos guardados** en el menú lateral. La página es de solo lectura.

- **Historiales de estado:** muestra los cambios de estado de bolsines, remitos y documentación, con su fecha de inicio, su fecha de fin y el responsable. La fila resaltada es el cambio vigente. Después de registrar una recepción, tocá **Actualizar** para ver los estados nuevos. Podés filtrar por número de precinto, de remito o de documentación.
- **Todas las tablas:** muestra el contenido completo de cada tabla de la base. Las contraseñas no se muestran.

### Ver el contenido con otros programas

Cualquiera de estas opciones sirve. Ninguna es necesaria para correr el sistema.

- **Visor gráfico simple:** [DB Browser for SQLite](https://sqlitebrowser.org/) (en Ubuntu, `sudo apt install sqlitebrowser`). Abrí `data/ppai.sqlite`; en *Examinar datos* ves cada tabla y en *Ejecutar SQL* corrés consultas.
- **Cliente parecido a MySQL Workbench:** [DBeaver Community](https://dbeaver.io/) (en Ubuntu, `sudo snap install dbeaver-ce`). Creá una conexión nueva de tipo *SQLite* y elegí `data/ppai.sqlite` como archivo. También muestra el diagrama de tablas.
- **Dentro de VS Code:** la extensión *SQLite Viewer*.
- **Consola:** `sudo apt install sqlite3` y después `sqlite3 data/ppai.sqlite`.
- **Base de Docker:** copiala primero a tu máquina con `docker cp ppai-g2:/app/data/ppai.sqlite ./ppai-docker.sqlite`.

Consulta de ejemplo: el historial de estados de cada bolsín.

```sql
SELECT b.numero_precinto, e.nombre AS estado, c.fecha_hora_inicio, c.fecha_hora_fin
FROM cambio_estado_bolsin c
JOIN bolsin b ON b.id = c.bolsin_id
JOIN estado e ON e.id = c.estado_id
ORDER BY b.numero_precinto, c.id;
```

Tablas principales: `bolsin`, `remito`, `detalle_remito`, `documentacion`, `tipo_documentacion`, `comision_medica`, `empleado`, `usuario`, `rol` y `estado`. Hay un historial por contexto: `cambio_estado_bolsin`, `cambio_estado_remito` y `cambio_estado_documentacion`.

## Cómo probar el caso de uso

1. Al abrir la pantalla se muestran la CM del usuario y los bolsines en estado *Enviado* que tienen esa CM como destino.
2. Elegí un bolsín para ver sus remitos y la documentación de cada uno.
3. Marcá **"El contenido del bolsín es igual al registrado"**, tocá **Registrar recepción** y confirmá.
4. El bolsín pasa a *Recibido en CM destino*, sus remitos a *Recibido y Aceptado* y su documentación a *Recibida y Aceptada*. Desaparece del listado.

Flujos alternativos implementados:

- **A1:** filtrar por número de precinto, por ejemplo `ZZ-999`. Si no hay coincidencias, el sistema lo informa.
- **A2:** filtrar por CM de origen, por ejemplo `Mendoza`. Si no hay coincidencias, el sistema lo informa.

Las opciones 2 a 4 (flujos A3–A5) se muestran deshabilitadas porque están fuera del alcance de esta entrega.

Para volver a empezar con todos los bolsines sin recibir, corré `npm run db:reset` o, con Docker, `docker compose down -v`.

## Estructura

```
analisis/      Diagramas PlantUML (clases, secuencia, máquina de estados)
clases/        Entidades del dominio y jerarquías State
gestor/        GestorRegistrarRecepcionBolsin y el punto de inclusión del CU 29
pantalla/      PantallaRegistrarRecepcionBolsin (HTML, CSS y JS del navegador)
persistencia/  Modelos Sequelize, mappers, repositorios y datos iniciales
scripts/       Control de trazabilidad análisis ↔ código
visor/         Página «Datos guardados» (/datos), de solo lectura
test/          Tests con node:test
server.js      Servidor HTTP: comunica la pantalla con el gestor
```
