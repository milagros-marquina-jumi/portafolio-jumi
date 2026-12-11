import { crearActividad, elegirActividad, reaccionAlClic } from "./cerebroPerro";

const LLEGADA_FINAL = 0.05;
const LLEGADA_INTERMEDIA = 0.12;
const GIRO = { Caminar: 2.6, Trotar: 3.6 };
const GIRO_QUIETO = 2.4;
const TOLERANCIA_GIRO = 0.12;
const GIRO_SENTADO_MAXIMO = 0.5;
const PAUSA = [0.8, 2.6];
const ESPERA_ATASCO = 1.4;
const RITMO_GIRO_QUIETO = 0.6;
const RITMO_MINIMO = 0.4;

function normalizar(angulo) {
  return Math.atan2(Math.sin(angulo), Math.cos(angulo));
}

function enRango([minimo, maximo], aleatorio) {
  return minimo + (maximo - minimo) * aleatorio();
}

export function rumbo(desde, hacia) {
  return Math.atan2(hacia.x - desde.x, hacia.z - desde.z);
}

export function crearPaseo({
  animador,
  navegador,
  datos,
  cuerpo,
  inicio,
  aleatorio = Math.random,
}) {
  const s = {
    tarea: null,
    fase: "pausa",
    reloj: inicio?.restante ?? enRango(PAUSA, aleatorio),
    camino: [],
    destino: null,
    rumboObjetivo: null,
    atasco: 0,
    anterior: null,
    caminando: null,
    forzada: inicio?.siguiente ?? null,
  };

  animador.alDesplazar = (x, z) => {
    const seno = Math.sin(cuerpo.yaw);
    const coseno = Math.cos(cuerpo.yaw);
    cuerpo.x += x * coseno + z * seno;
    cuerpo.z += -x * seno + z * coseno;
  };

  if (inicio) {
    s.tarea = { tipo: "inicio", postura: animador.postura, clip: null };
    s.fase = "actividad";
  }

  function terminar() {
    s.anterior = s.tarea?.tipo ?? null;
    s.tarea = null;
    s.camino = [];
    s.destino = null;
    cuerpo.destino = null;
    s.caminando = null;
    s.fase = "pausa";
    s.reloj = animador.postura === "pie" ? enRango(PAUSA, aleatorio) : 0;
  }

  function planificar(destino) {
    const camino = destino ? navegador.camino(cuerpo, destino) : null;
    if (!camino?.length) return false;
    s.camino = camino;
    s.destino = destino;
    cuerpo.destino = destino;
    return true;
  }

  function prepararMirada() {
    s.rumboObjetivo = s.tarea.mirar ? navegador.mirarA(s.tarea.mirar, cuerpo, s.tarea) : null;
    s.fase = "girar";
  }

  function empezar(tarea) {
    s.tarea = tarea;
    s.atasco = 0;
    if (tarea.destino && planificar(navegador.destino(tarea, cuerpo))) {
      s.fase = "caminar";
      return;
    }
    if (!tarea.clip) {
      terminar();
      return;
    }
    prepararMirada();
  }

  function caminar(delta) {
    if (animador.postura !== "pie" || animador.enTransicion) {
      animador.irAPostura("pie");
      return;
    }
    const tipo = s.tarea.desplazamiento ?? "Caminar";
    const siguiente = s.camino[0];
    if (!siguiente) {
      s.caminando = null;
      animador.reproducir("Respirar");
      if (s.tarea.clip) prepararMirada();
      else terminar();
      return;
    }
    const dx = siguiente.x - cuerpo.x;
    const dz = siguiente.z - cuerpo.z;
    const distancia = Math.hypot(dx, dz);
    const llegada = s.camino.length === 1 ? LLEGADA_FINAL : LLEGADA_INTERMEDIA;
    if (distancia < llegada) {
      s.camino.shift();
      return;
    }
    if (navegador.bloqueado(cuerpo, siguiente)) {
      s.atasco += delta;
      if (s.caminando) {
        s.caminando = null;
        animador.reproducir("Respirar");
      }
      if (s.atasco > ESPERA_ATASCO) {
        s.atasco = 0;
        if (!planificar(s.destino)) terminar();
      }
      return;
    }
    s.atasco = 0;
    const diferencia = normalizar(Math.atan2(dx, dz) - cuerpo.yaw);
    const giro = (GIRO[tipo] ?? GIRO.Caminar) * delta;
    cuerpo.yaw = normalizar(cuerpo.yaw + Math.max(-giro, Math.min(giro, diferencia)));
    const alineacion = Math.max(0.15, Math.cos(Math.min(Math.abs(diferencia), Math.PI / 2)));
    const ritmo = Math.max(RITMO_MINIMO, alineacion);
    if (s.caminando !== tipo || Math.abs(animador.estado.accion?.timeScale - ritmo) > 0.05) {
      animador.reproducir(tipo, ritmo);
      s.caminando = tipo;
    }
    const avance = Math.min(distancia, (datos.velocidad[tipo] ?? 0.2) * alineacion * delta);
    cuerpo.x += Math.sin(cuerpo.yaw) * avance;
    cuerpo.z += Math.cos(cuerpo.yaw) * avance;
  }

  function girar(delta) {
    if (s.rumboObjetivo === null) {
      s.fase = "postura";
      return;
    }
    const diferencia = normalizar(s.rumboObjetivo - cuerpo.yaw);
    if (Math.abs(diferencia) < TOLERANCIA_GIRO) {
      s.rumboObjetivo = null;
      if (animador.postura === "pie") animador.reproducir("Respirar");
      s.fase = "postura";
      return;
    }
    if (animador.postura !== "pie") {
      if (Math.abs(diferencia) < GIRO_SENTADO_MAXIMO) {
        s.rumboObjetivo = null;
        s.fase = "postura";
        return;
      }
      animador.irAPostura("pie");
      return;
    }
    if (animador.enTransicion) return;
    animador.reproducir("Caminar", RITMO_GIRO_QUIETO);
    const giro = GIRO_QUIETO * delta;
    cuerpo.yaw = normalizar(cuerpo.yaw + Math.max(-giro, Math.min(giro, diferencia)));
  }

  function adoptarPostura() {
    animador.irAPostura(s.tarea.postura);
    if (animador.enTransicion || animador.postura !== s.tarea.postura) return;
    animador.reproducir(s.tarea.clip);
    s.reloj = s.tarea.duracion;
    s.fase = "actividad";
  }

  function actualizar(delta) {
    if (s.fase === "pausa") {
      if (animador.postura === "pie" && !animador.enTransicion) animador.reproducir("Respirar");
      s.reloj -= delta;
      if (s.reloj > 0) return;
      const forzada = s.forzada;
      s.forzada = null;
      empezar(
        forzada
          ? crearActividad(forzada, aleatorio)
          : elegirActividad(datos.gustos, s.anterior, aleatorio)
      );
      return;
    }
    if (s.fase === "caminar") caminar(delta);
    else if (s.fase === "girar") girar(delta);
    else if (s.fase === "postura") adoptarPostura();
    else if (s.fase === "actividad") {
      s.reloj -= delta;
      if (s.reloj <= 0) terminar();
    }
  }

  function reaccionar() {
    if (s.tarea?.tipo === "reaccion") return;
    s.anterior = s.tarea?.tipo ?? s.anterior;
    s.camino = [];
    s.destino = null;
    cuerpo.destino = null;
    s.caminando = null;
    s.tarea = { ...reaccionAlClic(aleatorio), tipo: "reaccion" };
    prepararMirada();
  }

  function adelantar(segundos) {
    if (s.fase === "pausa" || s.fase === "actividad") s.reloj = Math.min(s.reloj, segundos);
  }

  function recolocar(x, z) {
    cuerpo.x = x;
    cuerpo.z = z;
    terminar();
  }

  return { estado: s, actualizar, reaccionar, adelantar, recolocar };
}
