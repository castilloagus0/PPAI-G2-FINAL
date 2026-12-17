const TipoDocumentacion = require("../../clases/TipoDocumentacion");

class TipoDocumentacionMapper {
  #modelo;
  #ctx;

  constructor(modelos, ctx) {
    this.#modelo = modelos.TipoDocumentacion;
    this.#ctx = ctx;
  }

  aDominio(fila) {
    const tipo = this.#ctx.obtener("TipoDocumentacion", fila.nombre, () =>
      new TipoDocumentacion(fila.descripcion, fila.nombre));
    this.#ctx.setId(tipo, fila.id);
    return tipo;
  }

  async guardar(tipo, transaction) {
    const idConocido = this.#ctx.getId(tipo);
    if (idConocido) return idConocido;
    const { nombre, descripcion } = tipo.getDatosPersistencia();
    const [fila] = await this.#modelo.findOrCreate({
      where: { nombre },
      defaults: { descripcion },
      transaction,
    });
    this.#ctx.setId(tipo, fila.id);
    return fila.id;
  }
}

module.exports = TipoDocumentacionMapper;
