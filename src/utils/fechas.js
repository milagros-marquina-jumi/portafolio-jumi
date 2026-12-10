const MINUTO = 60 * 1000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;
const MES = 30 * DIA;
const ANIO = 365 * DIA;

const ESCALAS = [
  { unidad: "year", ms: ANIO },
  { unidad: "month", ms: MES },
  { unidad: "day", ms: DIA },
  { unidad: "hour", ms: HORA },
  { unidad: "minute", ms: MINUTO },
];

export function tiempoRelativo(fecha, idioma, ahora = Date.now()) {
  const momento = Date.parse(fecha);
  if (Number.isNaN(momento)) return "";
  const diferencia = momento - ahora;
  const formato = new Intl.RelativeTimeFormat(idioma, { numeric: "auto" });
  const escala = ESCALAS.find(({ ms }) => Math.abs(diferencia) >= ms) ?? ESCALAS.at(-1);
  return formato.format(Math.round(diferencia / escala.ms), escala.unidad);
}

function partesDeMes(texto) {
  const [anio, mes] = texto.split("-").map(Number);
  return { anio, mes };
}

export function mesesEntre(inicio, fin) {
  const desde = partesDeMes(inicio);
  const hasta = partesDeMes(fin);
  return Math.max(1, (hasta.anio - desde.anio) * 12 + (hasta.mes - desde.mes) + 1);
}

export function duracionEnPartes(inicio, fin) {
  const total = mesesEntre(inicio, fin);
  return { anios: Math.floor(total / 12), meses: total % 12 };
}

export function formatearMes(texto, idioma) {
  const { anio, mes } = partesDeMes(texto);
  return new Intl.DateTimeFormat(idioma, { month: "short", year: "numeric" }).format(
    new Date(anio, mes - 1, 1)
  );
}
