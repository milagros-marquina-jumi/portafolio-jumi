import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { configurarCargador, EXPOSICION, RUTA_COHETE } from "./modelosEscena";

const ALTO_MODELO = 0.38;
const CENTRO_MODELO = 0.06;
const DISTANCIA_TOBERA = 0.08;
const BASE_LLAMA = -0.0159;
const LLAMAS = ["CoheteV4_Llama", "CoheteV4_Llama_Casco"];
const GIRO_EN_ESPERA = MathUtils.degToRad(-75);
const ENCENDIDO = 0.35;
const VUELO = 0.8;
const VUELTAS = 3;
const CRECIMIENTO = 2.2;
const ESCAPE = 0.3;
const FIN_ESTELA = 1.35;
const DESVANECER_ESTELA = 0.3;
const GROSOR_ESTELA = 4;
const COLOR_ESTELA = "#e7a83b";
const COLOR_COHETE = "#ffffff";
const ESCALA_OCULTA = 1e-4;

function acotar(valor) {
  return Math.min(1, Math.max(0, valor));
}

function suavizar(valor) {
  return valor * valor * (3 - 2 * valor);
}

function tender(estela, desde, hasta, unidad, opacidad) {
  const dx = hasta.x - desde.x;
  const dy = hasta.y - desde.y;
  const largo = Math.hypot(dx, dy);
  estela.visible = largo > 0.5 * unidad && opacidad > 0;
  if (!estela.visible) return;
  estela.position.set((desde.x + hasta.x) / 2, (desde.y + hasta.y) / 2, 0);
  estela.rotation.z = Math.atan2(dy, dx);
  estela.scale.set(largo, GROSOR_ESTELA * unidad, 1);
  estela.material.opacity = opacidad;
}

function Vuelo({ corte, activo, alPreparar }) {
  const cohete = useLoader(GLTFLoader, RUTA_COHETE, configurarCargador);
  const { modelo, materiales } = useMemo(() => {
    const copia = cohete.scene.clone(true);
    const propios = [];
    copia.traverse((objeto) => {
      if (!objeto.isMesh) return;
      objeto.material = objeto.material.clone();
      objeto.material.color.set(COLOR_COHETE);
      propios.push(objeto.material);
    });
    return { modelo: copia, materiales: propios };
  }, [cohete]);
  const llamas = useMemo(
    () => LLAMAS.map((nombre) => modelo.getObjectByName(nombre)).filter(Boolean),
    [modelo]
  );
  const grupo = useRef(null);
  const giro = useRef(null);
  const estelaAdelante = useRef(null);
  const estelaAtras = useRef(null);
  const inicio = useRef(null);

  useEffect(() => {
    alPreparar?.();
  }, [alPreparar]);

  useEffect(
    () => () => {
      for (const material of materiales) material.dispose();
    },
    [materiales]
  );

  useEffect(() => {
    if (!activo) inicio.current = null;
  }, [activo]);

  useFrame(({ clock, size, viewport }) => {
    const g = grupo.current;
    const r = giro.current;
    if (!g || !r) return;
    if (!activo || !corte) {
      g.scale.setScalar(ESCALA_OCULTA);
      estelaAdelante.current.visible = false;
      estelaAtras.current.visible = false;
      return;
    }
    if (inicio.current === null) inicio.current = clock.elapsedTime;
    const t = clock.elapsedTime - inicio.current;
    const unidad = viewport.height / size.height;
    const origen = {
      x: (corte.origen.x - size.width / 2) * unidad,
      y: (size.height / 2 - corte.origen.y) * unidad,
    };
    const direccion = { x: corte.direccion.x, y: -corte.direccion.y };
    const rumbo = Math.atan2(-direccion.x, direccion.y);
    const escalaBase = (corte.altoCohete * unidad) / ALTO_MODELO;
    const encendido = suavizar(acotar(t / ENCENDIDO));
    const avance = acotar((t - ENCENDIDO) / VUELO);
    const impulso = avance ** 2.4;
    const recorrido = (corte.adelante + corte.altoCohete * 4) * unidad * impulso;
    const temblor = Math.sin(t * 95) * 1.2 * unidad * (1 - avance);
    const posicion = {
      x: origen.x + direccion.x * recorrido + direccion.y * temblor,
      y: origen.y + direccion.y * recorrido - direccion.x * temblor,
    };
    const escala = escalaBase * (1 + 0.3 * encendido) * (1 + CRECIMIENTO * impulso);

    g.visible = avance < 1;
    g.position.set(posicion.x, posicion.y, 0);
    g.rotation.z = MathUtils.lerp(GIRO_EN_ESPERA, rumbo, encendido);
    g.scale.setScalar(escala);
    r.rotation.y = encendido * Math.PI + avance ** 1.3 * VUELTAS * Math.PI * 2;

    const fuerza = 1 + 0.6 * encendido + 0.5 * impulso + Math.sin(t * 48) * 0.12;
    for (const llama of llamas) {
      llama.scale.y = fuerza;
      llama.position.y = BASE_LLAMA * (1 - fuerza);
    }

    const opacidad = acotar((FIN_ESTELA - t) / DESVANECER_ESTELA);
    const cola = {
      x: posicion.x - direccion.x * DISTANCIA_TOBERA * escala,
      y: posicion.y - direccion.y * DISTANCIA_TOBERA * escala,
    };
    tender(estelaAdelante.current, origen, avance > 0 ? cola : origen, unidad, opacidad);
    const chorro = 1 - (1 - acotar((t - ENCENDIDO + 0.1) / ESCAPE)) ** 3;
    const largoAtras = corte.atras * unidad * chorro;
    const fondo = {
      x: origen.x - direccion.x * largoAtras,
      y: origen.y - direccion.y * largoAtras,
    };
    tender(estelaAtras.current, origen, fondo, unidad, opacidad);
  });

  return (
    <>
      <mesh ref={estelaAtras} visible={false}>
        <planeGeometry />
        <meshBasicMaterial color={COLOR_ESTELA} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={estelaAdelante} visible={false}>
        <planeGeometry />
        <meshBasicMaterial color={COLOR_ESTELA} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={grupo} scale={ESCALA_OCULTA}>
        <group ref={giro}>
          <primitive object={modelo} position-y={-CENTRO_MODELO} />
        </group>
      </group>
    </>
  );
}

function DespegueCohete({ corte, activo, alPreparar }) {
  return (
    <div className="bienvenida-despegue" aria-hidden="true">
      <Canvas
        frameloop={activo ? "always" : "demand"}
        dpr={[1, 1.5]}
        camera={{ fov: 30, position: [0, 0, 10], near: 0.1, far: 50 }}
        gl={{ antialias: true, alpha: true }}
        style={{ pointerEvents: "none" }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = EXPOSICION;
        }}
      >
        <Vuelo corte={corte} activo={activo} alPreparar={alPreparar} />
      </Canvas>
    </div>
  );
}

export default DespegueCohete;
