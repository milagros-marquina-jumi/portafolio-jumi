import { createPortal, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Euler, MathUtils, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import {
  llevaContorno,
  materialContorno,
  materialToon,
  texturaEscritorio,
} from "./materialesPersonaje";

const GIRO_MAX = 0.5;
const CABECEO_MAX = 0.22;
const INTERVALO_PARPADEO = 3.6;
const DURACION_PARPADEO = 0.14;
const SUAVIDAD = 4;

function prepararMallas(escena) {
  if (escena.userData.preparada) return;
  escena.userData.preparada = true;
  const contornos = [];
  escena.traverse((objeto) => {
    if (!objeto.isMesh) return;
    const nombre = objeto.name;
    if (nombre.startsWith("PJ_Laptop_Pantalla")) {
      objeto.material = new MeshBasicMaterial({ map: texturaEscritorio(), toneMapped: false });
      return;
    }
    if (nombre.startsWith("PJ_Brillo")) {
      objeto.material = new MeshBasicMaterial({ color: "#ffffff" });
      return;
    }
    objeto.material = materialToon(objeto.material);
    objeto.castShadow = true;
    objeto.receiveShadow = true;
    if (llevaContorno(nombre)) contornos.push(objeto);
  });
  const material = materialContorno();
  for (const objeto of contornos) {
    const contorno = new Mesh(objeto.geometry, material);
    contorno.name = `${objeto.name}_Contorno`;
    contorno.raycast = () => null;
    objeto.add(contorno);
  }
}

function orientarHacia(pivote, reposo, destino, salida) {
  const mundo = new Quaternion().setFromUnitVectors(reposo.normalize(), destino.normalize());
  pivote.parent.getWorldQuaternion(salida);
  return salida.invert().multiply(mundo);
}

function girarDesdeBase(pivote, base, euler, temporal) {
  if (!pivote || !base) return;
  temporal.euler.set(euler[0], euler[1], euler[2]);
  pivote.quaternion.copy(base).multiply(temporal.cuaternion.setFromEuler(temporal.euler));
}

function animarCabeza({ pivotes, base }, s, t, temporal) {
  girarDesdeBase(
    pivotes.cabeza,
    base.cabeza,
    [s.cabeceo + Math.sin(t * 1.3) * 0.015, s.giro, Math.sin(t * 0.9) * 0.02],
    temporal
  );
}

function animarRespiracion({ pivotes }, t) {
  if (!pivotes.torso) return;
  const respiracion = 1 + Math.sin(t * 2.1) * 0.012;
  pivotes.torso.scale.set(1, respiracion, 1 + (respiracion - 1) * 0.6);
}

function animarTecleo({ pivotes, base }, intensidad, t, temporal) {
  girarDesdeBase(
    pivotes.codoI,
    base.codoI,
    [Math.max(0, Math.sin(t * 15)) * 0.09 * intensidad, 0, 0],
    temporal
  );
  girarDesdeBase(
    pivotes.codoD,
    base.codoD,
    [Math.max(0, Math.sin(t * 15 + Math.PI)) * 0.09 * intensidad, 0, 0],
    temporal
  );
}

function animarSaludo({ pivotes, base }, peso, t, temporal) {
  if (!pivotes.hombroD || !base.hombroD) return;
  if (peso <= 0.001) {
    pivotes.hombroD.quaternion.copy(base.hombroD);
    return;
  }
  orientarHacia(
    pivotes.hombroD,
    new Vector3(0.25, -1, 0),
    new Vector3(0.7, 0.75, 0.25),
    temporal.objetivo
  );
  pivotes.hombroD.quaternion.copy(base.hombroD).slerp(temporal.objetivo, peso);
  if (!pivotes.codoD) return;
  orientarHacia(
    pivotes.codoD,
    new Vector3(0.12, -1, 0.04),
    new Vector3(0.25 + Math.sin(t * 9) * 0.35, 1, 0.2),
    temporal.objetivo
  );
  pivotes.codoD.quaternion.slerp(temporal.objetivo, peso);
}

function animarParpadeo({ ojos }, s, t) {
  if (t <= s.proximoParpadeo) return;
  const fase = (t - s.proximoParpadeo) / DURACION_PARPADEO;
  const cierre = fase < 1 ? Math.sin(fase * Math.PI) : 0;
  for (const ojo of ojos) ojo.scale.y = 1 - cierre * 0.9;
  if (fase >= 1) s.proximoParpadeo = t + INTERVALO_PARPADEO * (0.6 + Math.random() * 0.8);
}

function Personaje({ modelo, ancla, mirandoPantalla, saludando }) {
  const escena = useMemo(() => {
    prepararMallas(modelo.scene);
    return modelo.scene;
  }, [modelo]);

  const piezas = useMemo(() => {
    const buscar = (nombre) => escena.getObjectByName(nombre);
    const pivotes = {
      cabeza: buscar("Pivote_Cabeza"),
      torso: buscar("Pivote_Torso"),
      hombroD: buscar("Pivote_Hombro_D"),
      codoD: buscar("Pivote_Codo_D"),
      codoI: buscar("Pivote_Codo_I"),
    };
    const base = {};
    for (const [clave, pivote] of Object.entries(pivotes)) {
      if (pivote) base[clave] = pivote.quaternion.clone();
    }
    const ojos = ["PJ_Ojo_I", "PJ_Ojo_D", "PJ_Brillo_I", "PJ_Brillo_D"].map(buscar).filter(Boolean);
    return { pivotes, base, ojos };
  }, [escena]);

  const estado = useRef({ giro: 0, cabeceo: 0, saludo: 0, proximoParpadeo: 2 });
  const temporal = useMemo(
    () => ({ euler: new Euler(), cuaternion: new Quaternion(), objetivo: new Quaternion() }),
    []
  );

  useEffect(() => () => document.body.classList.remove("cursor-escena"), []);

  useFrame(({ clock, pointer }, delta) => {
    const s = estado.current;
    const t = clock.getElapsedTime();
    const factor = Math.min(1, delta * SUAVIDAD);
    const giroObjetivo = mirandoPantalla ? 0 : MathUtils.clamp(pointer.x, -1, 1) * GIRO_MAX;
    const cabeceoObjetivo = mirandoPantalla
      ? 0.18
      : -MathUtils.clamp(pointer.y, -1, 1) * CABECEO_MAX;
    s.giro += (giroObjetivo - s.giro) * factor;
    s.cabeceo += (cabeceoObjetivo - s.cabeceo) * factor;
    s.saludo += ((saludando ? 1 : 0) - s.saludo) * Math.min(1, delta * 5);

    animarCabeza(piezas, s, t, temporal);
    animarRespiracion(piezas, t);
    animarTecleo(piezas, (1 - s.saludo) * (mirandoPantalla ? 1 : 0.7), t, temporal);
    animarSaludo(piezas, s.saludo, t, temporal);
    animarParpadeo(piezas, s, t);
  });

  return createPortal(<primitive object={escena} />, ancla);
}

export default Personaje;
