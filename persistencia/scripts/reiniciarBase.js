// Borra y vuelve a crear la base con los datos iniciales: `npm run db:reset`.
const { crearPersistencia } = require("..");

(async () => {
  const persistencia = crearPersistencia();
  await persistencia.inicializar({ reiniciar: true });
  await persistencia.cerrar();
  console.log("Base de datos reiniciada con los datos iniciales.");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
