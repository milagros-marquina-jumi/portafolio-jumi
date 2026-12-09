export const LLEGADA = 1.3;
export const ENCENDIDO = 0.4;
export const VUELO = 0.95;
export const INICIO_SEPARACION = 1.15;
export const SEPARACION = 0.75;
export const DURACION_DESPEGUE = INICIO_SEPARACION + SEPARACION;
export const FIN_ESTELA = 1.7;

const PROPORCION_ALTO = 0.62;
const PROPORCION_ANCHO = 0.85;
const ESPERA_HORIZONTAL = 0.42;
const ESPERA_VERTICAL = 0.3;
const RETROCESO = 0.07;
const TOBERA = 0.3;
const APERTURA = Math.tan((8 * Math.PI) / 180);
const VUELTAS_LLEGADA = 1;
const VUELTAS_VUELO = 2.5;
const GIRO_SEPARACION = 4;
const MARGEN_SEPARACION = 1.2;
const VUELTA = Math.PI * 2;

export function acotar(valor) {
  return Math.min(1, Math.max(0, valor));
}

export function suavizar(valor) {
  return valor * valor * (3 - 2 * valor);
}

function suavizarFuerte(valor) {
  return valor < 0.5 ? 4 * valor ** 3 : 1 - (-2 * valor + 2) ** 3 / 2;
}

export function medirDiagonal(ancho, alto) {
  const largo = Math.hypot(ancho, alto);
  return {
    ancho,
    alto,
    largo,
    direccion: { x: ancho / largo, y: -alto / largo },
    normal: { x: alto / largo, y: ancho / largo },
    largoCohete: Math.min(alto * PROPORCION_ALTO, ancho * PROPORCION_ANCHO),
    espera: ancho < alto ? ESPERA_VERTICAL : ESPERA_HORIZONTAL,
  };
}

export function puntoEn(diagonal, distancia, desvio = 0) {
  const { alto, direccion, normal } = diagonal;
  return {
    x: direccion.x * distancia + normal.x * desvio,
    y: alto + direccion.y * distancia + normal.y * desvio,
  };
}

export function llegada(t, diagonal) {
  const avance = acotar(t / LLEGADA);
  const frenado = 1 - (1 - avance) ** 3;
  const { largoCohete, espera } = diagonal;
  return {
    distancia: -largoCohete + (espera + 1) * largoCohete * frenado,
    giro: (1 - frenado) * VUELTAS_LLEGADA * VUELTA,
    llama: 1.5 - 0.6 * frenado,
    reposo: avance >= 1,
  };
}

export function despegue(t, diagonal, distanciaInicial) {
  const { largo, largoCohete } = diagonal;
  const encendido = suavizar(acotar(t / ENCENDIDO));
  const avance = acotar((t - ENCENDIDO) / VUELO);
  const impulso = avance ** 2.2;
  const partida = distanciaInicial - RETROCESO * largoCohete * encendido;
  const destino = largo + largoCohete * 1.3;
  const distancia = partida + (destino - partida) * impulso;
  const escala = 1 + 0.35 * impulso;
  return {
    distancia,
    escala,
    encendido,
    avance,
    giro: encendido * Math.PI + avance ** 1.3 * VUELTAS_VUELO * VUELTA,
    llama: 1 + 0.6 * encendido + 0.3 * impulso,
    cola: distancia - TOBERA * largoCohete * escala,
    apertura: APERTURA * suavizar(acotar((t - ENCENDIDO) / (VUELO + 0.15))),
    separacion: suavizarFuerte(acotar((t - INICIO_SEPARACION) / SEPARACION)),
    estela: acotar((FIN_ESTELA - t) / 0.4),
  };
}

export function mitades(diagonal, { cola, apertura }) {
  const { ancho, alto, largo } = diagonal;
  const hasta = Math.min(Math.max(cola, 0), largo);
  const abertura = (distancia) => Math.max(0, cola - distancia) * apertura;
  return [
    [
      { x: 0, y: 0 },
      puntoEn(diagonal, 0, -abertura(0)),
      puntoEn(diagonal, hasta, -abertura(hasta)),
      puntoEn(diagonal, largo, -abertura(largo)),
    ],
    [
      { x: ancho, y: alto },
      puntoEn(diagonal, largo, abertura(largo)),
      puntoEn(diagonal, hasta, abertura(hasta)),
      puntoEn(diagonal, 0, abertura(0)),
    ],
  ];
}

export function poligonoCss(puntos) {
  const vertices = puntos.map(({ x, y }) => `${x.toFixed(1)}px ${y.toFixed(1)}px`);
  return `polygon(${vertices.join(", ")})`;
}

export function fotogramasMitades(diagonal, distanciaInicial, pasos = 48) {
  const { ancho, alto, largo, normal } = diagonal;
  const alejamiento = ((ancho * alto) / largo) * MARGEN_SEPARACION;
  const fotogramas = [[], []];
  for (let paso = 0; paso <= pasos; paso += 1) {
    const offset = paso / pasos;
    const estado = despegue(offset * DURACION_DESPEGUE, diagonal, distanciaInicial);
    const poligonos = mitades(diagonal, estado);
    const abierta = Math.max(0, estado.cola) * estado.apertura > 0.5;
    for (const indice of [0, 1]) {
      const signo = indice === 0 ? -1 : 1;
      const mover = alejamiento * estado.separacion * signo;
      const transform = `translate(${(normal.x * mover).toFixed(1)}px, ${(normal.y * mover).toFixed(1)}px) rotate(${(GIRO_SEPARACION * estado.separacion * signo).toFixed(2)}deg)`;
      const clipPath = indice === 0 && !abierta ? "none" : poligonoCss(poligonos[indice]);
      fotogramas[indice].push({ offset, transform, clipPath });
    }
  }
  return fotogramas;
}
