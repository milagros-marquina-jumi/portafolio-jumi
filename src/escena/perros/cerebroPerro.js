export const ACTIVIDADES = {
  pasear: { postura: "pie", desplazamiento: "Caminar", destino: "libre" },
  trotar: { postura: "pie", desplazamiento: "Trotar", destino: "lejos" },
  visitar: {
    postura: "sentado",
    clip: "Sentado",
    desplazamiento: "Caminar",
    destino: "compania",
    mirar: "compania",
    duracion: [6, 11],
  },
  sentarse: { postura: "sentado", clip: "Sentado", mirar: "camara", duracion: [6, 14] },
  acostarse: { postura: "acostado", clip: "Acostado", mirar: "camara", duracion: [8, 16] },
  dormir: { postura: "acostado", clip: "Dormir", destino: "rincon", duracion: [14, 28] },
  jugar: { postura: "pie", clip: "Jugar", mirar: "camara", duracion: [2.5, 4.5] },
  olfatear: { postura: "pie", clip: "Olfatear", duracion: [2, 4] },
  cola: { postura: "pie", clip: "Cola", mirar: "camara", duracion: [1.6, 3] },
  mirar: { postura: "pie", clip: "GirarCabeza", duracion: [2, 2] },
};

const PESO_REPETIDA = 0.15;

function enRango([minimo, maximo], aleatorio) {
  return minimo + (maximo - minimo) * aleatorio();
}

export function crearActividad(tipo, aleatorio = Math.random) {
  const definicion = ACTIVIDADES[tipo];
  return {
    tipo,
    ...definicion,
    duracion: definicion.duracion ? enRango(definicion.duracion, aleatorio) : 0,
  };
}

export function elegirActividad(gustos, anterior, aleatorio = Math.random) {
  const opciones = Object.entries(gustos)
    .filter(([tipo, peso]) => peso > 0 && ACTIVIDADES[tipo])
    .map(([tipo, peso]) => [tipo, tipo === anterior ? peso * PESO_REPETIDA : peso]);
  const total = opciones.reduce((suma, [, peso]) => suma + peso, 0);
  let marca = aleatorio() * total;
  let elegida = opciones[opciones.length - 1][0];
  for (const [tipo, peso] of opciones) {
    marca -= peso;
    if (marca <= 0) {
      elegida = tipo;
      break;
    }
  }
  return crearActividad(elegida, aleatorio);
}

export function reaccionAlClic(aleatorio = Math.random) {
  const tipo = aleatorio() < 0.6 ? "jugar" : "cola";
  return { tipo, ...ACTIVIDADES[tipo], mirar: "camara", duracion: tipo === "jugar" ? 3.2 : 2.4 };
}
