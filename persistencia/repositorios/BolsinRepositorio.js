const BolsinMapper = require("../mappers/BolsinMapper");

class BolsinRepositorio {
  #sequelize;
  #modelos;
  #ctx;
  #mapper;

  constructor({ sequelize, modelos, ctx, mappers }) {
    this.#sequelize = sequelize;
    this.#modelos = modelos;
    this.#ctx = ctx;
    this.#mapper = mappers.bolsin;
  }

  /**
   * Carga la colección de la asociación `ComisionMedica "cmDestino 1" <-> "bolsinesDestino 0..*" Bolsin`:
   * los bolsines que tienen a la CM como destino. No filtra por estado: decidir qué
   * bolsines están enviados es responsabilidad del dominio
   * (ComisionMedica.buscarBolsinesEstadoEnviado -> Bolsin.sosEnviado -> EstadoBolsin.esEnviado).
   */
  async cargarBolsinesDestino(comisionMedica) {
    const coleccion = this.#ctx.getColeccion(comisionMedica);
    const id = this.#ctx.getId(comisionMedica);
    if (!coleccion || !id) throw new Error("La comisión médica no proviene de esta base de datos.");
    const filas = await this.#modelos.Bolsin.findAll({
      where: { destinoId: id },
      include: BolsinMapper.inclusiones(),
      order: [["fecha", "ASC"], ["id", "ASC"]],
    });
    coleccion.splice(0, coleccion.length, ...filas.map((fila) => this.#mapper.aDominio(fila)));
    return coleccion;
  }

  async buscarPorPrecinto(numeroPrecinto) {
    const fila = await this.#modelos.Bolsin.findOne({ where: { numeroPrecinto }, include: BolsinMapper.inclusiones() });
    return fila ? this.#mapper.aDominio(fila) : null;
  }

  /** Guarda el bolsín y todo su contenido en una única transacción. */
  async guardar(bolsin) {
    return this.#ctx.enRegistro(() =>
      this.#sequelize.transaction((transaction) => this.#mapper.guardar(bolsin, transaction)));
  }
}

module.exports = BolsinRepositorio;
