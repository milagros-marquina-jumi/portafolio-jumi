import { Canvas, createPortal, useFrame, useLoader, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import { Box3, MathUtils, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import IluminacionRincon from "./IluminacionRincon";
import Personaje from "./Personaje";

const RUTA_RINCON = new URL("../assets/models/rincon.glb", import.meta.url).href;
const RUTA_PERSONAJE = new URL("../assets/models/personaje.glb", import.meta.url).href;
const RUTA_COHETE = new URL("../assets/models/cohete-v4.glb", import.meta.url).href;
const ARCHIVOS = [RUTA_RINCON, RUTA_PERSONAJE, RUTA_COHETE];
const FOV_HORIZONTAL_BASE = 39.6;
const ASPECTO_BASE = 16 / 9;
const DURACION_VUELO = 1.5;
const ALTURA_ARCO = 0.18;
const AMPLITUD_PARALAJE = 0.045;
const SUAVIDAD_PARALAJE = 2.5;
const ESCALA_COHETE = 0.92;
const DESDE_PANTALLA = new Vector3(0.1, 0.16, 0.74);
const ARRIBA = new Vector3(0, 1, 0);
const OBJETIVO_PANORAMICA = new Vector3(-0.25, 0.35, -0.55);
const DISTANCIA_PANORAMICA = 1.75;
const ACERCAMIENTO_INICIAL = 0.12;
const SENSIBILIDAD_RUEDA = 0.0011;
const SENSIBILIDAD_ARRASTRE = 0.0035;
const ORBITA_MAX = 0.55;
const SUAVIDAD_CAMARA = 3;

const progresoArchivos = new Map();

function configurarCargador(cargador) {
  cargador.setMeshoptDecoder(MeshoptDecoder);
}

function seguirProgreso(ruta, alProgreso) {
  return (evento) => {
    if (!evento.total) return;
    progresoArchivos.set(ruta, evento.loaded / evento.total);
    let suma = 0;
    for (const valor of progresoArchivos.values()) suma += valor;
    alProgreso?.(Math.min(0.99, suma / ARCHIVOS.length));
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

function poseInicio(principal, acercamiento, orbita) {
  const objetivoLejano = principal.objetivo.clone().add(OBJETIVO_PANORAMICA);
  const posicionLejana = objetivoLejano
    .clone()
    .add(principal.posicion.clone().sub(principal.objetivo).multiplyScalar(DISTANCIA_PANORAMICA));
  const objetivo = objetivoLejano.lerp(principal.objetivo, acercamiento);
  const posicion = posicionLejana.lerp(principal.posicion, acercamiento);
  const brazo = posicion.sub(objetivo).applyAxisAngle(ARRIBA, orbita);
  return { posicion: objetivo.clone().add(brazo), objetivo };
}

function useControlInicio(activo, lienzo) {
  const control = useRef({ acercamiento: ACERCAMIENTO_INICIAL, orbita: 0, arrastre: null });

  useEffect(() => {
    if (!activo) return undefined;
    const alRueda = (evento) => {
      const c = control.current;
      c.acercamiento = MathUtils.clamp(c.acercamiento + evento.deltaY * SENSIBILIDAD_RUEDA, 0, 1);
    };
    const alBajar = (evento) => {
      control.current.arrastre = { x: evento.clientX, orbita: control.current.orbita };
    };
    const alMover = (evento) => {
      const arrastre = control.current.arrastre;
      if (!arrastre) return;
      const giro = (evento.clientX - arrastre.x) * SENSIBILIDAD_ARRASTRE;
      control.current.orbita = MathUtils.clamp(arrastre.orbita - giro, -ORBITA_MAX, ORBITA_MAX);
    };
    const alSoltar = () => {
      control.current.arrastre = null;
    };
    window.addEventListener("wheel", alRueda, { passive: true });
    lienzo.addEventListener("pointerdown", alBajar);
    window.addEventListener("pointermove", alMover);
    window.addEventListener("pointerup", alSoltar);
    return () => {
      window.removeEventListener("wheel", alRueda);
      lienzo.removeEventListener("pointerdown", alBajar);
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerup", alSoltar);
    };
  }, [activo, lienzo]);

  return control;
}

function CamaraGuiada({ principal, pantalla, seccion, alRectPantalla, alTerminarVuelo }) {
  const { camera: camara, size: tamano, gl } = useThree();
  const posicionBase = useRef(new Vector3());
  const objetivoBase = useRef(new Vector3());
  const puntero = useRef({ x: 0, y: 0 });
  const suave = useRef({ acercamiento: ACERCAMIENTO_INICIAL, orbita: 0 });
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
        : poseInicio(principal, suave.current.acercamiento, suave.current.orbita);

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
        const objetivo = control.current;
        const pasoCamara = Math.min(1, delta * SUAVIDAD_CAMARA);
        s.acercamiento += (objetivo.acercamiento - s.acercamiento) * pasoCamara;
        s.orbita += (objetivo.orbita - s.orbita) * pasoCamara;
        const pose = poseInicio(principal, s.acercamiento, s.orbita);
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

function CoheteRepisa({ ancla, alProgreso }) {
  const cohete = useLoader(
    GLTFLoader,
    RUTA_COHETE,
    configurarCargador,
    seguirProgreso(RUTA_COHETE, alProgreso)
  );
  const giro = useRef(null);

  useFrame(({ clock }) => {
    if (!giro.current) return;
    const tiempo = clock.getElapsedTime();
    giro.current.rotation.y = tiempo * 0.5;
    giro.current.position.y = Math.sin(tiempo * 1.6) * 0.012;
  });

  return createPortal(
    <group ref={giro} scale={ESCALA_COHETE}>
      <primitive object={cohete.scene} />
    </group>,
    ancla
  );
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
}) {
  const rincon = useLoader(
    GLTFLoader,
    RUTA_RINCON,
    configurarCargador,
    seguirProgreso(RUTA_RINCON, alProgreso)
  );
  const personaje = useLoader(
    GLTFLoader,
    RUTA_PERSONAJE,
    configurarCargador,
    seguirProgreso(RUTA_PERSONAJE, alProgreso)
  );

  const preparado = useMemo(() => {
    rincon.scene.traverse((objeto) => {
      if (!objeto.isMesh) return;
      objeto.castShadow = true;
      objeto.receiveShadow = true;
    });
    const anclaCohete = rincon.scene.getObjectByName("Interactivo_Cohete");
    if (anclaCohete) for (const hijo of [...anclaCohete.children]) anclaCohete.remove(hijo);
    return {
      principal: posePrincipal(rincon.scene),
      anclaCohete,
      anclaPersonaje: rincon.scene.getObjectByName("Ancla_Personaje"),
    };
  }, [rincon]);

  const pantalla = useMemo(
    () => personaje.scene.getObjectByName("PJ_Laptop_Pantalla"),
    [personaje]
  );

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
    if (!elegida) return;
    evento.stopPropagation();
    alElegir(elegida);
  };

  return (
    <>
      <IluminacionRincon escena={rincon.scene} noche={noche} />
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
      {preparado.anclaCohete ? (
        <CoheteRepisa ancla={preparado.anclaCohete} alProgreso={alProgreso} />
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
      shadows
      frameloop={pausada ? "never" : "always"}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <Rincon
        seccion={seccion}
        noche={noche}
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
