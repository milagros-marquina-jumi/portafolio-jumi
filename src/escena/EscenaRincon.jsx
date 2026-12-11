import { Canvas, createPortal, useFrame, useLoader, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Box3, Color, MathUtils, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import LimiteDeError from "../components/LimiteDeError";
import { esPantallaPequena } from "../utils/soporte3D";
import { prepararHorneado, unirHorneadoAlterno } from "./horneadoRincon";
import IluminacionRincon from "./IluminacionRincon";
import Mascotas from "./Mascotas";
import { configurarCargador, EXPOSICION, RUTA_COHETE } from "./modelosEscena";
import Personaje from "./Personaje";

const RUTAS_RINCON = {
  dia: new URL("../assets/models/rincon-dia.glb", import.meta.url).href,
  noche: new URL("../assets/models/rincon-noche.glb", import.meta.url).href,
};
const RUTA_PERSONAJE = new URL("../assets/models/personaje.glb", import.meta.url).href;
const ARCHIVOS_CON_PROGRESO = 3;
const FOV_HORIZONTAL_BASE = 39.6;
const ASPECTO_BASE = 16 / 9;
const DURACION_VUELO = 1.5;
const ALTURA_ARCO = 0.18;
const AMPLITUD_PARALAJE = 0.045;
const SUAVIDAD_PARALAJE = 2.5;
const ESCALA_COHETE = 0.7;
const DURACION_SALTO = 0.9;
const GIRO_COHETE = 0.6;
const VUELTA = Math.PI * 2;
const DESDE_PANTALLA = new Vector3(0.1, 0.16, 0.74);
const ARRIBA = new Vector3(0, 1, 0);
const ENCUADRES = {
  ancho: {
    objetivoAlejado: new Vector3(-0.325, 0.455, -0.715),
    distanciaAlejada: 1.975,
    objetivoLejano: new Vector3(-0.25, 0.35, -0.55),
    distanciaLejana: 1.75,
    objetivoCerca: new Vector3(0, 0, 0),
    distanciaCerca: 1,
  },
  vertical: {
    objetivoAlejado: new Vector3(-0.77, -0.16, -0.15),
    distanciaAlejada: 1.28,
    objetivoLejano: new Vector3(0.08, -0.26, 0.08),
    distanciaLejana: 0.68,
    objetivoCerca: new Vector3(0.1, -0.24, 0.12),
    distanciaCerca: 0.44,
  },
};
const ACERCAMIENTO_INICIAL = 0.12;
const ACERCAMIENTO_MINIMO = -0.3;
const ORBITA_ALEJADA = 0.3;
const SENSIBILIDAD_RUEDA = 0.0009;
const SENSIBILIDAD_ARRASTRE = 0.0035;
const SENSIBILIDAD_PELLIZCO = 0.004;
const SENSIBILIDAD_VERTICAL = 0.0025;
const ORBITA_MIN = -0.72;
const ORBITA_MAX = 0.72;
const INCLINACION_MIN = -0.1;
const INCLINACION_MAX = 0.3;
const SENSIBILIDAD_INCLINACION = 0.002;
const FRENADO_INERCIA = 3.2;
const ESPERA_DERIVA = 5;
const AMPLITUD_DERIVA = 0.09;
const SUAVIDAD_CAMARA = 3;
const ARRASTRE_MAXIMO_CLIC = 8;
const PANTALLA_PEQUENA = esPantallaPequena();
const COLOR_DIA = new Color("#ffffff");
const COLOR_NOCHE = new Color("#8a8ca8");

const progresoArchivos = new Map();

function seguirProgreso(ruta, alProgreso) {
  return (evento) => {
    if (!evento.total) return;
    progresoArchivos.set(ruta, evento.loaded / evento.total);
    let suma = 0;
    for (const valor of progresoArchivos.values()) suma += valor;
    alProgreso?.(Math.min(0.99, suma / ARCHIVOS_CON_PROGRESO));
  };
}

function desdeBlender([x, y, z]) {
  return new Vector3(x, z, -y);
}

function seccionDe(objeto) {
  let actual = objeto;
  while (actual) {
    if (actual.userData?.seccion) return actual.userData.seccion;
    actual = actual.parent;
  }
  return null;
}

function posePrincipal(escena) {
  escena.updateMatrixWorld(true);
  const nodo = escena.getObjectByName("Cam_Principal");
  if (!nodo?.userData?.objetivo) return null;
  return {
    posicion: nodo.getWorldPosition(new Vector3()),
    objetivo: desdeBlender(nodo.userData.objetivo),
  };
}

function posePantalla(pantalla) {
  pantalla.updateWorldMatrix(true, false);
  const objetivo = new Box3().setFromObject(pantalla).getCenter(new Vector3());
  return { posicion: objetivo.clone().add(DESDE_PANTALLA), objetivo };
}

const puntoProyectado = new Vector3();

function rectPantalla(pantalla, camara, tamano) {
  camara.updateMatrixWorld(true);
  pantalla.updateWorldMatrix(true, false);
  if (!pantalla.geometry.boundingBox) pantalla.geometry.computeBoundingBox();
  const { min, max } = pantalla.geometry.boundingBox;
  let izquierda = Number.POSITIVE_INFINITY;
  let derecha = Number.NEGATIVE_INFINITY;
  let arriba = Number.POSITIVE_INFINITY;
  let abajo = Number.NEGATIVE_INFINITY;
  for (const x of [min.x, max.x]) {
    for (const y of [min.y, max.y]) {
      for (const z of [min.z, max.z]) {
        puntoProyectado.set(x, y, z).applyMatrix4(pantalla.matrixWorld).project(camara);
        const px = ((puntoProyectado.x + 1) / 2) * tamano.width;
        const py = ((1 - puntoProyectado.y) / 2) * tamano.height;
        izquierda = Math.min(izquierda, px);
        derecha = Math.max(derecha, px);
        arriba = Math.min(arriba, py);
        abajo = Math.max(abajo, py);
      }
    }
  }
  return {
    izquierda: Math.max(0, izquierda),
    derecha: Math.max(0, tamano.width - derecha),
    arriba: Math.max(0, arriba),
    abajo: Math.max(0, tamano.height - abajo),
  };
}

function rectDistinto(a, b) {
  if (!a || !b) return true;
  return ["izquierda", "derecha", "arriba", "abajo"].some(
    (lado) => Math.abs(a[lado] - b[lado]) > 1
  );
}

function fovVertical(aspecto) {
  const mitadHorizontal = MathUtils.degToRad(FOV_HORIZONTAL_BASE / 2);
  const paraAncho = 2 * Math.atan(Math.tan(mitadHorizontal) / aspecto);
  const paraAlto = 2 * Math.atan(Math.tan(mitadHorizontal) / ASPECTO_BASE);
  return MathUtils.radToDeg(Math.max(paraAncho, paraAlto));
}

function encuadreDe(tamano) {
  return tamano.width / tamano.height < 0.85 ? ENCUADRES.vertical : ENCUADRES.ancho;
}

function poseInicio(principal, encuadre, acercamiento, orbita, inclinacion = 0) {
  const brazoBase = principal.posicion.clone().sub(principal.objetivo);
  const objetivoLejano = principal.objetivo.clone().add(encuadre.objetivoLejano);
  const posicionLejana = objetivoLejano
    .clone()
    .addScaledVector(brazoBase, encuadre.distanciaLejana);
  let objetivo;
  let posicion;
  if (acercamiento >= 0) {
    const objetivoCerca = principal.objetivo.clone().add(encuadre.objetivoCerca);
    const posicionCerca = objetivoCerca.clone().addScaledVector(brazoBase, encuadre.distanciaCerca);
    objetivo = objetivoLejano.lerp(objetivoCerca, acercamiento);
    posicion = posicionLejana.lerp(posicionCerca, acercamiento);
  } else {
    const objetivoAlejado = principal.objetivo.clone().add(encuadre.objetivoAlejado);
    const posicionAlejada = objetivoAlejado
      .clone()
      .addScaledVector(brazoBase, encuadre.distanciaAlejada);
    const alejamiento = acercamiento / ACERCAMIENTO_MINIMO;
    objetivo = objetivoLejano.lerp(objetivoAlejado, alejamiento);
    posicion = posicionLejana.lerp(posicionAlejada, alejamiento);
  }
  const brazo = posicion.sub(objetivo).applyAxisAngle(ARRIBA, orbita);
  if (inclinacion) {
    brazo.applyAxisAngle(new Vector3().crossVectors(brazo, ARRIBA).normalize(), inclinacion);
  }
  return { posicion: objetivo.clone().add(brazo), objetivo };
}

function limitarAcercamiento(valor) {
  return MathUtils.clamp(valor, ACERCAMIENTO_MINIMO, 1);
}

function limitarOrbita(valor, acercamiento = 1) {
  const avance = MathUtils.clamp(
    (acercamiento - ACERCAMIENTO_MINIMO) / (ACERCAMIENTO_INICIAL - ACERCAMIENTO_MINIMO),
    0,
    1
  );
  const factor = MathUtils.lerp(ORBITA_ALEJADA, 1, avance);
  return MathUtils.clamp(valor, ORBITA_MIN * factor, ORBITA_MAX * factor);
}

function ahoraEnSegundos() {
  return performance.now() / 1000;
}

function useControlInicio(activo, lienzo) {
  const control = useRef({
    acercamiento: ACERCAMIENTO_INICIAL,
    orbita: 0,
    inclinacion: 0,
    inercia: 0,
    arrastrando: false,
    ultimaInteraccion: 0,
  });

  useEffect(() => {
    if (!activo) return undefined;
    const punteros = new Map();
    let gesto = null;

    const distanciaDedos = () => {
      const [a, b] = [...punteros.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const iniciarGesto = () => {
      const c = control.current;
      c.arrastrando = punteros.size > 0;
      if (punteros.size >= 2) {
        gesto = { tipo: "pellizco", distancia: distanciaDedos(), acercamiento: c.acercamiento };
        return;
      }
      const [puntero] = [...punteros.values()];
      gesto = puntero
        ? {
            tipo: "arrastre",
            ...puntero,
            orbita: c.orbita,
            acercamiento: c.acercamiento,
            inclinacion: c.inclinacion,
            tiempo: ahoraEnSegundos(),
          }
        : null;
    };

    const alRueda = (evento) => {
      const c = control.current;
      c.acercamiento = limitarAcercamiento(c.acercamiento + evento.deltaY * SENSIBILIDAD_RUEDA);
      c.ultimaInteraccion = ahoraEnSegundos();
    };

    const alBajar = (evento) => {
      punteros.set(evento.pointerId, {
        x: evento.clientX,
        y: evento.clientY,
        tactil: evento.pointerType !== "mouse",
      });
      control.current.inercia = 0;
      control.current.ultimaInteraccion = ahoraEnSegundos();
      iniciarGesto();
    };

    const moverArrastre = (puntero) => {
      const c = control.current;
      const ahora = ahoraEnSegundos();
      const nueva = limitarOrbita(
        gesto.orbita - (puntero.x - gesto.x) * SENSIBILIDAD_ARRASTRE,
        c.acercamiento
      );
      const instante = (nueva - c.orbita) / Math.max(0.008, ahora - gesto.tiempo);
      c.inercia += (instante - c.inercia) * 0.5;
      c.orbita = nueva;
      c.ultimaInteraccion = ahora;
      gesto.tiempo = ahora;
      if (gesto.tactil) {
        c.acercamiento = limitarAcercamiento(
          gesto.acercamiento - (puntero.y - gesto.y) * SENSIBILIDAD_VERTICAL
        );
        return;
      }
      c.inclinacion = MathUtils.clamp(
        gesto.inclinacion + (puntero.y - gesto.y) * SENSIBILIDAD_INCLINACION,
        INCLINACION_MIN,
        INCLINACION_MAX
      );
    };

    const alMover = (evento) => {
      const puntero = punteros.get(evento.pointerId);
      if (!puntero || !gesto) return;
      puntero.x = evento.clientX;
      puntero.y = evento.clientY;
      const c = control.current;
      if (gesto.tipo === "pellizco" && punteros.size >= 2) {
        c.acercamiento = limitarAcercamiento(
          gesto.acercamiento + (distanciaDedos() - gesto.distancia) * SENSIBILIDAD_PELLIZCO
        );
        c.ultimaInteraccion = ahoraEnSegundos();
        return;
      }
      if (gesto.tipo === "arrastre") moverArrastre(puntero);
    };

    const alSoltar = (evento) => {
      if (!punteros.delete(evento.pointerId)) return;
      const c = control.current;
      if (gesto?.tipo === "arrastre" && ahoraEnSegundos() - gesto.tiempo > 0.09) c.inercia = 0;
      iniciarGesto();
    };

    window.addEventListener("wheel", alRueda, { passive: true });
    lienzo.addEventListener("pointerdown", alBajar);
    window.addEventListener("pointermove", alMover);
    window.addEventListener("pointerup", alSoltar);
    window.addEventListener("pointercancel", alSoltar);
    return () => {
      window.removeEventListener("wheel", alRueda);
      lienzo.removeEventListener("pointerdown", alBajar);
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerup", alSoltar);
      window.removeEventListener("pointercancel", alSoltar);
    };
  }, [activo, lienzo]);

  return control;
}

function avanzarControl(c, s, delta, tiempo) {
  if (!c.arrastrando && Math.abs(c.inercia) > 0.001) {
    c.orbita = limitarOrbita(c.orbita + c.inercia * delta, c.acercamiento);
    c.inercia *= Math.exp(-delta * FRENADO_INERCIA);
  }
  c.orbita = limitarOrbita(c.orbita, c.acercamiento);
  const quieto = ahoraEnSegundos() - c.ultimaInteraccion > ESPERA_DERIVA;
  const deriva = quieto ? Math.sin(tiempo * 0.16) * AMPLITUD_DERIVA : 0;
  const paso = Math.min(1, delta * SUAVIDAD_CAMARA);
  s.acercamiento += (c.acercamiento - s.acercamiento) * paso;
  s.orbita += (c.orbita - s.orbita) * paso;
  s.inclinacion += (c.inclinacion - s.inclinacion) * paso;
  s.deriva += (deriva - s.deriva) * Math.min(1, delta * 0.7);
}

function RendimientoAdaptativo() {
  const { gl, setDpr } = useThree();
  const muestra = useRef({ tiempo: 0, cuadros: 0, nivel: 0 });

  useFrame((_, delta) => {
    const m = muestra.current;
    if (document.visibilityState !== "visible" || delta > 0.25) {
      m.tiempo = 0;
      m.cuadros = 0;
      return;
    }
    m.tiempo += delta;
    m.cuadros += 1;
    if (m.tiempo < 3) return;
    const fps = m.cuadros / m.tiempo;
    m.tiempo = 0;
    m.cuadros = 0;
    if (fps < 42 && m.nivel === 0) {
      setDpr(1);
      m.nivel = 1;
    } else if (fps < 30 && m.nivel === 1) {
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = true;
      m.nivel = 2;
    }
  });

  return null;
}

function CamaraGuiada({ principal, pantalla, seccion, alRectPantalla, alTerminarVuelo }) {
  const { camera: camara, size: tamano, gl } = useThree();
  const posicionBase = useRef(new Vector3());
  const objetivoBase = useRef(new Vector3());
  const puntero = useRef({ x: 0, y: 0 });
  const suave = useRef({
    acercamiento: ACERCAMIENTO_INICIAL,
    orbita: 0,
    inclinacion: 0,
    deriva: 0,
  });
  const primeraVez = useRef(true);
  const vueloActivo = useRef(false);
  const ultimoRect = useRef(null);
  const haciaPantalla = Boolean(seccion && pantalla);
  const control = useControlInicio(!seccion, gl.domElement);
  const derecha = useMemo(() => new Vector3(), []);
  const arribaLocal = useMemo(() => new Vector3(), []);
  const direccion = useMemo(() => new Vector3(), []);

  useEffect(() => {
    camara.fov = fovVertical(tamano.width / tamano.height);
    camara.near = 0.02;
    camara.far = 60;
    camara.updateProjectionMatrix();
    ultimoRect.current = null;
  }, [camara, tamano]);

  useEffect(() => {
    if (!principal) return undefined;
    const destinoActual = () =>
      haciaPantalla
        ? posePantalla(pantalla)
        : poseInicio(
            principal,
            encuadreDe(tamano),
            suave.current.acercamiento,
            suave.current.orbita + suave.current.deriva,
            suave.current.inclinacion
          );

    if (primeraVez.current) {
      primeraVez.current = false;
      const destino = destinoActual();
      posicionBase.current.copy(destino.posicion);
      objetivoBase.current.copy(destino.objetivo);
      return undefined;
    }

    const posicionInicial = posicionBase.current.clone();
    const objetivoInicial = objetivoBase.current.clone();
    const progreso = { valor: 0 };
    vueloActivo.current = true;
    const vuelo = gsap.to(progreso, {
      valor: 1,
      duration: DURACION_VUELO,
      ease: "power2.inOut",
      onUpdate: () => {
        const destino = destinoActual();
        const p = progreso.valor;
        posicionBase.current.lerpVectors(posicionInicial, destino.posicion, p);
        posicionBase.current.y += Math.sin(Math.PI * p) * ALTURA_ARCO;
        objetivoBase.current.lerpVectors(objetivoInicial, destino.objetivo, p);
      },
      onComplete: () => {
        vueloActivo.current = false;
        if (haciaPantalla) {
          camara.position.copy(posicionBase.current);
          camara.lookAt(objetivoBase.current);
          ultimoRect.current = rectPantalla(pantalla, camara, tamano);
          alRectPantalla?.(ultimoRect.current);
        }
        alTerminarVuelo?.(haciaPantalla ? "pantalla" : "inicio");
      },
    });
    return () => {
      vuelo.kill();
      vueloActivo.current = false;
    };
  }, [principal, pantalla, haciaPantalla, camara, tamano, alRectPantalla, alTerminarVuelo]);

  useFrame((estado, delta) => {
    const factor = Math.min(1, delta * SUAVIDAD_PARALAJE);
    if (!vueloActivo.current && principal) {
      if (haciaPantalla) {
        const pose = posePantalla(pantalla);
        posicionBase.current.copy(pose.posicion);
        objetivoBase.current.copy(pose.objetivo);
      } else {
        const s = suave.current;
        avanzarControl(control.current, s, delta, estado.clock.elapsedTime);
        const pose = poseInicio(
          principal,
          encuadreDe(tamano),
          s.acercamiento,
          s.orbita + s.deriva,
          s.inclinacion
        );
        posicionBase.current.copy(pose.posicion);
        objetivoBase.current.copy(pose.objetivo);
      }
    }
    const intensidad = seccion ? 0 : 1;
    puntero.current.x += (estado.pointer.x * intensidad - puntero.current.x) * factor;
    puntero.current.y += (estado.pointer.y * intensidad - puntero.current.y) * factor;
    direccion.copy(objetivoBase.current).sub(posicionBase.current);
    const distancia = direccion.length();
    direccion.normalize();
    derecha.copy(direccion).cross(ARRIBA).normalize();
    arribaLocal.copy(derecha).cross(direccion).normalize();
    const amplitud = distancia * AMPLITUD_PARALAJE;
    camara.position
      .copy(posicionBase.current)
      .addScaledVector(derecha, puntero.current.x * amplitud)
      .addScaledVector(arribaLocal, puntero.current.y * amplitud * 0.6);
    camara.lookAt(objetivoBase.current);
    if (haciaPantalla && !vueloActivo.current) {
      const rect = rectPantalla(pantalla, camara, tamano);
      if (rectDistinto(rect, ultimoRect.current)) {
        ultimoRect.current = rect;
        alRectPantalla?.(rect);
      }
    }
  });

  return null;
}

function materialesCohete(escena) {
  const materiales = new Set();
  escena.traverse((objeto) => {
    if (!objeto.isMesh) return;
    objeto.castShadow = true;
    materiales.add(objeto.material);
  });
  return [...materiales];
}

function CoheteMesita({ ancla, alProgreso, saltando, noche }) {
  const cohete = useLoader(
    GLTFLoader,
    RUTA_COHETE,
    configurarCargador,
    seguirProgreso(RUTA_COHETE, alProgreso)
  );
  const materiales = useMemo(() => materialesCohete(cohete.scene), [cohete]);
  const grupo = useRef(null);
  const estado = useRef({ salto: 0, proximo: 5, noche: noche ? 1 : 0, giro: 0 });

  useFrame(({ clock }, delta) => {
    const g = grupo.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    const s = estado.current;
    s.noche += ((noche ? 1 : 0) - s.noche) * Math.min(1, delta * 2.2);
    for (const material of materiales) material.color.copy(COLOR_DIA).lerp(COLOR_NOCHE, s.noche);
    if (s.salto <= 0 && (saltando || t > s.proximo)) {
      s.salto = 0.0001;
      s.proximo = t + 9 + Math.random() * 7;
    }
    if (s.salto > 0) {
      s.salto += delta / DURACION_SALTO;
      if (s.salto >= 1) s.salto = 0;
    }
    const p = s.salto;
    const aplaste = p > 0 && p < 0.18 ? 1 - Math.sin((p / 0.18) * Math.PI) * 0.14 : 1;
    g.position.y = p > 0 ? Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.08 : 0;
    g.rotation.z = p > 0 ? Math.sin(p * Math.PI * 4) * 0.09 * (1 - p) : 0;
    s.giro = (s.giro + delta * GIRO_COHETE) % VUELTA;
    const vueltaDelSalto = p > 0 ? p * p * (3 - 2 * p) * VUELTA : 0;
    g.rotation.y = s.giro + vueltaDelSalto;
    const lateral = ESCALA_COHETE * (1 + (1 - aplaste) * 0.6);
    g.scale.set(lateral, ESCALA_COHETE * aplaste, lateral);
  });

  return createPortal(
    <group ref={grupo} scale={ESCALA_COHETE}>
      <primitive object={cohete.scene} />
    </group>,
    ancla
  );
}

function HorneadoAlterno({ ruta, horneado, escena }) {
  const alterno = useLoader(GLTFLoader, ruta, configurarCargador);
  const gl = useThree((estado) => estado.gl);

  useEffect(() => {
    const { texturas } = unirHorneadoAlterno(horneado, escena, alterno.scene);
    for (const textura of texturas) gl.initTexture(textura);
  }, [horneado, escena, alterno, gl]);

  return null;
}

function Rincon({
  seccion,
  noche,
  alElegir,
  alPasarSeccion,
  alProgreso,
  alRectPantalla,
  alTerminarVuelo,
  saludando,
  resaltada,
}) {
  const [temaBase] = useState(() => (noche ? "noche" : "dia"));
  const rutaRincon = RUTAS_RINCON[temaBase];
  const rutaAlterna = RUTAS_RINCON[temaBase === "noche" ? "dia" : "noche"];
  const rincon = useLoader(
    GLTFLoader,
    rutaRincon,
    configurarCargador,
    seguirProgreso(rutaRincon, alProgreso)
  );
  const personaje = useLoader(
    GLTFLoader,
    RUTA_PERSONAJE,
    configurarCargador,
    seguirProgreso(RUTA_PERSONAJE, alProgreso)
  );

  const preparado = useMemo(
    () => ({
      horneado: prepararHorneado(rincon.scene, temaBase),
      principal: posePrincipal(rincon.scene),
      anclaCohete: rincon.scene.getObjectByName("Interactivo_Cohete"),
      anclaPersonaje: rincon.scene.getObjectByName("Ancla_Personaje"),
    }),
    [rincon, temaBase]
  );

  const pantalla = useMemo(
    () => personaje.scene.getObjectByName("PJ_Laptop_Pantalla"),
    [personaje]
  );

  const tamano = useThree((estado) => estado.size);
  const vistaReferencia = useMemo(() => {
    if (!preparado.principal) return null;
    const aspecto = tamano.width / tamano.height;
    return {
      ...poseInicio(preparado.principal, encuadreDe(tamano), ACERCAMIENTO_INICIAL, 0),
      fov: fovVertical(aspecto),
      aspecto,
    };
  }, [preparado, tamano]);

  useEffect(() => {
    alProgreso?.(1);
    return () => {
      document.body.classList.remove("cursor-escena");
      alPasarSeccion(null);
    };
  }, [alProgreso, alPasarSeccion]);

  const alPasar = (evento) => {
    const sobre = seccionDe(evento.object);
    if (!sobre) return;
    evento.stopPropagation();
    document.body.classList.add("cursor-escena");
    alPasarSeccion(sobre);
  };

  const alSalir = () => {
    document.body.classList.remove("cursor-escena");
    alPasarSeccion(null);
  };

  const alPulsar = (evento) => {
    const elegida = seccionDe(evento.object);
    if (!elegida || evento.delta > ARRASTRE_MAXIMO_CLIC) return;
    evento.stopPropagation();
    alElegir(elegida);
  };

  return (
    <>
      <IluminacionRincon escena={rincon.scene} horneado={preparado.horneado} noche={noche} />
      <group onPointerOver={alPasar} onPointerOut={alSalir} onClick={alPulsar}>
        <primitive object={rincon.scene} />
        {preparado.anclaPersonaje ? (
          <Personaje
            modelo={personaje}
            ancla={preparado.anclaPersonaje}
            mostrandoLaptop={Boolean(seccion)}
            saludando={saludando}
            noche={noche}
          />
        ) : null}
      </group>
      <LimiteDeError nombre="Mascotas" alternativa={null}>
        <Mascotas
          escena={rincon.scene}
          noche={noche}
          vista={vistaReferencia}
          alPasarSeccion={alPasarSeccion}
        />
      </LimiteDeError>
      <LimiteDeError nombre="Horneado alterno del rincón" alternativa={null}>
        <Suspense fallback={null}>
          <HorneadoAlterno ruta={rutaAlterna} horneado={preparado.horneado} escena={rincon.scene} />
        </Suspense>
      </LimiteDeError>
      {preparado.anclaCohete ? (
        <CoheteMesita
          ancla={preparado.anclaCohete}
          alProgreso={alProgreso}
          saltando={resaltada === "sobre-mi"}
          noche={noche}
        />
      ) : null}
      <CamaraGuiada
        principal={preparado.principal}
        pantalla={pantalla}
        seccion={seccion}
        alRectPantalla={alRectPantalla}
        alTerminarVuelo={alTerminarVuelo}
      />
    </>
  );
}

function EscenaRincon({
  seccion,
  pausada,
  noche,
  saludando,
  resaltada,
  alElegir,
  alPasarSeccion,
  alProgreso,
  alRectPantalla,
  alTerminarVuelo,
}) {
  return (
    <Canvas
      className="lienzo-escena"
      aria-hidden="true"
      shadows="soft"
      frameloop={pausada ? "never" : "always"}
      dpr={PANTALLA_PEQUENA ? [1, 1.5] : [1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = EXPOSICION;
      }}
    >
      <RendimientoAdaptativo />
      <Rincon
        seccion={seccion}
        noche={noche}
        resaltada={resaltada}
        alElegir={alElegir}
        alPasarSeccion={alPasarSeccion}
        alProgreso={alProgreso}
        alRectPantalla={alRectPantalla}
        alTerminarVuelo={alTerminarVuelo}
        saludando={saludando}
      />
    </Canvas>
  );
}

export default EscenaRincon;
