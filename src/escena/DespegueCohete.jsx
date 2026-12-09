import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MeshBasicMaterial } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { configurarCargador, EXPOSICION, RUTA_COHETE } from "./modelosEscena";
import { despegue, llegada, puntoEn } from "./vueloCohete";

const ALTO_MODELO = 0.38;
const CENTRO_MODELO = 0.06;
const BASE_LLAMA = -0.0159;
const LLAMAS = ["CoheteV4_Llama", "CoheteV4_Llama_Casco"];
const NUCLEO_LLAMA = "CoheteV4_Llama";
const GROSOR_ESTELA = 0.035;
const FLOTACION = 0.014;
const COLOR_ESTELA = "#e7ad47";
const COLOR_COHETE = "#ffffff";

function tender(estela, desde, hasta, grosor, opacidad) {
  const dx = hasta.x - desde.x;
  const dy = hasta.y - desde.y;
  const largo = Math.hypot(dx, dy);
  estela.visible = largo > grosor && opacidad > 0;
  if (!estela.visible) return;
  estela.position.set((desde.x + hasta.x) / 2, (desde.y + hasta.y) / 2, 0);
  estela.rotation.z = Math.atan2(dy, dx);
  estela.scale.set(largo, grosor, 1);
  estela.material.opacity = opacidad;
}

function Vuelo({ diagonal, inicioLlegada, lanzamiento, alPreparar }) {
  const cohete = useLoader(GLTFLoader, RUTA_COHETE, configurarCargador);
  const { modelo, materiales } = useMemo(() => {
    const copia = cohete.scene.clone(true);
    const propios = [];
    copia.traverse((objeto) => {
      if (!objeto.isMesh) return;
      if (objeto.name === NUCLEO_LLAMA) {
        objeto.material = new MeshBasicMaterial({ color: COLOR_ESTELA, toneMapped: false });
      } else {
        objeto.material = objeto.material.clone();
        objeto.material.color.set(COLOR_COHETE);
      }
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
  const estela = useRef(null);

  useEffect(() => {
    alPreparar?.();
  }, [alPreparar]);

  useEffect(
    () => () => {
      for (const material of materiales) material.dispose();
    },
    [materiales]
  );

  useFrame(({ size, viewport }) => {
    const g = grupo.current;
    const r = giro.current;
    if (!g || !r) return;
    if (!diagonal || inicioLlegada === null) {
      g.visible = false;
      estela.current.visible = false;
      return;
    }
    const ahora = performance.now();
    const reloj = ahora / 1000;
    const unidad = viewport.height / size.height;
    const aMundo = ({ x, y }) => [(x - size.width / 2) * unidad, (size.height / 2 - y) * unidad, 0];
    const flotar = Math.sin(reloj * 1.7) * FLOTACION * diagonal.largoCohete;
    const balanceo = Math.sin(reloj * 0.8) * 0.45;
    const arribo = llegada((ahora - inicioLlegada) / 1000, diagonal);
    const vuelo = lanzamiento
      ? despegue((ahora - lanzamiento.inicio) / 1000, diagonal, lanzamiento.distancia)
      : null;
    const calma = vuelo ? 1 - vuelo.encendido : 1;
    const distancia = vuelo ? vuelo.distancia : arribo.distancia;
    const temblor = vuelo
      ? Math.sin(reloj * 90) * 0.004 * diagonal.largoCohete * (1 - vuelo.avance)
      : 0;
    const centro = puntoEn(diagonal, distancia, flotar * calma + temblor);
    const escala = vuelo ? vuelo.escala : 1;
    const direccion = diagonal.direccion;

    g.visible = !vuelo || vuelo.avance < 1;
    g.position.set(...aMundo(centro));
    g.rotation.z = Math.atan2(-direccion.x, -direccion.y);
    g.scale.setScalar(((diagonal.largoCohete * unidad) / ALTO_MODELO) * escala);
    r.rotation.y = (vuelo ? vuelo.giro : arribo.giro) + balanceo * calma;

    const fuerza = (vuelo ? vuelo.llama : arribo.llama) + Math.sin(reloj * 46) * 0.1;
    for (const llama of llamas) {
      llama.scale.y = fuerza;
      llama.position.y = BASE_LLAMA * (1 - fuerza);
    }

    if (vuelo && vuelo.cola > 0) {
      const [x0, y0] = aMundo(puntoEn(diagonal, 0));
      const [x1, y1] = aMundo(puntoEn(diagonal, vuelo.cola));
      tender(
        estela.current,
        { x: x0, y: y0 },
        { x: x1, y: y1 },
        GROSOR_ESTELA * diagonal.largoCohete * unidad * escala,
        vuelo.estela
      );
    } else {
      estela.current.visible = false;
    }
  });

  return (
    <>
      <mesh ref={estela} visible={false}>
        <planeGeometry />
        <meshBasicMaterial color={COLOR_ESTELA} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={grupo} visible={false}>
        <group ref={giro}>
          <primitive object={modelo} position-y={-CENTRO_MODELO} />
        </group>
      </group>
    </>
  );
}

function DespegueCohete(props) {
  return (
    <div className="bienvenida-despegue" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ fov: 30, position: [0, 0, 10], near: 0.1, far: 50 }}
        gl={{ antialias: true, alpha: true }}
        style={{ pointerEvents: "none" }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = EXPOSICION;
        }}
      >
        <Vuelo {...props} />
      </Canvas>
    </div>
  );
}

export default DespegueCohete;
