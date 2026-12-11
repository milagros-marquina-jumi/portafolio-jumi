const DISTANCIA_MINIMA = 0.45;
const DISTANCIA_MAXIMA = 2.2;
const LEJOS = 1.2;
const ESQUINA = 0.35;
const JUNTO_A_AMIGO = 0.42;
const INTENTOS = 12;

const MARGEN_LATERAL = 0.35;
const HOLGURA_DOCK = 0.45;
const TRAMO_MINIMO = 1.6;
const SUELO_PX = 14;
const SEPARACION_DOCK = 8;

export function zonaLibreEscritorio({ lienzo, dock, escala }) {
  const mitad = lienzo.width / escala / 2;
  const actual = [-mitad + MARGEN_LATERAL, mitad - MARGEN_LATERAL];
  if (!dock || dock.width <= 0) return { suelo: SUELO_PX, actual, tramos: null };

  const centro = lienzo.left + lienzo.width / 2;
  const aMundo = (px) => (px - centro) / escala;
  const izquierda = [actual[0], aMundo(dock.left) - HOLGURA_DOCK];
  const derecha = [aMundo(dock.right) + HOLGURA_DOCK, actual[1]];
  const caben = [izquierda, derecha].every(([desde, hasta]) => hasta - desde >= TRAMO_MINIMO);
  if (caben) return { suelo: SUELO_PX, actual, tramos: { "-1": izquierda, 1: derecha } };

  const encimaDelDock = Math.round(lienzo.bottom - dock.top + SEPARACION_DOCK);
  return { suelo: Math.max(SUELO_PX, encimaDelDock), actual, tramos: null };
}

export function mismaZona(a, b) {
  if (!a || !b) return a === b;
  const iguales = (x, y) => x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 0.15);
  const tramosIguales =
    a.tramos === b.tramos ||
    (a.tramos &&
      b.tramos &&
      iguales(a.tramos[-1], b.tramos[-1]) &&
      iguales(a.tramos[1], b.tramos[1]));
  return a.suelo === b.suelo && iguales(a.actual, b.actual) && Boolean(tramosIguales);
}

export function crearNavegadorEscritorio({
  limites,
  perros,
  propio,
  carril,
  lado = 0,
  aleatorio = Math.random,
}) {
  function rango() {
    return limites.tramos?.[lado] ?? limites.actual;
  }

  function otros() {
    const lista = [];
    for (const [nombre, cuerpo] of perros) if (nombre !== propio) lista.push(cuerpo);
    return lista;
  }

  function dentro(x) {
    const [minimo, maximo] = rango();
    return Math.min(maximo, Math.max(minimo, x));
  }

  function alAzar(cuerpo, condicion) {
    const [minimo, maximo] = rango();
    let x = dentro(cuerpo.x);
    for (let intento = 0; intento < INTENTOS; intento += 1) {
      x = minimo + (maximo - minimo) * aleatorio();
      if (condicion(Math.abs(x - cuerpo.x))) break;
    }
    return { x, z: carril };
  }

  function esquina(cuerpo) {
    const [minimo, maximo] = rango();
    const porLado = Boolean(limites.tramos?.[lado]);
    const izquierda = porLado ? lado < 0 : cuerpo.x < (minimo + maximo) / 2;
    return { x: izquierda ? minimo + ESQUINA : maximo - ESQUINA, z: carril };
  }

  function destino(tarea, cuerpo) {
    const [minimo, maximo] = rango();
    if (maximo <= minimo) return null;
    if (tarea.destino === "rincon") return esquina(cuerpo);
    if (tarea.destino === "compania") {
      const amigos = otros();
      if (!amigos.length) return null;
      const amigo = amigos[Math.floor(aleatorio() * amigos.length)];
      tarea.compania = { x: amigo.x, z: amigo.z };
      const ladoAmigo = cuerpo.x < amigo.x ? -1 : 1;
      return { x: dentro(amigo.x + ladoAmigo * JUNTO_A_AMIGO), z: carril };
    }
    if (tarea.destino === "lejos") return alAzar(cuerpo, (d) => d > LEJOS);
    return alAzar(cuerpo, (d) => d > DISTANCIA_MINIMA && d < DISTANCIA_MAXIMA);
  }

  function mirarA(tipo, cuerpo, tarea) {
    if (tipo === "camara") return 0;
    if (tipo === "compania" && tarea?.compania) {
      return tarea.compania.x >= cuerpo.x ? Math.PI / 2 : -Math.PI / 2;
    }
    return null;
  }

  return {
    visible: () => true,
    destino,
    camino: (_, hasta) => [hasta],
    bloqueado: () => false,
    mirarA,
    altura: () => 0,
  };
}
