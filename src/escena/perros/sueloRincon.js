const CELDA = 0.04;
const ALTURA_SUELO = 0.03;
const ALTURA_OBSTACULO = 0.55;
const INCLINACION_SUELO = 0.6;
const DIAGONAL = Math.SQRT2;
const PENALIZACION_CERCA = 0.6;
const MARGEN_CERCA = 0.12;

function rasterizar(ax, az, bx, bz, cx, cz, suelo, marcar) {
  const { celda, columnas, filas, x0, z0 } = suelo;
  const iMin = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / celda));
  const iMax = Math.min(columnas - 1, Math.floor((Math.max(ax, bx, cx) - x0) / celda));
  const jMin = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / celda));
  const jMax = Math.min(filas - 1, Math.floor((Math.max(az, bz, cz) - z0) / celda));
  if (iMin > iMax || jMin > jMax) return;
  const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
  if (Math.abs(area) > 1e-9) {
    for (let j = jMin; j <= jMax; j += 1) {
      const pz = z0 + (j + 0.5) * celda;
      for (let i = iMin; i <= iMax; i += 1) {
        const px = x0 + (i + 0.5) * celda;
        const w0 = (bx - px) * (cz - pz) - (cx - px) * (bz - pz);
        const w1 = (cx - px) * (az - pz) - (ax - px) * (cz - pz);
        const w2 = (ax - px) * (bz - pz) - (bx - px) * (az - pz);
        const dentro = area > 0 ? w0 >= 0 && w1 >= 0 && w2 >= 0 : w0 <= 0 && w1 <= 0 && w2 <= 0;
        if (dentro) marcar(j * columnas + i);
      }
    }
  }
  const bordes = [ax, az, bx, bz, bx, bz, cx, cz, cx, cz, ax, az];
  for (let k = 0; k < 12; k += 4) {
    const [px, pz, qx, qz] = bordes.slice(k, k + 4);
    const pasos = Math.max(1, Math.ceil(Math.hypot(qx - px, qz - pz) / (celda * 0.5)));
    for (let p = 0; p <= pasos; p += 1) {
      const x = px + ((qx - px) * p) / pasos;
      const z = pz + ((qz - pz) * p) / pasos;
      const i = Math.floor((x - x0) / celda);
      const j = Math.floor((z - z0) / celda);
      if (i >= 0 && i < columnas && j >= 0 && j < filas) marcar(j * columnas + i);
    }
  }
}

function clasificar(t, k, opciones) {
  const ay = t[k + 1];
  const by = t[k + 4];
  const cy = t[k + 7];
  const minimo = Math.min(ay, by, cy);
  const maximo = Math.max(ay, by, cy);
  if (maximo <= opciones.alturaSuelo) {
    const ux = t[k + 3] - t[k];
    const uy = by - ay;
    const uz = t[k + 5] - t[k + 2];
    const vx = t[k + 6] - t[k];
    const vy = cy - ay;
    const vz = t[k + 8] - t[k + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const largo = Math.hypot(nx, ny, nz);
    if (largo > 1e-12 && Math.abs(ny) / largo >= INCLINACION_SUELO) return "suelo";
  }
  if (maximo > opciones.alturaSuelo && minimo < opciones.alturaObstaculo) return "obstaculo";
  return null;
}

function distancias(libre, columnas, filas, celda) {
  const total = columnas * filas;
  const d = new Float32Array(total);
  const lejos = columnas + filas;
  for (let k = 0; k < total; k += 1) d[k] = libre[k] ? lejos : 0;
  const leer = (i, j) => (i < 0 || j < 0 || i >= columnas || j >= filas ? 0 : d[j * columnas + i]);
  for (let j = 0; j < filas; j += 1) {
    for (let i = 0; i < columnas; i += 1) {
      const k = j * columnas + i;
      if (!d[k]) continue;
      d[k] = Math.min(
        d[k],
        leer(i - 1, j) + 1,
        leer(i, j - 1) + 1,
        leer(i - 1, j - 1) + DIAGONAL,
        leer(i + 1, j - 1) + DIAGONAL
      );
    }
  }
  for (let j = filas - 1; j >= 0; j -= 1) {
    for (let i = columnas - 1; i >= 0; i -= 1) {
      const k = j * columnas + i;
      if (!d[k]) continue;
      d[k] = Math.min(
        d[k],
        leer(i + 1, j) + 1,
        leer(i, j + 1) + 1,
        leer(i + 1, j + 1) + DIAGONAL,
        leer(i - 1, j + 1) + DIAGONAL
      );
    }
  }
  for (let k = 0; k < total; k += 1) d[k] *= celda;
  return d;
}

function quedarseConZonaPrincipal(libre, columnas, filas) {
  const total = columnas * filas;
  const zona = new Int32Array(total).fill(-1);
  const tamanos = [];
  const pila = [];
  for (let semilla = 0; semilla < total; semilla += 1) {
    if (!libre[semilla] || zona[semilla] >= 0) continue;
    const etiqueta = tamanos.length;
    let tamano = 0;
    zona[semilla] = etiqueta;
    pila.push(semilla);
    while (pila.length) {
      const k = pila.pop();
      tamano += 1;
      const i = k % columnas;
      const vecinos = [
        k - columnas,
        k + columnas,
        i > 0 ? k - 1 : -1,
        i < columnas - 1 ? k + 1 : -1,
      ];
      for (const v of vecinos) {
        if (v >= 0 && v < total && libre[v] && zona[v] < 0) {
          zona[v] = etiqueta;
          pila.push(v);
        }
      }
    }
    tamanos.push(tamano);
  }
  if (tamanos.length < 2) return;
  const principal = tamanos.indexOf(Math.max(...tamanos));
  for (let k = 0; k < total; k += 1) if (zona[k] !== principal) libre[k] = 0;
}

class Monticulo {
  constructor() {
    this.claves = [];
    this.costes = [];
  }

  get vacio() {
    return this.claves.length === 0;
  }

  meter(clave, coste) {
    const { claves, costes } = this;
    let i = claves.length;
    claves.push(clave);
    costes.push(coste);
    while (i > 0) {
      const padre = (i - 1) >> 1;
      if (costes[padre] <= coste) break;
      claves[i] = claves[padre];
      costes[i] = costes[padre];
      i = padre;
    }
    claves[i] = clave;
    costes[i] = coste;
  }

  sacar() {
    const { claves, costes } = this;
    const cima = claves[0];
    const ultimaClave = claves.pop();
    const ultimoCoste = costes.pop();
    if (claves.length) {
      let i = 0;
      const n = claves.length;
      while (true) {
        const izquierda = 2 * i + 1;
        if (izquierda >= n) break;
        const derecha = izquierda + 1;
        const menor = derecha < n && costes[derecha] < costes[izquierda] ? derecha : izquierda;
        if (costes[menor] >= ultimoCoste) break;
        claves[i] = claves[menor];
        costes[i] = costes[menor];
        i = menor;
      }
      claves[i] = ultimaClave;
      costes[i] = ultimoCoste;
    }
    return cima;
  }
}

export function crearSuelo(triangulos, opcionesUsuario = {}) {
  const opciones = {
    celda: CELDA,
    alturaSuelo: ALTURA_SUELO,
    alturaObstaculo: ALTURA_OBSTACULO,
    ...opcionesUsuario,
  };
  const tipos = [];
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  for (let k = 0; k + 8 < triangulos.length; k += 9) {
    const tipo = clasificar(triangulos, k, opciones);
    tipos.push(tipo);
    if (tipo !== "suelo") continue;
    for (const v of [k, k + 3, k + 6]) {
      minX = Math.min(minX, triangulos[v]);
      maxX = Math.max(maxX, triangulos[v]);
      minZ = Math.min(minZ, triangulos[v + 2]);
      maxZ = Math.max(maxZ, triangulos[v + 2]);
    }
  }
  if (!Number.isFinite(minX)) return null;
  const { celda } = opciones;
  const columnas = Math.max(1, Math.ceil((maxX - minX) / celda));
  const filas = Math.max(1, Math.ceil((maxZ - minZ) / celda));
  const total = columnas * filas;
  const suelo = { celda, columnas, filas, x0: minX, z0: minZ };
  const esSuelo = new Uint8Array(total);
  const bloqueado = new Uint8Array(total);
  const altura = new Float32Array(total);
  for (let t = 0; t < tipos.length; t += 1) {
    if (!tipos[t]) continue;
    const k = t * 9;
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = triangulos.slice(k, k + 9);
    if (tipos[t] === "suelo") {
      const y = Math.max(ay, by, cy);
      rasterizar(ax, az, bx, bz, cx, cz, suelo, (i) => {
        esSuelo[i] = 1;
        if (y > altura[i]) altura[i] = y;
      });
    } else {
      rasterizar(ax, az, bx, bz, cx, cz, suelo, (i) => {
        bloqueado[i] = 1;
      });
    }
  }
  const libre = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) libre[i] = esSuelo[i] && !bloqueado[i] ? 1 : 0;
  quedarseConZonaPrincipal(libre, columnas, filas);
  const holguras = distancias(libre, columnas, filas, celda);
  const cachesLibres = new Map();

  function indice(x, z) {
    const i = Math.floor((x - minX) / celda);
    const j = Math.floor((z - minZ) / celda);
    if (i < 0 || j < 0 || i >= columnas || j >= filas) return -1;
    return j * columnas + i;
  }

  function centro(k) {
    return {
      x: minX + ((k % columnas) + 0.5) * celda,
      z: minZ + (Math.floor(k / columnas) + 0.5) * celda,
    };
  }

  function holgura(x, z) {
    const k = indice(x, z);
    return k < 0 ? 0 : holguras[k];
  }

  function alturaEn(x, z) {
    const k = indice(x, z);
    return k < 0 ? 0 : altura[k];
  }

  function dentroDe(x, z, ocupados) {
    for (const o of ocupados) {
      if (Math.hypot(x - o.x, z - o.z) < o.radio) return true;
    }
    return false;
  }

  function transitable(k, radio, ocupados) {
    if (holguras[k] < radio) return false;
    if (!ocupados.length) return true;
    const { x, z } = centro(k);
    return !dentroDe(x, z, ocupados);
  }

  function libres(radio) {
    const clave = Math.round(radio * 1000);
    if (!cachesLibres.has(clave)) {
      const lista = [];
      for (let k = 0; k < total; k += 1) if (holguras[k] >= radio) lista.push(k);
      cachesLibres.set(clave, lista);
    }
    return cachesLibres.get(clave);
  }

  function lineaLibre(a, b, radio, ocupados = []) {
    const pasos = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (celda * 0.5)));
    for (let p = 1; p <= pasos; p += 1) {
      const x = a.x + ((b.x - a.x) * p) / pasos;
      const z = a.z + ((b.z - a.z) * p) / pasos;
      if (holgura(x, z) < radio || dentroDe(x, z, ocupados)) return false;
    }
    return true;
  }

  function masCercana(k, radio, ocupados) {
    if (k >= 0 && transitable(k, radio, ocupados)) return k;
    let mejor = -1;
    let mejorDistancia = Number.POSITIVE_INFINITY;
    const origen = k >= 0 ? centro(k) : null;
    if (!origen) return -1;
    for (const candidata of libres(radio)) {
      const { x, z } = centro(candidata);
      const d = Math.hypot(x - origen.x, z - origen.z);
      if (d < mejorDistancia && !dentroDe(x, z, ocupados)) {
        mejorDistancia = d;
        mejor = candidata;
      }
    }
    return mejorDistancia < 0.5 ? mejor : -1;
  }

  function suavizar(puntos, radio, ocupados) {
    if (puntos.length <= 2) return puntos.slice(1);
    const resultado = [];
    let ancla = 0;
    while (ancla < puntos.length - 1) {
      let siguiente = puntos.length - 1;
      while (
        siguiente > ancla + 1 &&
        !lineaLibre(puntos[ancla], puntos[siguiente], radio, ocupados)
      ) {
        siguiente -= 1;
      }
      resultado.push(puntos[siguiente]);
      ancla = siguiente;
    }
    return resultado;
  }

  function vecinosDe(k) {
    const i = k % columnas;
    const j = Math.floor(k / columnas);
    const lista = [];
    for (let dj = -1; dj <= 1; dj += 1) {
      for (let di = -1; di <= 1; di += 1) {
        const ni = i + di;
        const nj = j + dj;
        if ((di || dj) && ni >= 0 && nj >= 0 && ni < columnas && nj < filas) {
          lista.push([nj * columnas + ni, di && dj ? DIAGONAL : 1]);
        }
      }
    }
    return lista;
  }

  function aEstrella(inicio, meta, radio, ocupados) {
    const costes = new Float32Array(total).fill(Number.POSITIVE_INFINITY);
    const previo = new Int32Array(total).fill(-1);
    const cerrado = new Uint8Array(total);
    const monticulo = new Monticulo();
    const destino = centro(meta);
    const heuristica = (k) => {
      const { x, z } = centro(k);
      const dx = Math.abs(x - destino.x);
      const dz = Math.abs(z - destino.z);
      return Math.max(dx, dz) + (DIAGONAL - 1) * Math.min(dx, dz);
    };
    costes[inicio] = 0;
    monticulo.meter(inicio, heuristica(inicio));
    while (!monticulo.vacio) {
      const actual = monticulo.sacar();
      if (actual === meta) break;
      if (cerrado[actual]) continue;
      cerrado[actual] = 1;
      for (const [vecino, factor] of vecinosDe(actual)) {
        if (cerrado[vecino] || !transitable(vecino, radio, ocupados)) continue;
        const cerca = holguras[vecino] < radio + MARGEN_CERCA ? PENALIZACION_CERCA : 0;
        const coste = costes[actual] + factor * celda * (1 + cerca);
        if (coste >= costes[vecino]) continue;
        costes[vecino] = coste;
        previo[vecino] = actual;
        monticulo.meter(vecino, coste + heuristica(vecino));
      }
    }
    if (meta !== inicio && previo[meta] < 0) return null;
    const celdas = [];
    for (let k = meta; k >= 0; k = previo[k]) celdas.push(k);
    return celdas.reverse();
  }

  function buscarCamino(desde, hasta, radio, ocupadosUsuario = []) {
    const ocupados = ocupadosUsuario.filter((o) => !dentroDe(desde.x, desde.z, [o]));
    const inicio = masCercana(indice(desde.x, desde.z), radio, ocupados);
    const meta = masCercana(indice(hasta.x, hasta.z), radio, ocupados);
    if (inicio < 0 || meta < 0) return null;
    const metaValida = transitable(meta, radio, ocupados) && holgura(hasta.x, hasta.z) >= radio;
    const final = metaValida ? { x: hasta.x, z: hasta.z } : centro(meta);
    if (lineaLibre(desde, final, radio, ocupados)) return [final];
    const celdas = aEstrella(inicio, meta, radio, ocupados);
    if (!celdas || celdas.length < 2) return null;
    const puntos = [{ x: desde.x, z: desde.z }, ...celdas.slice(1, -1).map(centro), final];
    return suavizar(puntos, radio, ocupados);
  }

  return {
    ...suelo,
    indice,
    centro,
    holgura,
    alturaEn,
    libres,
    lineaLibre,
    buscarCamino,
  };
}
