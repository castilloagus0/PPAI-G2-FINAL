class EstadoRepositorio {
  #sequelize;
  #modelos;
  #ctx;
  #mapper;

  constructor({ sequelize, modelos, ctx, mappers }) {
    this.#sequelize = sequelize;
    this.#modelos = modelos;
    this.#ctx = ctx;
    this.#mapper = mappers.estado;
  }

  async buscarPorAmbito(ambito) {
    const filas = await this.#modelos.Estado.findAll({ where: { ambito }, order: [["id", "ASC"]] });
    return filas.map((fila) => this.#mapper.aDominio(fila));
  }

  async guardar(estado) {
    return this.#ctx.enRegistro(() =>
      this.#sequelize.transaction((transaction) => this.#mapper.guardar(estado, transaction)));
  }
}

module.exports = EstadoRepositorio;
