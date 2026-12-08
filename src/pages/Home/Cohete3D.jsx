import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { useRef } from "react";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const RUTA_MODELO = new URL("../../assets/models/cohete-v4.glb", import.meta.url).href;
const CENTRO_Y = 0.059;
const VELOCIDAD_GIRO = 0.4;
const AMPLITUD_FLOTE = 0.012;
const INCLINACION = -Math.PI / 4;

function configurarCargador(cargador) {
  cargador.setMeshoptDecoder(MeshoptDecoder);
}

function Cohete() {
  const modelo = useLoader(GLTFLoader, RUTA_MODELO, configurarCargador);
  const giro = useRef(null);

  useFrame(({ clock }) => {
    if (!giro.current) return;
    const tiempo = clock.getElapsedTime();
    giro.current.rotation.y = tiempo * VELOCIDAD_GIRO;
    giro.current.position.y = Math.sin(tiempo * 1.2) * AMPLITUD_FLOTE;
  });

  return (
    <group rotation={[0, 0, INCLINACION]}>
      <group ref={giro}>
        <group position={[0, -CENTRO_Y, 0]}>
          <primitive object={modelo.scene} />
        </group>
      </group>
    </group>
  );
}

function Cohete3D() {
  return (
    <Canvas
      className="lienzo-cohete"
      aria-hidden="true"
      dpr={[1, 1.5]}
      flat
      camera={{ position: [0, 0, 0.95], fov: 35, near: 0.01, far: 10 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <Cohete />
    </Canvas>
  );
}

export default Cohete3D;
