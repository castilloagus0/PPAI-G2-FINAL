const Bolsin = require("../../clases/Bolsin");
const CambioEstadoMapper = require("./CambioEstadoMapper");
const RemitoMapper = require("./RemitoMapper");
const { aISO, porId } = require("./utilidades");

class BolsinMapper {
  #modelo;
  #ctx;
  #comisionMedicaMapper;
  #remitoMapper;
  #cambioMapper;

  constructor(modelos, ctx, comisionMedicaMapper, remitoMapper, cambioMapper) {
    this.#modelo = modelos.Bolsin;
    this.#ctx = ctx;
    this.#comisionMedicaMapper = comisionMedicaMapper;
    this.#remitoMapper = remitoMapper;
    this.#cambioMapper = cambioMapper;
  }

  aDominio(fila) {
    const bolsin = new Bolsin(
      aISO(fila.fecha),
      fila.numeroPrecinto,
      fila.numeroBolsin,
      fila.numeroDerecinto,
      fila.peso,
      this.#comisionMedicaMapper.aDominio(fila.origen),
      this.#comisionMedicaMapper.aDominio(fila.destino),
      porId(fila.remitos).map((remito) => this.#remitoMapper.aDominio(remito)),
      porId(fila.cambiosEstado).map((cambio) => this.#cambioMapper.aDominio(cambio))
    );
    this.#ctx.setId(bolsin, fila.id);
    return bolsin;
  }

  /** Persiste el agregado completo: bolsín, remitos, detalles, documentación e historiales. */
  async guardar(bolsin, transaction) {
    const { fecha, numeroPrecinto, numeroBolsin, numeroDerecinto, peso, cmOrigen, cmDestino, remitos, cambiosEstado } =
      bolsin.getDatosPersistencia();
    let id = this.#ctx.getId(bolsin);
    if (!id) {
      const [fila] = await this.#modelo.findOrCreate({
        where: { numeroPrecinto },
        defaults: {
          fecha, numeroBolsin, numeroDerecinto, peso,
          origenId: await this.#comisionMedicaMapper.guardar(cmOrigen, transaction),
          destinoId: await this.#comisionMedicaMapper.guardar(cmDestino, transaction),
        },
        transaction,
      });
      id = fila.id;
      this.#ctx.setId(bolsin, id);
    }
    await this.#cambioMapper.guardarTodos(cambiosEstado, id, transaction);
    for (const remito of remitos) {
      await this.#remitoMapper.guardar(remito, id, transaction);
    }
    return id;
  }

  static inclusiones() {
    return [
      { association: "origen" },
      { association: "destino" },
      RemitoMapper.inclusion(),
      CambioEstadoMapper.inclusion(),
    ];
  }
}

module.exports = BolsinMapper;
