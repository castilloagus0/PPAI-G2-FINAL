/** Fechas: el dominio trabaja con strings ISO-8601; la base, con DATE. */
const aISO = (valor) => (valor == null ? null : new Date(valor).toISOString());

/** Ordena filas hijas por id para conservar el orden de inserción. */
const porId = (filas = []) => [...filas].sort((a, b) => a.id - b.id);

module.exports = { aISO, porId };
