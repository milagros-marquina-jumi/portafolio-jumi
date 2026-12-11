import { LoopOnce, LoopRepeat } from "three";
import { POSTURA_DE_CLIP, TRANSICION_DE_POSTURA } from "./datosPerros";

const FUNDIDO = 0.25;
const FUNDIDO_TRANSICION = 0.2;
const REPOSO_DE_PIE = "Respirar";

function pistaDeRaiz(clip, nombreRaiz) {
  return clip?.tracks.find((pista) => pista.name === `${nombreRaiz}.position`) ?? null;
}

export function desplazamientoDeRaiz(clipTransicion, clipBucle, nombreRaiz, reposo = null) {
  const pistaFin = pistaDeRaiz(clipTransicion, nombreRaiz);
  const pistaInicio = pistaDeRaiz(clipBucle, nombreRaiz);
  if (!pistaFin && !pistaInicio) return { x: 0, z: 0 };
  const n = pistaFin?.values.length ?? 0;
  const fin = pistaFin ? pistaFin.values.slice(n - 3, n) : reposo;
  const inicio = pistaInicio ? pistaInicio.values.slice(0, 3) : reposo;
  if (!fin || !inicio) return { x: 0, z: 0 };
  return { x: fin[0] - inicio[0], z: fin[2] - inicio[2] };
}

export function crearAnimador(mezclador, clips, nombreRaiz) {
  const porNombre = new Map(clips.map((clip) => [clip.name, clip]));
  const acciones = new Map();
  const desplazamientos = {};
  const reposo = mezclador.getRoot()?.getObjectByName?.(nombreRaiz)?.position.toArray() ?? null;
  for (const [postura, { clip, bucle }] of Object.entries(TRANSICION_DE_POSTURA)) {
    desplazamientos[postura] = desplazamientoDeRaiz(
      porNombre.get(clip),
      porNombre.get(bucle),
      nombreRaiz,
      reposo
    );
  }
  const estado = {
    postura: "pie",
    clip: null,
    accion: null,
    transicion: null,
    alDesplazar: null,
  };

  function accionDe(nombre) {
    if (!acciones.has(nombre)) acciones.set(nombre, mezclador.clipAction(porNombre.get(nombre)));
    return acciones.get(nombre);
  }

  function desplazar(postura, signo) {
    const { x, z } = desplazamientos[postura];
    if (x || z) estado.alDesplazar?.(x * signo, z * signo);
  }

  function cambiarA(nombre, fundido) {
    const nueva = accionDe(nombre);
    const anterior = estado.accion;
    if (anterior === nueva) return;
    nueva.reset();
    nueva.setLoop(LoopRepeat, Number.POSITIVE_INFINITY);
    nueva.timeScale = 1;
    nueva.play();
    if (anterior) {
      if (fundido > 0) anterior.crossFadeTo(nueva, fundido, false);
      else anterior.stop();
    }
    estado.accion = nueva;
    estado.clip = nombre;
  }

  function iniciarTransicion(postura, reversa, destino) {
    const { clip } = TRANSICION_DE_POSTURA[postura];
    const nueva = accionDe(clip);
    const anterior = estado.accion;
    nueva.reset();
    nueva.setLoop(LoopOnce, 1);
    nueva.clampWhenFinished = true;
    nueva.timeScale = reversa ? -1 : 1;
    if (reversa) nueva.time = porNombre.get(clip).duration;
    nueva.play();
    if (reversa) {
      anterior?.stop();
      desplazar(postura, -1);
    } else if (anterior && anterior !== nueva) {
      anterior.crossFadeTo(nueva, FUNDIDO_TRANSICION, false);
    }
    estado.accion = nueva;
    estado.clip = clip;
    estado.transicion = { postura, reversa, destino, accion: nueva };
  }

  function tiene(nombre) {
    return porNombre.has(nombre);
  }

  function iniciarEn(nombre) {
    estado.postura = POSTURA_DE_CLIP[nombre] ?? "pie";
    cambiarA(nombre, 0);
  }

  function irAPostura(destino) {
    if (estado.transicion) {
      estado.transicion.destino = destino;
      return;
    }
    if (estado.postura === destino) return;
    if (estado.postura !== "pie") iniciarTransicion(estado.postura, true, destino);
    else if (TRANSICION_DE_POSTURA[destino] && tiene(TRANSICION_DE_POSTURA[destino].clip)) {
      iniciarTransicion(destino, false, destino);
    }
  }

  function reproducir(nombre, velocidad = 1) {
    if (estado.transicion || !tiene(nombre)) return false;
    if (POSTURA_DE_CLIP[nombre] !== estado.postura) return false;
    cambiarA(nombre, FUNDIDO);
    estado.accion.timeScale = velocidad;
    return true;
  }

  function actualizar() {
    const transicion = estado.transicion;
    if (!transicion?.accion.paused) return;
    estado.transicion = null;
    if (transicion.reversa) {
      estado.postura = "pie";
      cambiarA(REPOSO_DE_PIE, 0);
      if (transicion.destino !== "pie") irAPostura(transicion.destino);
      return;
    }
    estado.postura = transicion.postura;
    cambiarA(TRANSICION_DE_POSTURA[transicion.postura].bucle, 0);
    desplazar(transicion.postura, 1);
    if (transicion.destino !== transicion.postura) irAPostura(transicion.destino);
  }

  return {
    estado,
    tiene,
    iniciarEn,
    irAPostura,
    reproducir,
    actualizar,
    get postura() {
      return estado.postura;
    },
    get enTransicion() {
      return estado.transicion !== null;
    },
    get posturaVisible() {
      const transicion = estado.transicion;
      if (!transicion) return estado.postura;
      return transicion.reversa ? "pie" : transicion.postura;
    },
    set alDesplazar(funcion) {
      estado.alDesplazar = funcion;
    },
  };
}
