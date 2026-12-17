const ComisionMedica = require("../../clases/ComisionMedica");

class ComisionMedicaMapper {
  #modelo;
  #ctx;

  constructor(modelos, ctx) {
    this.#modelo = modelos.ComisionMedica;
    this.#ctx = ctx;
  }

  /**
   * Cada CM se materializa una sola vez, con su colección bolsinesDestino vacía.
   * La colección la completa BolsinRepositorio.cargarBolsinesDestino().
   */
  aDominio(fila) {
    const comision = this.#ctx.obtener("ComisionMedica", fila.codigo, () => {
      const bolsinesDestino = [];
      const nueva = new ComisionMedica(fila.codigo, fila.direccion, fila.email, fila.nombre, fila.telefono, bolsinesDestino);
      this.#ctx.registrarColeccion(nueva, bolsinesDestino);
      return nueva;
    });
    this.#ctx.setId(comision, fila.id);
    return comision;
  }

  async guardar(comision, transaction) {
    const idConocido = this.#ctx.getId(comision);
    if (idConocido) return idConocido;
    const { codigo, ...datos } = comision.getDatosPersistencia();
    const [fila] = await this.#modelo.findOrCreate({ where: { codigo }, defaults: datos, transaction });
    this.#ctx.setId(comision, fila.id);
    return fila.id;
  }
}

module.exports = ComisionMedicaMapper;
