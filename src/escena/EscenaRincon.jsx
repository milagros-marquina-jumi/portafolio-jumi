import { Canvas, createPortal, useFrame, useLoader, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const RUTA_MODELO = `${import.meta.env.BASE_URL}assets/models/rincon.glb`;
const RUTA_COHETE = `${import.meta.env.BASE_URL}assets/models/cohete-v4.glb`;
const CAMARA_POR_SECCION = {
  principal: "Cam_Principal",
  proyectos: "Cam_Proyectos",
  "sobre-mi": "Cam_SobreMi",
  contacto: "Cam_Contacto",
};
const FOV_HORIZONTAL_BASE = 39.6;
const ASPECTO_BASE = 16 / 9;
const DESPLAZAMIENTO_PANEL = 0.42;
const DURACION_VUELO = 1.4;
const AMPLITUD_PARALAJE = 0.045;
const SUAVIDAD_PARALAJE = 2.5;
const ESCALA_COHETE = 0.92;
const ARRIBA = new Vector3(0, 1, 0);

function configurarCargador(cargador) {
  cargador.setMeshoptDecoder(MeshoptDecoder);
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

function leerPoses(escena) {
  const poses = {};
  escena.updateMatrixWorld(true);
  for (const [seccion, nombre] of Object.entries(CAMARA_POR_SECCION)) {
    const nodo = escena.getObjectByName(nombre);
    if (!nodo?.userData?.objetivo) continue;
    poses[seccion] = {
      posicion: nodo.getWorldPosition(new Vector3()),
      objetivo: desdeBlender(nodo.userData.objetivo),
    };
  }
  return poses;
}

function fovVertical(aspecto) {
  const mitadHorizontal = MathUtils.degToRad(FOV_HORIZONTAL_BASE / 2);
  const paraAncho = 2 * Math.atan(Math.tan(mitadHorizontal) / aspecto);
  const paraAlto = 2 * Math.atan(Math.tan(mitadHorizontal) / ASPECTO_BASE);
  return MathUtils.radToDeg(Math.max(paraAncho, paraAlto));
}

function poseConPanel(pose, camara, aspecto) {
  const posicion = pose.posicion.clone();
  const objetivo = pose.objetivo.clone();
  const direccion = objetivo.clone().sub(posicion);
  const distancia = direccion.length();
  const derecha = direccion.normalize().cross(ARRIBA).normalize();
  const mitadAncho = distancia * Math.tan(MathUtils.degToRad(camara.fov / 2)) * aspecto;
  const desplazamiento = derecha.multiplyScalar(mitadAncho * DESPLAZAMIENTO_PANEL);
  return { posicion: posicion.add(desplazamiento), objetivo: objetivo.add(desplazamiento) };
}

function CamaraGuiada({ poses, seccion }) {
  const { camera: camara, size: tamano } = useThree();
  const posicionBase = useRef(new Vector3());
  const objetivoBase = useRef(new Vector3());
  const puntero = useRef({ x: 0, y: 0 });
  const primeraVez = useRef(true);
  const derecha = useMemo(() => new Vector3(), []);
  const arribaLocal = useMemo(() => new Vector3(), []);
  const direccion = useMemo(() => new Vector3(), []);

  useEffect(() => {
    const aspecto = tamano.width / tamano.height;
    camara.fov = fovVertical(aspecto);
    camara.near = 0.02;
    camara.far = 60;
    camara.updateProjectionMatrix();

    const base = poses[seccion ?? "principal"] ?? poses.principal;
    if (!base) return undefined;
    const destino = seccion ? poseConPanel(base, camara, aspecto) : base;

    if (primeraVez.current) {
      primeraVez.current = false;
      posicionBase.current.copy(destino.posicion);
      objetivoBase.current.copy(destino.objetivo);
      return undefined;
    }

    const posicionInicial = posicionBase.current.clone();
    const objetivoInicial = objetivoBase.current.clone();
    const progreso = { valor: 0 };
    const vuelo = gsap.to(progreso, {
      valor: 1,
      duration: DURACION_VUELO,
      ease: "power2.inOut",
      onUpdate: () => {
        posicionBase.current.lerpVectors(posicionInicial, destino.posicion, progreso.valor);
        objetivoBase.current.lerpVectors(objetivoInicial, destino.objetivo, progreso.valor);
      },
    });
    return () => vuelo.kill();
  }, [poses, seccion, camara, tamano.width, tamano.height]);

  useFrame((estado, delta) => {
    const factor = Math.min(1, delta * SUAVIDAD_PARALAJE);
    puntero.current.x += (estado.pointer.x - puntero.current.x) * factor;
    puntero.current.y += (estado.pointer.y - puntero.current.y) * factor;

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
  });

  return null;
}

function CoheteRepisa({ ancla }) {
  const cohete = useLoader(GLTFLoader, RUTA_COHETE, configurarCargador);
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

function Rincon({ seccion, alElegir, alPasarSeccion }) {
  const modelo = useLoader(GLTFLoader, RUTA_MODELO, configurarCargador);
  const poses = useMemo(() => leerPoses(modelo.scene), [modelo]);
  const anclaCohete = useMemo(() => {
    const ancla = modelo.scene.getObjectByName("Interactivo_Cohete");
    if (!ancla) return null;
    for (const hijo of [...ancla.children]) ancla.remove(hijo);
    return ancla;
  }, [modelo]);

  useEffect(
    () => () => {
      document.body.classList.remove("cursor-escena");
      alPasarSeccion(null);
    },
    [alPasarSeccion]
  );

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
      <primitive
        object={modelo.scene}
        onPointerOver={alPasar}
        onPointerOut={alSalir}
        onClick={alPulsar}
      />
      {anclaCohete ? <CoheteRepisa ancla={anclaCohete} /> : null}
      <CamaraGuiada poses={poses} seccion={seccion} />
    </>
  );
}

function EscenaRincon({ seccion, alElegir, alPasarSeccion }) {
  return (
    <Canvas
      className="lienzo-escena"
      aria-hidden="true"
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <hemisphereLight args={["#fff8ee", "#8a7f74", 1.4]} />
      <directionalLight position={[-3, 6, -4]} intensity={1.6} />
      <directionalLight position={[4, 3, 5]} intensity={0.6} />
      <Rincon seccion={seccion} alElegir={alElegir} alPasarSeccion={alPasarSeccion} />
    </Canvas>
  );
}

export default EscenaRincon;
