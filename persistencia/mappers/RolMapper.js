const Rol = require("../../clases/Rol");

class RolMapper {
  #modelo;
  #ctx;

  constructor(modelos, ctx) {
    this.#modelo = modelos.Rol;
    this.#ctx = ctx;
  }

  aDominio(fila) {
    const rol = this.#ctx.obtener("Rol", fila.denominacion, () => new Rol(fila.denominacion));
    this.#ctx.setId(rol, fila.id);
    return rol;
  }

  async guardar(rol, transaction) {
    const idConocido = this.#ctx.getId(rol);
    if (idConocido) return idConocido;
    const { denominacion } = rol.getDatosPersistencia();
    const [fila] = await this.#modelo.findOrCreate({ where: { denominacion }, transaction });
    this.#ctx.setId(rol, fila.id);
    return fila.id;
  }
}

module.exports = RolMapper;
