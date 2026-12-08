import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { useRef } from "react";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const RUTA_MODELO = `${import.meta.env.BASE_URL}assets/models/cohete.glb`;
const VELOCIDAD_GIRO = 0.45;
const AMPLITUD_FLOTE = 0.08;
const INCLINACION = -0.3;

function Cohete() {
  const modelo = useLoader(GLTFLoader, RUTA_MODELO);
  const giro = useRef(null);

  useFrame(({ clock }) => {
    if (!giro.current) return;
    const tiempo = clock.getElapsedTime();
    giro.current.rotation.y = tiempo * VELOCIDAD_GIRO;
    giro.current.position.y = Math.sin(tiempo * 1.2) * AMPLITUD_FLOTE;
  });

  return (
    <group rotation={[0, 0, INCLINACION]} position={[0, -0.05, 0]}>
      <group ref={giro}>
        <primitive object={modelo.scene} />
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
      camera={{ position: [0, 1, 4.6], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} />
      <directionalLight position={[-4, 2, -3]} intensity={0.6} />
      <Cohete />
    </Canvas>
  );
}

export default Cohete3D;
