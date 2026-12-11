import { Raycaster, Vector3 } from "three";

const ALTURA_VISTA = 0.18;
const MARGENES = {
  ancho: { x: 0.72, arriba: 0.45, abajo: 0.7, pies: 0.55 },
  vertical: { x: 0.8, arriba: 0.5, abajo: 0.3, pies: 0.4 },
};
const PASILLO_MILA = 0.5;
const DISTANCIA_MINIMA_CAMARA = 0.9;
const HOLGURA_EXTRA = 0.04;
const SEPARACION_PERROS = 0.6;
const RADIO_OCUPADO = 0.34;
const DISTANCIA_BLOQUEO = 0.42;
const INTENTOS = 70;
const RAYOS_MAXIMOS = 10;
const RINCON_ACOGEDOR = 0.16;
const VISITA_MILA = [0.42, 0.85];
const VISITA_PERRO = [0.45, 0.8];
const PROBABILIDAD_VISITAR_PERRO = 0.3;

function distancia(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function triangulosDe(raiz, incluir) {
  raiz.updateMatrixWorld(true);
  const lista = [];
  const vertice = new Vector3();
  raiz.traverse((objeto) => {
    if (!objeto.isMesh || !incluir(objeto)) return;
    const posiciones = objeto.geometry.attributes.position;
    const indices = objeto.geometry.index;
    const cuenta = indices ? indices.count : posiciones.count;
    for (let k = 0; k < cuenta; k += 1) {
      vertice
        .fromBufferAttribute(posiciones, indices ? indices.getX(k) : k)
        .applyMatrix4(objeto.matrixWorld);
      lista.push(vertice.x, vertice.y, vertice.z);
    }
  });
  return new Float32Array(lista);
}

export function crearNavegadorQuieto(referencia) {
  return {
    visible: () => true,
    destino: () => null,
    camino: () => null,
    bloqueado: () => false,
    mirarA: (tipo, cuerpo) => {
      if (tipo !== "camara" || !referencia.camara) return null;
      const { x, z } = referencia.camara.position;
      return Math.atan2(x - cuerpo.x, z - cuerpo.z);
    },
    altura: () => 0,
  };
}

export function crearNavegadorRincon({
  suelo,
  rincon,
  referencia,
  perros,
  propio,
  datos,
  mila,
  casa,
  aleatorio = Math.random,
}) {
  const rayo = new Raycaster();
  const punto = new Vector3();
  const proyectado = new Vector3();
  const direccion = new Vector3();
  const radio = datos.radio + HOLGURA_EXTRA;

  function otros() {
    const lista = [];
    for (const [nombre, cuerpo] of perros) if (nombre !== propio) lista.push(cuerpo);
    return lista;
  }

  function tapaAMila(x, z, camara) {
    if (!mila) return false;
    const hx = camara.position.x - mila.x;
    const hz = camara.position.z - mila.z;
    const largo2 = hx * hx + hz * hz;
    if (largo2 < 1e-6) return false;
    const t = ((x - mila.x) * hx + (z - mila.z) * hz) / largo2;
    if (t <= 0 || t >= 1) return false;
    return Math.hypot(x - (mila.x + hx * t), z - (mila.z + hz * t)) < PASILLO_MILA;
  }

  function enCuadro(x, z) {
    const camara = referencia.camara;
    if (!camara) return true;
    if (tapaAMila(x, z, camara)) return false;
    punto.set(x, suelo.alturaEn(x, z) + ALTURA_VISTA, z);
    if (punto.distanceTo(camara.position) < DISTANCIA_MINIMA_CAMARA) return false;
    const margen = referencia.vertical ? MARGENES.vertical : MARGENES.ancho;
    proyectado.copy(punto).project(camara);
    if (proyectado.z > 1 || Math.abs(proyectado.x) > margen.x) return false;
    if (proyectado.y > margen.arriba || proyectado.y < -margen.abajo) return false;
    punto.y = suelo.alturaEn(x, z);
    proyectado.copy(punto).project(camara);
    return proyectado.y >= -margen.pies;
  }

  function despejado(x, z) {
    const camara = referencia.camara;
    if (!camara) return true;
    punto.set(x, suelo.alturaEn(x, z) + ALTURA_VISTA, z);
    const lejania = punto.distanceTo(camara.position);
    direccion.copy(punto).sub(camara.position).normalize();
    rayo.set(camara.position, direccion);
    rayo.far = lejania - 0.2;
    return rayo.intersectObject(rincon, true).length === 0;
  }

  function visible(x, z) {
    return enCuadro(x, z) && despejado(x, z);
  }

  function separado(p) {
    for (const otro of otros()) {
      if (distancia(p, otro) < SEPARACION_PERROS) return false;
      if (otro.destino && distancia(p, otro.destino) < SEPARACION_PERROS) return false;
    }
    return true;
  }

  function buscar(filtro) {
    const libres = suelo.libres(radio);
    if (!libres.length) return null;
    let reserva = null;
    let rayos = 0;
    for (let intento = 0; intento < INTENTOS && rayos < RAYOS_MAXIMOS; intento += 1) {
      const candidato = suelo.centro(libres[Math.floor(aleatorio() * libres.length)]);
      if (!filtro(candidato) || !separado(candidato)) continue;
      if (!enCuadro(candidato.x, candidato.z)) continue;
      reserva ??= candidato;
      rayos += 1;
      if (despejado(candidato.x, candidato.z)) return candidato;
    }
    return reserva;
  }

  function enAnillo(centro, [minimo, maximo]) {
    return (p) => {
      const d = distancia(p, centro);
      return d >= minimo && d <= maximo;
    };
  }

  function destino(tarea, cuerpo) {
    if (tarea.destino === "libre") {
      return buscar((p) => {
        const d = distancia(p, cuerpo);
        return d > 0.5 && d < 2.2;
      });
    }
    if (tarea.destino === "lejos") return buscar((p) => distancia(p, cuerpo) > 1);
    if (tarea.destino === "compania") {
      const amigos = otros();
      const amigo =
        amigos.length && aleatorio() < PROBABILIDAD_VISITAR_PERRO
          ? amigos[Math.floor(aleatorio() * amigos.length)]
          : null;
      const centro = amigo ?? mila;
      if (!centro) return null;
      tarea.compania = { x: centro.x, z: centro.z };
      return buscar(enAnillo(centro, amigo ? VISITA_PERRO : VISITA_MILA));
    }
    if (tarea.destino === "rincon") {
      if (
        casa &&
        suelo.holgura(casa.x, casa.z) >= datos.radio &&
        separado(casa) &&
        visible(casa.x, casa.z)
      ) {
        return { x: casa.x, z: casa.z };
      }
      return buscar((p) => suelo.holgura(p.x, p.z) < radio + RINCON_ACOGEDOR);
    }
    return null;
  }

  function camino(cuerpo, hasta) {
    const ocupados = otros().map((otro) => ({ x: otro.x, z: otro.z, radio: RADIO_OCUPADO }));
    return suelo.buscarCamino(cuerpo, hasta, datos.radio, ocupados);
  }

  function bloqueado(cuerpo, siguiente) {
    const haciaX = siguiente.x - cuerpo.x;
    const haciaZ = siguiente.z - cuerpo.z;
    const largo = Math.hypot(haciaX, haciaZ) || 1;
    for (const otro of otros()) {
      const dx = otro.x - cuerpo.x;
      const dz = otro.z - cuerpo.z;
      const d = Math.hypot(dx, dz);
      if (d < DISTANCIA_BLOQUEO && (dx * haciaX + dz * haciaZ) / (d * largo || 1) > 0.2) {
        return true;
      }
    }
    return false;
  }

  function mirarA(tipo, cuerpo, tarea) {
    if (tipo === "camara" && referencia.camara) {
      const { x, z } = referencia.camara.position;
      return Math.atan2(x - cuerpo.x, z - cuerpo.z);
    }
    const objetivo = tipo === "compania" ? (tarea?.compania ?? mila) : null;
    if (!objetivo) return null;
    return Math.atan2(objetivo.x - cuerpo.x, objetivo.z - cuerpo.z);
  }

  return {
    visible,
    destino,
    camino,
    bloqueado,
    mirarA,
    altura: (x, z) => suelo.alturaEn(x, z),
  };
}
