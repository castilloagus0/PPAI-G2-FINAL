const EmpleadoMapper = require("./EmpleadoMapper");
const { aISO } = require("./utilidades");

/**
 * Mapper genérico para los tres historiales (CambioEstadoBolsin, CambioEstadoRemito
 * y CambioEstadoDocumentacion): tienen la misma estructura y cambian la clase, la
 * tabla y el dueño.
 */
class CambioEstadoMapper {
  #ClaseDominio;
  #modelo;
  #claveDuenio;
  #ctx;
  #estadoMapper;
  #empleadoMapper;

  constructor({ ClaseDominio, modelo, claveDuenio }, ctx, estadoMapper, empleadoMapper) {
    this.#ClaseDominio = ClaseDominio;
    this.#modelo = modelo;
    this.#claveDuenio = claveDuenio;
    this.#ctx = ctx;
    this.#estadoMapper = estadoMapper;
    this.#empleadoMapper = empleadoMapper;
  }

  /** Rehidrata con el constructor del DC y, si el cambio ya fue cerrado, con setFechaHoraFin(). */
  aDominio(fila) {
    const cambio = new this.#ClaseDominio(
      aISO(fila.fechaHoraInicio),
      this.#estadoMapper.aDominio(fila.estado),
      fila.responsableCE ? this.#empleadoMapper.aDominio(fila.responsableCE) : null
    );
    if (fila.fechaHoraFin) cambio.setFechaHoraFin(aISO(fila.fechaHoraFin));
    this.#ctx.setId(cambio, fila.id);
    return cambio;
  }

  /** Inserta los cambios nuevos y actualiza la fecha de fin de los que ya estaban persistidos. */
  async guardarTodos(cambios, idDuenio, transaction) {
    for (const cambio of cambios) {
      const { fechaHoraInicio, fechaHoraFin, estado, responsableCE } = cambio.getDatosPersistencia();
      const id = this.#ctx.getId(cambio);
      if (id) {
        await this.#modelo.update({ fechaHoraFin }, { where: { id }, transaction });
        continue;
      }
      const fila = await this.#modelo.create({
        [this.#claveDuenio]: idDuenio,
        fechaHoraInicio,
        fechaHoraFin,
        estadoId: await this.#estadoMapper.guardar(estado, transaction),
        responsableId: responsableCE ? await this.#empleadoMapper.guardar(responsableCE, transaction) : null,
      }, { transaction });
      this.#ctx.setId(cambio, fila.id);
    }
  }

  static inclusion() {
    return {
      association: "cambiosEstado",
      include: [{ association: "estado" }, EmpleadoMapper.inclusion("responsableCE")],
    };
  }
}

module.exports = CambioEstadoMapper;
