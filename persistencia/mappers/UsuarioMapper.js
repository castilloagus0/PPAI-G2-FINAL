const Usuario = require("../../clases/Usuario");
const EmpleadoMapper = require("./EmpleadoMapper");

class UsuarioMapper {
  #modelo;
  #ctx;
  #empleadoMapper;
  #rolMapper;

  constructor(modelos, ctx, empleadoMapper, rolMapper) {
    this.#modelo = modelos.Usuario;
    this.#ctx = ctx;
    this.#empleadoMapper = empleadoMapper;
    this.#rolMapper = rolMapper;
  }

  aDominio(fila) {
    const usuario = this.#ctx.obtener("Usuario", fila.nombre, () => new Usuario(
      fila.nombre, fila.password, this.#rolMapper.aDominio(fila.rol), this.#empleadoMapper.aDominio(fila.empleado)
    ));
    this.#ctx.setId(usuario, fila.id);
    return usuario;
  }

  async guardar(usuario, transaction) {
    const idConocido = this.#ctx.getId(usuario);
    if (idConocido) return idConocido;
    const { nombre, password, rol, empleado } = usuario.getDatosPersistencia();
    const empleadoId = await this.#empleadoMapper.guardar(empleado, transaction);
    const rolId = await this.#rolMapper.guardar(rol, transaction);
    const [fila] = await this.#modelo.findOrCreate({
      where: { nombre },
      defaults: { password, empleadoId, rolId },
      transaction,
    });
    this.#ctx.setId(usuario, fila.id);
    return fila.id;
  }

  static inclusiones() {
    return [EmpleadoMapper.inclusion("empleado"), { association: "rol" }];
  }
}

module.exports = UsuarioMapper;
