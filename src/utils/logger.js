const enDesarrollo = import.meta.env.DEV;

function escribir(nivel, mensaje, detalle) {
  if (!enDesarrollo && nivel !== "error") return;
  const salida = console[nivel] ?? console.error;
  if (detalle === undefined) salida(`[portafolio] ${mensaje}`);
  else salida(`[portafolio] ${mensaje}`, detalle);
}

const logger = {
  info: (mensaje, detalle) => escribir("info", mensaje, detalle),
  warn: (mensaje, detalle) => escribir("warn", mensaje, detalle),
  error: (mensaje, detalle) => escribir("error", mensaje, detalle),
};

export default logger;
