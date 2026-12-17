const UsuarioMapper = require("../mappers/UsuarioMapper");

class UsuarioRepositorio {
  #sequelize;
  #modelos;
  #ctx;
  #mapper;

  constructor({ sequelize, modelos, ctx, mappers }) {
    this.#sequelize = sequelize;
    this.#modelos = modelos;
    this.#ctx = ctx;
    this.#mapper = mappers.usuario;
  }

  async buscarPorNombre(nombre) {
    const fila = await this.#modelos.Usuario.findOne({ where: { nombre }, include: UsuarioMapper.inclusiones() });
    return fila ? this.#mapper.aDominio(fila) : null;
  }

  async guardar(usuario) {
    return this.#ctx.enRegistro(() =>
      this.#sequelize.transaction((transaction) => this.#mapper.guardar(usuario, transaction)));
  }
}

module.exports = UsuarioRepositorio;
