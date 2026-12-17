const http = require("http");
const fs = require("fs");
const path = require("path");
const GestorRegistrarRecepcionBolsin = require("./gestor/GestorRegistrarRecepcionBolsin");
const Sesion = require("./clases/Sesion");
const { crearPersistencia } = require("./persistencia");

const PORT = process.env.PORT || 3000;
// Usuario logueado: «ebolsines» (CM Villa María), «ebolsines.central» o «ebolsines.cordoba».
const NOMBRE_USUARIO = process.env.USUARIO || "ebolsines";

/** Mensajes Pantalla -> Gestor del DS que la pantalla puede enviar. */
const MENSAJES_AL_GESTOR = ["registrarRecepcionBolsin", "tomarSeleccionBolsin", "tomarSeleccionOpcion", "tomarConfirmacionOpc"];

/**
 * Intermediario del lado del servidor de PantallaRegistrarRecepcionBolsin.
 * El gestor le envía los mensajes Gestor -> Pantalla del DS. El intermediario
 * los registra y se los devuelve al navegador, que los ejecuta sobre la pantalla real.
 */
class PantallaRegistrarRecepcionBolsinRemota {
  #mensajes = [];

  mostrarCMUsuarioLog(...argumentos) { this.#registrar("mostrarCMUsuarioLog", argumentos); }
  mostrarBolsinesEstadoEnviado(...argumentos) { this.#registrar("mostrarBolsinesEstadoEnviado", argumentos); }
  mostrarDatosRemitos(...argumentos) { this.#registrar("mostrarDatosRemitos", argumentos); }
  mostrarOpcionesRecepcionBolsin(...argumentos) { this.#registrar("mostrarOpcionesRecepcionBolsin", argumentos); }
  mostrarSolicitudConfirmacion(...argumentos) { this.#registrar("mostrarSolicitudConfirmacion", argumentos); }
  mostrarEjecucionExitosa(...argumentos) { this.#registrar("mostrarEjecucionExitosa", argumentos); }

  /** Devuelve los mensajes registrados y vacía el buffer. */
  vaciar() {
    return this.#mensajes.splice(0);
  }

  #registrar(mensaje, argumentos) {
    this.#mensajes.push({ mensaje, argumentos: structuredClone(argumentos) });
  }
}

let gestor;
let visorDatos;
const pantallaRemota = new PantallaRegistrarRecepcionBolsinRemota();
// El gestor tiene estado (un solo encargado logueado): los pedidos se atienden de a uno.
let cola = Promise.resolve();
const enCola = (trabajo) => {
  const resultado = cola.then(trabajo, trabajo);
  cola = resultado.catch(() => {});
  return resultado;
};

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "GET" && url.pathname === "/") {
      return servirArchivo(res, path.join(__dirname, "pantalla", "index.html"));
    }
    if (req.method === "GET" && url.pathname.startsWith("/pantalla/")) {
      return servirArchivo(res, path.join(__dirname, url.pathname));
    }
    // Visor de datos guardados (solo lectura, fuera del CU 28).
    if (req.method === "GET" && url.pathname === "/datos") {
      return servirArchivo(res, path.join(__dirname, "visor", "index.html"));
    }
    if (req.method === "GET" && url.pathname.startsWith("/visor/")) {
      return servirArchivo(res, path.join(__dirname, url.pathname));
    }
    if (req.method === "GET" && url.pathname === "/api/datos") {
      return enviarJson(res, 200, await enCola(async () => ({
        historiales: await visorDatos.historiales(),
        tablas: await visorDatos.tablas(),
      })));
    }

    const mensaje = url.pathname.match(/^\/api\/gestor\/([A-Za-z]+)$/)?.[1];
    if (req.method === "POST" && MENSAJES_AL_GESTOR.includes(mensaje)) {
      const { argumentos = [] } = await leerCuerpo(req);
      if (!Array.isArray(argumentos)) return enviarJson(res, 400, { error: "Los argumentos deben ser una lista." });
      return enviarJson(res, 200, await enCola(async () => {
        pantallaRemota.vaciar();
        try {
          await gestor[mensaje](...argumentos);
          return { mensajes: pantallaRemota.vaciar() };
        } catch (error) {
          pantallaRemota.vaciar();
          return { error: error.message };
        }
      }));
    }

    return enviarJson(res, 404, { error: "Recurso no encontrado" });
  } catch (error) {
    return enviarJson(res, 500, { error: error.message });
  }
});

async function iniciar() {
  const persistencia = crearPersistencia();
  await persistencia.inicializar();
  visorDatos = persistencia.visorDatos;
  const usuario = await persistencia.repositorios.usuarios.buscarPorNombre(NOMBRE_USUARIO);
  if (!usuario) throw new Error(`No existe el usuario «${NOMBRE_USUARIO}».`);
  gestor = new GestorRegistrarRecepcionBolsin(
    pantallaRemota,
    new Sesion(new Date().toISOString(), usuario),
    persistencia.repositorios.bolsines
  );
  server.listen(PORT, () => {
    console.log(`Servidor iniciado en http://localhost:${PORT} (usuario: ${NOMBRE_USUARIO})`);
    console.log(`Datos guardados: http://localhost:${PORT}/datos`);
  });
}

iniciar().catch((error) => {
  console.error("No se pudo iniciar el servidor:", error);
  process.exit(1);
});

function servirArchivo(res, rutaArchivo) {
  const rutaNormalizada = path.normalize(rutaArchivo);
  const raices = ["pantalla", "visor"].map((carpeta) => path.join(__dirname, carpeta) + path.sep);
  if (!raices.some((raiz) => rutaNormalizada.startsWith(raiz))) {
    return enviarJson(res, 403, { error: "Acceso no permitido" });
  }
  fs.readFile(rutaNormalizada, (error, contenido) => {
    if (error) return enviarJson(res, 404, { error: "Archivo no encontrado" });
    res.writeHead(200, { "Content-Type": contentTypes[path.extname(rutaNormalizada)] || "text/plain; charset=utf-8" });
    res.end(contenido);
  });
}

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    let datos = "";
    req.on("data", (chunk) => {
      datos += chunk;
      if (datos.length > 1e5) req.destroy(new Error("Cuerpo demasiado grande"));
    });
    req.on("end", () => {
      try {
        resolve(datos ? JSON.parse(datos) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function enviarJson(res, estado, datos) {
  res.writeHead(estado, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(datos));
}
