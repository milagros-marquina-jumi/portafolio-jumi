import { createPortal, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimationMixer,
  Box3,
  Euler,
  MathUtils,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Vector3,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import LimiteDeError from "../components/LimiteDeError";
import { posicionDeLampara } from "./horneadoRincon";
import { configurarCargador } from "./modelosEscena";
import { crearAnimador } from "./perros/animadorPerro";
import { PERROS } from "./perros/datosPerros";
import { corregirCanalesUV } from "./perros/materialesPerro";
import { crearNavegadorQuieto, crearNavegadorRincon, triangulosDe } from "./perros/navegadorRincon";
import { crearPaseo } from "./perros/paseoPerro";
import { RUTAS_PERROS } from "./perros/rutasPerros";
import { ajustarSombra, crearSombra, huellasPorPostura, NOMBRE_SOMBRA } from "./perros/sombraPerro";
import { crearSuelo } from "./perros/sueloRincon";

const CAPA_CAJAS = 1;
const ASPECTO_VERTICAL = 0.85;
const DURACION_APARICION = 0.75;
const RETRASO_ENTRE_PERROS = 0.2;
const PASO_MAXIMO = 0.1;
const PASO_MAXIMO_APARICION = 1 / 30;
const VELOCIDAD_TEMA = 2.2;
const VELOCIDAD_ALTURA = 8;
const OPACIDAD_SOMBRA_DIA = 0.9;
const OPACIDAD_SOMBRA_NOCHE = 0.75;
const ALTURAS_MUESTRA_LUZ = [0.08, 0.2, 0.32];
const SALIDA_LAMPARA = 0.35;
const PENUMBRA_NOCHE = 0.4;
const INTERVALO_LUZ = 0.5;
const MOVIMIENTO_LUZ = 0.05;
const ARRASTRE_MAXIMO_CLIC = 8;
const PREFIJOS_SIN_SUELO = ["Noche_", "Exterior_"];
const REPOSO_INICIAL = [4, 12];

function sinRayos() {
  return null;
}

function prepararPerro(escena) {
  corregirCanalesUV(escena);
  escena.traverse((objeto) => {
    if (!objeto.isMesh) return;
    objeto.castShadow = false;
    objeto.receiveShadow = false;
    objeto.raycast = sinRayos;
    objeto.userData.esPerro = true;
  });
  escena.scale.setScalar(0.0001);
  return escena;
}

function salidaConRebote(p) {
  const c = 1.4;
  return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2;
}

function coloresDe(escena) {
  const colores = new Map();
  escena.traverse((objeto) => {
    if (!objeto.isMesh || objeto.name === NOMBRE_SOMBRA || colores.has(objeto.material)) return;
    const { material } = objeto;
    colores.set(material, {
      material,
      color: material.color.clone(),
      brillo: material.sheenColor?.clone() ?? null,
    });
  });
  return [...colores.values()];
}

function aportaAlSuelo(objeto) {
  if (objeto.userData.esPerro || objeto.userData.esCaja) return false;
  return !PREFIJOS_SIN_SUELO.some((prefijo) => objeto.name.startsWith(prefijo));
}

function luzDeLampara(rincon, base, lampara) {
  const rayo = new Raycaster();
  const destino = new Vector3();
  const direccion = new Vector3();
  let visibles = 0;
  for (const altura of ALTURAS_MUESTRA_LUZ) {
    destino.copy(base);
    destino.y += altura;
    direccion.copy(destino).sub(lampara);
    const distancia = direccion.length();
    rayo.set(lampara, direccion.normalize());
    rayo.near = SALIDA_LAMPARA;
    rayo.far = distancia;
    if (rayo.intersectObject(rincon, true).length === 0) visibles += 1;
  }
  return MathUtils.lerp(PENUMBRA_NOCHE, 1, visibles / ALTURAS_MUESTRA_LUZ.length);
}

function casaDe(ancla) {
  ancla.updateWorldMatrix(true, false);
  const posicion = ancla.getWorldPosition(new Vector3());
  const giro = new Euler().setFromQuaternion(ancla.getWorldQuaternion(new Quaternion()), "YXZ");
  return { x: posicion.x, z: posicion.z, yaw: giro.y };
}

function centroDe(objeto) {
  if (!objeto) return null;
  const centro = new Box3().setFromObject(objeto).getCenter(new Vector3());
  return { x: centro.x, z: centro.z };
}

function anclasDePerros(escena) {
  const anclas = [];
  escena.traverse((objeto) => {
    const { perro, accion } = objeto.userData ?? {};
    if (perro && accion && RUTAS_PERROS[perro]) anclas.push({ perro, accion, ancla: objeto });
  });
  return anclas;
}

function camaraDeVista(vista) {
  if (!vista) return null;
  const camara = new PerspectiveCamera(vista.fov, vista.aspecto, 0.02, 60);
  camara.position.copy(vista.posicion);
  camara.lookAt(vista.objetivo);
  camara.updateMatrixWorld(true);
  camara.updateProjectionMatrix();
  return camara;
}

function CajaPerro({ huella, perro, paseo, alPasarSeccion }) {
  const caja = useRef(null);

  useEffect(() => {
    caja.current?.layers.set(CAPA_CAJAS);
  }, []);

  if (!huella) return null;
  const { centro, tamano } = huella;

  return (
    <mesh
      ref={caja}
      position={[centro.x, centro.y, centro.z]}
      userData={{ esCaja: true }}
      onPointerOver={(evento) => {
        evento.stopPropagation();
        document.body.classList.add("cursor-escena");
        alPasarSeccion?.(`perro-${perro}`);
      }}
      onPointerOut={() => {
        document.body.classList.remove("cursor-escena");
        alPasarSeccion?.(null);
      }}
      onClick={(evento) => {
        if (evento.delta > ARRASTRE_MAXIMO_CLIC) return;
        evento.stopPropagation();
        paseo.reaccionar();
      }}
    >
      <boxGeometry args={[tamano.x, tamano.y, tamano.z]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  );
}

function recolocarSiNoSeVe({ cuerpo, navegador, paseo }, estado) {
  if (navegador.visible(cuerpo.x, cuerpo.z)) return;
  const punto =
    navegador.destino({ destino: "libre" }, cuerpo) ??
    navegador.destino({ destino: "lejos" }, cuerpo);
  if (!punto) return;
  paseo.recolocar(punto.x, punto.z);
  estado.altura = null;
  estado.aparicion = 0;
}

function Perro({ perro, accion, ancla, mundo, orden, noche, alPasarSeccion }) {
  const { rincon, suelo, referencia, perros, mila, lampara } = mundo;
  const datos = PERROS[perro];
  const modelo = useLoader(GLTFLoader, RUTAS_PERROS[perro], configurarCargador);
  const escena = useMemo(() => prepararPerro(modelo.scene), [modelo]);
  const sombra = useMemo(() => crearSombra(), []);
  const colores = useMemo(() => coloresDe(escena), [escena]);
  const piezas = useMemo(() => {
    const mezclador = new AnimationMixer(escena);
    const huellas = huellasPorPostura(escena, mezclador, modelo.animations);
    const animador = crearAnimador(mezclador, modelo.animations, escena.children[0]?.name ?? "");
    return { mezclador, huellas, animador };
  }, [escena, modelo]);

  const control = useMemo(() => {
    const casa = casaDe(ancla);
    const cuerpo = { x: casa.x, z: casa.z, yaw: casa.yaw, destino: null };
    perros.set(perro, cuerpo);
    const navegador = suelo
      ? crearNavegadorRincon({
          suelo,
          rincon,
          referencia,
          perros,
          propio: perro,
          datos,
          mila,
          casa,
        })
      : crearNavegadorQuieto(referencia);
    piezas.animador.iniciarEn(piezas.animador.tiene(accion) ? accion : "Respirar");
    const oculto = !navegador.visible(casa.x, casa.z);
    const [minimo, maximo] = REPOSO_INICIAL;
    const paseo = crearPaseo({
      animador: piezas.animador,
      navegador,
      datos,
      cuerpo,
      inicio: {
        restante: oculto ? 0.8 + orden * 0.3 : minimo + Math.random() * (maximo - minimo),
        siguiente: oculto ? "pasear" : null,
      },
    });
    return { cuerpo, navegador, paseo };
  }, [ancla, perro, perros, suelo, rincon, referencia, datos, mila, piezas, accion, orden]);

  const estado = useRef({
    aparicion: -orden * RETRASO_ENTRE_PERROS,
    noche: noche ? 1 : 0,
    luzNoche: 1,
    factor: null,
    relojLuz: 0,
    ultimaLuz: null,
    altura: null,
    camara: undefined,
  });

  useEffect(() => {
    escena.add(sombra);
    return () => {
      escena.remove(sombra);
      perros.delete(perro);
    };
  }, [escena, sombra, perros, perro]);

  useFrame((_, deltaReal) => {
    const delta = Math.min(deltaReal, PASO_MAXIMO);
    const s = estado.current;
    const { cuerpo, navegador, paseo } = control;
    if (s.camara !== referencia.camara) {
      const cambio = s.camara !== undefined;
      s.camara = referencia.camara;
      if (cambio && suelo) recolocarSiNoSeVe(control, s);
    }
    piezas.mezclador.update(delta);
    piezas.animador.actualizar();
    paseo.actualizar(delta);

    const alturaSuelo = navegador.altura(cuerpo.x, cuerpo.z);
    s.altura =
      s.altura === null
        ? alturaSuelo
        : s.altura + (alturaSuelo - s.altura) * Math.min(1, delta * VELOCIDAD_ALTURA);
    escena.position.set(cuerpo.x, s.altura, cuerpo.z);
    escena.rotation.y = cuerpo.yaw;

    if (s.aparicion < DURACION_APARICION) s.aparicion += Math.min(deltaReal, PASO_MAXIMO_APARICION);
    const p = MathUtils.clamp(s.aparicion / DURACION_APARICION, 0, 1);
    escena.scale.setScalar(Math.max(0.0001, salidaConRebote(p)));

    ajustarSombra(sombra, piezas.huellas[piezas.animador.posturaVisible], delta);
    s.noche += ((noche ? 1 : 0) - s.noche) * Math.min(1, delta * VELOCIDAD_TEMA);
    sombra.material.opacity = MathUtils.lerp(OPACIDAD_SOMBRA_DIA, OPACIDAD_SOMBRA_NOCHE, s.noche);

    s.relojLuz -= delta;
    const movido =
      !s.ultimaLuz ||
      Math.hypot(cuerpo.x - s.ultimaLuz.x, cuerpo.z - s.ultimaLuz.z) > MOVIMIENTO_LUZ;
    if (s.noche > 0.01 && s.relojLuz <= 0 && movido) {
      s.relojLuz = INTERVALO_LUZ;
      s.ultimaLuz = { x: cuerpo.x, z: cuerpo.z };
      s.luzNoche = luzDeLampara(rincon, escena.position, lampara);
    }
    const factor = MathUtils.lerp(1, s.luzNoche, s.noche);
    if (s.factor !== null && Math.abs(factor - s.factor) < 0.002) return;
    s.factor = s.factor === null ? factor : s.factor + (factor - s.factor) * Math.min(1, delta * 3);
    for (const { material, color, brillo } of colores) {
      material.color.copy(color).multiplyScalar(s.factor);
      if (brillo) material.sheenColor.copy(brillo).multiplyScalar(s.factor);
    }
  });

  return createPortal(
    <primitive object={escena}>
      <CajaPerro
        huella={piezas.huellas.pie}
        perro={perro}
        paseo={control.paseo}
        alPasarSeccion={alPasarSeccion}
      />
    </primitive>,
    rincon
  );
}

function Mascotas({ escena, noche, vista, alPasarSeccion }) {
  const anclas = useMemo(() => anclasDePerros(escena), [escena]);
  const lampara = useMemo(() => posicionDeLampara(escena), [escena]);
  const perros = useMemo(() => new Map(), []);
  const referencia = useMemo(() => ({ camara: null }), []);
  const raycaster = useThree((estado) => estado.raycaster);
  const [mapa, setMapa] = useState({ listo: false, suelo: null, mila: null });

  useEffect(() => {
    raycaster.layers.enable(CAPA_CAJAS);
  }, [raycaster]);

  useEffect(() => {
    referencia.camara = camaraDeVista(vista);
    referencia.vertical = Boolean(vista && vista.aspecto < ASPECTO_VERTICAL);
  }, [vista, referencia]);

  useEffect(() => {
    for (const { perro } of anclas)
      useLoader.preload(GLTFLoader, RUTAS_PERROS[perro], configurarCargador);
  }, [anclas]);

  useEffect(() => {
    const temporizador = setTimeout(() => {
      setMapa({
        listo: true,
        suelo: crearSuelo(triangulosDe(escena, aportaAlSuelo)),
        mila: centroDe(escena.getObjectByName("Ancla_Personaje")),
      });
    }, 0);
    return () => clearTimeout(temporizador);
  }, [escena]);

  const mundo = useMemo(
    () => ({ rincon: escena, suelo: mapa.suelo, referencia, perros, mila: mapa.mila, lampara }),
    [escena, mapa, referencia, perros, lampara]
  );

  if (!mapa.listo) return null;

  return anclas.map(({ perro, accion, ancla }, orden) => (
    <LimiteDeError key={perro} nombre={`Mascota ${perro}`} alternativa={null}>
      <Suspense fallback={null}>
        <Perro
          perro={perro}
          accion={accion}
          ancla={ancla}
          mundo={mundo}
          orden={orden}
          noche={noche}
          alPasarSeccion={alPasarSeccion}
        />
      </Suspense>
    </LimiteDeError>
  ));
}

export default Mascotas;
