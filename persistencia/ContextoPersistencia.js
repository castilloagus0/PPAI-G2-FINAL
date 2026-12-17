/**
 * Estado compartido por los mappers de una misma base de datos.
 *
 * - Identity Map: cada fila de catálogo (comisión, empleado, tipo, usuario, rol)
 *   se materializa una sola vez. Así el dominio puede comparar por identidad,
 *   por ejemplo `bolsin.getCMDestino() === comisionMedica`.
 * - Ids persistidos: el dominio no conoce sus claves primarias. Se guardan aparte,
 *   en un WeakMap, para saber si un objeto se inserta o se actualiza.
 * - Colecciones: las colecciones de asociaciones que carga la persistencia, como
 *   los bolsines de una ComisionMedica.
 * - Registro: si una transacción falla, se olvidan los ids asignados en ella.
 */
class ContextoPersistencia {
  #objetos = new Map();
  #ids = new WeakMap();
  #idsPorClave = new Map();
  #colecciones = new WeakMap();
  #registro = null;

  obtener(tipo, clave, crear) {
    const llave = `${tipo}:${clave}`;
    if (!this.#objetos.has(llave)) this.#objetos.set(llave, crear());
    return this.#objetos.get(llave);
  }

  getId(objeto) {
    return this.#ids.get(objeto);
  }

  setId(objeto, id) {
    if (this.#ids.has(objeto)) return;
    this.#ids.set(objeto, id);
    this.#registro?.push(() => this.#ids.delete(objeto));
  }

  getIdPorClave(tipo, clave) {
    return this.#idsPorClave.get(`${tipo}:${clave}`);
  }

  setIdPorClave(tipo, clave, id) {
    const llave = `${tipo}:${clave}`;
    if (this.#idsPorClave.has(llave)) return;
    this.#idsPorClave.set(llave, id);
    this.#registro?.push(() => this.#idsPorClave.delete(llave));
  }

  registrarColeccion(objeto, coleccion) {
    this.#colecciones.set(objeto, coleccion);
  }

  getColeccion(objeto) {
    return this.#colecciones.get(objeto);
  }

  /** Ejecuta `trabajo` registrando los ids nuevos y, si falla, los descarta. */
  async enRegistro(trabajo) {
    const anterior = this.#registro;
    const registro = [];
    this.#registro = registro;
    try {
      return await trabajo();
    } catch (error) {
      registro.reverse().forEach((deshacer) => deshacer());
      throw error;
    } finally {
      this.#registro = anterior;
    }
  }
}

module.exports = ContextoPersistencia;
