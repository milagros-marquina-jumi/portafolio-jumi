const DISTANCIA_MINIMA = 0.45;
const DISTANCIA_MAXIMA = 2.2;
const LEJOS = 1.2;
const ESQUINA = 0.35;
const JUNTO_A_AMIGO = 0.42;
const INTENTOS = 12;

export function crearNavegadorEscritorio({
  limites,
  perros,
  propio,
  carril,
  aleatorio = Math.random,
}) {
  function otros() {
    const lista = [];
    for (const [nombre, cuerpo] of perros) if (nombre !== propio) lista.push(cuerpo);
    return lista;
  }

  function dentro(x) {
    const [minimo, maximo] = limites.actual;
    return Math.min(maximo, Math.max(minimo, x));
  }

  function alAzar(cuerpo, condicion) {
    const [minimo, maximo] = limites.actual;
    let x = dentro(cuerpo.x);
    for (let intento = 0; intento < INTENTOS; intento += 1) {
      x = minimo + (maximo - minimo) * aleatorio();
      if (condicion(Math.abs(x - cuerpo.x))) break;
    }
    return { x, z: carril };
  }

  function destino(tarea, cuerpo) {
    const [minimo, maximo] = limites.actual;
    if (maximo <= minimo) return null;
    if (tarea.destino === "rincon") {
      const izquierda = cuerpo.x < (minimo + maximo) / 2;
      return { x: izquierda ? minimo + ESQUINA : maximo - ESQUINA, z: carril };
    }
    if (tarea.destino === "compania") {
      const amigos = otros();
      if (!amigos.length) return null;
      const amigo = amigos[Math.floor(aleatorio() * amigos.length)];
      tarea.compania = { x: amigo.x, z: amigo.z };
      const lado = cuerpo.x < amigo.x ? -1 : 1;
      return { x: dentro(amigo.x + lado * JUNTO_A_AMIGO), z: carril };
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
