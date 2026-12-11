import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color } from "three";
import { esPantallaPequena } from "../utils/soporte3D";
import { aplicarMezclaHorneado, destinoHorneado, posicionDeLampara } from "./horneadoRincon";

const VELOCIDAD_CAMBIO = 2.2;
const TAMANO_SOMBRA = esPantallaPequena() ? 1024 : 2048;
const LUCES = {
  dia: {
    cielo: new Color("#fff1de"),
    suelo: new Color("#9c8a76"),
    hemisferio: 0.72,
    clave: new Color("#ffe2bf"),
    intensidadClave: 2.8,
    relleno: 0.4,
    lampara: 0,
  },
  noche: {
    cielo: new Color("#6b7aa8"),
    suelo: new Color("#2b241f"),
    hemisferio: 0.42,
    clave: new Color("#8ea4ff"),
    intensidadClave: 0.1,
    relleno: 0.1,
    lampara: 7,
  },
};

function IluminacionRincon({ escena, horneado, noche }) {
  const hemisferio = useRef(null);
  const clave = useRef(null);
  const relleno = useRef(null);
  const lampara = useRef(null);
  const estado = useRef({ mezcla: noche ? 1 : 0, aplicada: null });
  const posicionLampara = useMemo(() => posicionDeLampara(escena), [escena]);

  useFrame((_, delta) => {
    const s = estado.current;
    const objetivo = destinoHorneado(horneado, noche);
    if (s.aplicada === objetivo) return;
    s.mezcla += (objetivo - s.mezcla) * Math.min(1, delta * VELOCIDAD_CAMBIO);
    if (Math.abs(objetivo - s.mezcla) < 0.003) s.mezcla = objetivo;
    const m = s.mezcla;
    const { dia, noche: oscuro } = LUCES;
    if (hemisferio.current) {
      hemisferio.current.color.copy(dia.cielo).lerp(oscuro.cielo, m);
      hemisferio.current.groundColor.copy(dia.suelo).lerp(oscuro.suelo, m);
      hemisferio.current.intensity = dia.hemisferio + (oscuro.hemisferio - dia.hemisferio) * m;
    }
    if (clave.current) {
      clave.current.color.copy(dia.clave).lerp(oscuro.clave, m);
      clave.current.intensity =
        dia.intensidadClave + (oscuro.intensidadClave - dia.intensidadClave) * m;
    }
    if (relleno.current)
      relleno.current.intensity = dia.relleno + (oscuro.relleno - dia.relleno) * m;
    if (lampara.current) lampara.current.intensity = oscuro.lampara * m;
    aplicarMezclaHorneado(horneado, m);
    s.aplicada = s.mezcla === objetivo ? objetivo : null;
  });

  return (
    <>
      <hemisphereLight ref={hemisferio} args={["#fff4e6", "#a8998a", 0.95]} />
      <directionalLight
        ref={clave}
        position={[-2.2, 4.2, -3.2]}
        intensity={2.4}
        color="#ffe2bf"
        castShadow
        shadow-mapSize-width={TAMANO_SOMBRA}
        shadow-mapSize-height={TAMANO_SOMBRA}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
        shadow-radius={4}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
      />
      <directionalLight ref={relleno} position={[3, 2.2, 4]} intensity={0.55} color="#f2ecff" />
      <pointLight
        ref={lampara}
        position={posicionLampara}
        intensity={0}
        distance={5.5}
        decay={2}
        color="#ffc58a"
      />
    </>
  );
}

export default IluminacionRincon;
