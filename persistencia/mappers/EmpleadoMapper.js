const Empleado = require("../../clases/Empleado");

class EmpleadoMapper {
  #modelo;
  #ctx;
  #comisionMedicaMapper;

  constructor(modelos, ctx, comisionMedicaMapper) {
    this.#modelo = modelos.Empleado;
    this.#ctx = ctx;
    this.#comisionMedicaMapper = comisionMedicaMapper;
  }

  /** Requiere la fila con `comisionMedica` incluida. */
  aDominio(fila) {
    const empleado = this.#ctx.obtener("Empleado", fila.legajo, () => new Empleado(
      fila.legajo, fila.apellido, fila.email, fila.nombre,
      this.#comisionMedicaMapper.aDominio(fila.comisionMedica)
    ));
    this.#ctx.setId(empleado, fila.id);
    return empleado;
  }

  async guardar(empleado, transaction) {
    const idConocido = this.#ctx.getId(empleado);
    if (idConocido) return idConocido;
    const { legajo, apellido, email, nombre, comisionMedica } = empleado.getDatosPersistencia();
    const comisionMedicaId = await this.#comisionMedicaMapper.guardar(comisionMedica, transaction);
    const [fila] = await this.#modelo.findOrCreate({
      where: { legajo },
      defaults: { apellido, email, nombre, comisionMedicaId },
      transaction,
    });
    this.#ctx.setId(empleado, fila.id);
    return fila.id;
  }

  /** Árbol de inclusión necesario para materializar un empleado. */
  static inclusion(as) {
    return { association: as, include: [{ association: "comisionMedica" }] };
  }
}

module.exports = EmpleadoMapper;
