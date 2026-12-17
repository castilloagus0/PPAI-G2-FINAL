/**
 * Visor de datos guardados (herramienta de soporte, fuera del modelo de análisis).
 * Solo lee la base: no modifica tablas ni pasa por el dominio. Sirve para comprobar
 * qué dejó persistido el CU 28 (historiales de estado y contenido de cada tabla).
 */
class VisorDatos {
  #sequelize;

  constructor(sequelize) {
    this.#sequelize = sequelize;
  }

  /** Historiales de cambios de estado de los tres contextos, con datos legibles. */
  async historiales() {
    const consulta = (tabla, claveDuenio, duenio, identificador, detalle) => `
      SELECT ${identificador} AS identificador, ${detalle} AS detalle, e.nombre AS estado,
             c.fecha_hora_inicio AS inicio, c.fecha_hora_fin AS fin,
             CASE WHEN c.fecha_hora_fin IS NULL THEN 1 ELSE 0 END AS vigente,
             emp.legajo AS legajo, emp.nombre || ' ' || emp.apellido AS responsable
      FROM ${tabla} c
      JOIN ${duenio} d ON d.id = c.${claveDuenio}
      JOIN estado e ON e.id = c.estado_id
      LEFT JOIN empleado emp ON emp.id = c.responsable_id
      ORDER BY identificador, c.id`;
    return {
      bolsin: await this.#leer(consulta("cambio_estado_bolsin", "bolsin_id", "bolsin", "d.numero_precinto",
        "(SELECT nombre FROM comision_medica WHERE id = d.origen_id) || ' → ' || (SELECT nombre FROM comision_medica WHERE id = d.destino_id)")),
      remito: await this.#leer(consulta("cambio_estado_remito", "remito_id", "remito", "d.numero",
        "(SELECT numero_precinto FROM bolsin WHERE id = d.bolsin_id)")),
      documentacion: await this.#leer(consulta("cambio_estado_documentacion", "documentacion_id", "documentacion", "d.numero",
        "d.asunto")),
    };
  }

  /** Nombre, columnas y filas de cada tabla de la base. */
  async tablas() {
    const nombres = (await this.#leer(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    )).map((fila) => fila.name);
    const resultado = [];
    for (const nombre of nombres) {
      // El nombre sale del catálogo de SQLite, no del pedido: no hay forma de inyectar SQL.
      const columnas = (await this.#leer(`PRAGMA table_info("${nombre}")`)).map((columna) => columna.name);
      const filas = (await this.#leer(`SELECT * FROM "${nombre}" ORDER BY 1`))
        .map((fila) => ("password" in fila ? { ...fila, password: "(oculto)" } : fila));
      resultado.push({ nombre, columnas, filas });
    }
    return resultado;
  }

  #leer(sql) {
    return this.#sequelize.query(sql, { type: this.#sequelize.QueryTypes.SELECT });
  }
}

module.exports = VisorDatos;
