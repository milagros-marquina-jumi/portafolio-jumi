import { createPortal, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  Euler,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from "three";
import FondoDia from "../assets/img/fondo-escritorio.webp";
import FondoNoche from "../assets/img/fondo-escritorio-noche.webp";
import {
  llevaContorno,
  materialContorno,
  materialToon,
  texturaEscritorio,
} from "./materialesPersonaje";
import { musica } from "./musicaLofi";

const GIRO_MAX = 0.5;
const CABECEO_MAX = 0.22;
const INTERVALO_PARPADEO = 3.6;
const DURACION_PARPADEO = 0.14;
const SUAVIDAD = 4;
const VELOCIDAD_LAPTOP = 1.7;
const LARGO_BRAZO = 0.15;
const LARGO_ANTEBRAZO = 0.165;
const AVANCE_LAPTOP = new Vector3(0, 0.11, 0.17);
const ALZA_GIRO = 0.07;
const SEPARACION_MANOS = 0.16;
const EJE_VERTICAL = new Vector3(0, 1, 0);
const LADOS = [
  { clave: "I", signo: -1 },
  { clave: "D", signo: 1 },
];
const ACCIONES = {
  estirar: { duracion: 2.6, giro: 0, cabeceo: -0.22, ladeo: 0 },
  pensar: { duracion: 3.4, giro: 0.22, cabeceo: -0.14, ladeo: 0.16 },
  mirar: { duracion: 2.8, giro: -0.8, cabeceo: 0.18, ladeo: -0.05 },
  saludar: { duracion: 2.4, giro: 0, cabeceo: -0.06, ladeo: 0.06 },
};
const SIN_ACCION = { giro: 0, cabeceo: 0, ladeo: 0 };
const TRANSICION_ACCION = 0.45;
const PAUSA_ACCION_MIN = 5;
const PAUSA_ACCION_VARIACION = 5;
const ESPERA_MIRADA_LIBRE = 3.5;

function asegurarUVPlanas(geometria) {
  if (geometria.attributes.uv) return;
  geometria.computeBoundingBox();
  const { min, max } = geometria.boundingBox;
  const ancho = max.x - min.x || 1;
  const alto = max.y - min.y || 1;
  const posiciones = geometria.attributes.position;
  const uv = new Float32Array(posiciones.count * 2);
  for (let i = 0; i < posiciones.count; i += 1) {
    uv[i * 2] = (posiciones.getX(i) - min.x) / ancho;
    uv[i * 2 + 1] = (max.y - posiciones.getY(i)) / alto;
  }
  geometria.setAttribute("uv", new BufferAttribute(uv, 2));
}

function prepararMallas(escena) {
  if (escena.userData.preparada) return;
  escena.userData.preparada = true;
  const contornos = [];
  escena.traverse((objeto) => {
    if (!objeto.isMesh) return;
    const nombre = objeto.name;
    if (nombre.startsWith("PJ_Laptop_Pantalla")) {
      asegurarUVPlanas(objeto.geometry);
      const dia = texturaEscritorio(FondoDia, false);
      const noche = texturaEscritorio(FondoNoche, true);
      objeto.material = new MeshBasicMaterial({ map: dia, toneMapped: false });
      objeto.material.userData.texturas = { dia, noche };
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
  const mundo = new Quaternion().setFromUnitVectors(
    reposo.clone().normalize(),
    destino.normalize()
  );
  pivote.parent.getWorldQuaternion(salida);
  return salida.invert().multiply(mundo);
}

function suavizar(valor) {
  return valor * valor * (3 - 2 * valor);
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
    [s.cabeceo + Math.sin(t * 1.3) * 0.015, s.giro, s.ladeo + Math.sin(t * 0.9) * 0.02],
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

function moverLaptop({ laptop, base }, mezcla, temporal) {
  if (!laptop) return;
  const e = suavizar(mezcla);
  laptop.position.copy(base.laptopPosicion).addScaledVector(AVANCE_LAPTOP, e);
  laptop.position.y += Math.sin(Math.PI * e) * ALZA_GIRO;
  temporal.cuaternion.setFromAxisAngle(EJE_VERTICAL, Math.PI * e);
  laptop.quaternion.copy(base.laptopRotacion).multiply(temporal.cuaternion);
}

function resolverBrazo(hombro, objetivo, polo, v) {
  v.direccion.copy(objetivo).sub(hombro);
  const distancia = Math.min(v.direccion.length(), LARGO_BRAZO + LARGO_ANTEBRAZO - 0.002);
  v.direccion.normalize();
  const a =
    (LARGO_BRAZO * LARGO_BRAZO - LARGO_ANTEBRAZO * LARGO_ANTEBRAZO + distancia * distancia) /
    (2 * distancia);
  const h = Math.sqrt(Math.max(0, LARGO_BRAZO * LARGO_BRAZO - a * a));
  v.polo.copy(polo);
  v.polo.addScaledVector(v.direccion, -v.polo.dot(v.direccion)).normalize();
  v.codo.copy(hombro).addScaledVector(v.direccion, a).addScaledVector(v.polo, h);
  v.mano.copy(hombro).addScaledVector(v.direccion, distancia);
  v.superior.copy(v.codo).sub(hombro);
  v.inferior.copy(v.mano).sub(v.codo);
}

function brazoHacia({ pivotes }, { clave, signo }, objetivo, polo, peso, temporal) {
  const hombro = pivotes[`hombro${clave}`];
  const codo = pivotes[`codo${clave}`];
  if (!hombro || !codo || peso <= 0.001) return;
  const v = temporal.vectores;
  hombro.getWorldPosition(v.hombro);
  resolverBrazo(v.hombro, objetivo, polo, v);
  orientarHacia(hombro, v.reposoBrazo.set(signo * 0.25, -1, 0), v.superior, temporal.objetivo);
  hombro.quaternion.slerp(temporal.objetivo, peso);
  orientarHacia(codo, v.reposoAntebrazo.set(signo * 0.12, -1, 0.04), v.inferior, temporal.objetivo);
  codo.quaternion.slerp(temporal.objetivo, peso);
}

function sostenerLaptop(piezas, peso, temporal) {
  if (!piezas.laptop || peso <= 0.001) return;
  const v = temporal.vectores;
  piezas.laptop.getWorldPosition(v.centro);
  for (const lado of LADOS) {
    v.objetivo.copy(v.centro).add(v.lateral.set(lado.signo * SEPARACION_MANOS, -0.01, -0.02));
    brazoHacia(
      piezas,
      lado,
      v.objetivo,
      v.ayuda.set(lado.signo * 0.75, -0.65, -0.1),
      peso,
      temporal
    );
  }
}

function pesoAccion(accion, t) {
  if (!accion) return 0;
  const transcurrido = t - accion.inicio;
  const duracion = ACCIONES[accion.tipo].duracion;
  if (transcurrido >= duracion) return 0;
  const entrada = Math.min(1, transcurrido / TRANSICION_ACCION);
  const salida = Math.min(1, (duracion - transcurrido) / TRANSICION_ACCION);
  return suavizar(Math.min(entrada, salida));
}

function actualizarAccion(s, t, libre) {
  if (s.accion && (!libre || t - s.accion.inicio >= ACCIONES[s.accion.tipo].duracion)) {
    s.accion = null;
    s.proximaAccion = t + PAUSA_ACCION_MIN + Math.random() * PAUSA_ACCION_VARIACION;
  }
  if (s.accion || !libre || t < s.proximaAccion) return;
  const opciones = Object.keys(ACCIONES).filter((tipo) => tipo !== s.ultimaAccion);
  const tipo = opciones[Math.floor(Math.random() * opciones.length)];
  s.accion = { tipo, inicio: t };
  s.ultimaAccion = tipo;
}

function animarAccion(piezas, s, peso, t, temporal) {
  if (!s.accion || peso <= 0.001) return;
  const { pivotes } = piezas;
  const v = temporal.vectores;
  if (s.accion.tipo === "estirar" && pivotes.cabeza) {
    pivotes.cabeza.getWorldPosition(v.cabeza);
    for (const lado of LADOS) {
      v.objetivo.copy(v.cabeza).add(v.lateral.set(lado.signo * 0.13, 0.42, 0.03));
      brazoHacia(piezas, lado, v.objetivo, v.ayuda.set(lado.signo, 0.1, -0.25), peso, temporal);
    }
    if (pivotes.torso) pivotes.torso.scale.y += 0.035 * peso;
  }
  if (s.accion.tipo === "pensar" && pivotes.cabeza) {
    pivotes.cabeza.getWorldPosition(v.cabeza);
    v.objetivo.copy(v.cabeza).add(v.lateral.set(0.035, 0.035, 0.15));
    brazoHacia(piezas, LADOS[1], v.objetivo, v.ayuda.set(0.5, -0.8, 0.4), peso, temporal);
  }
  if (s.accion.tipo === "saludar") animarSaludo(piezas, peso, t, temporal);
}

function avanzarLaptop(s, mostrandoLaptop, delta) {
  const objetivo = mostrandoLaptop ? 1 : 0;
  const paso = Math.sign(objetivo - s.laptop) * delta * VELOCIDAD_LAPTOP;
  s.laptop = MathUtils.clamp(
    s.laptop + paso,
    Math.min(s.laptop, objetivo),
    Math.max(s.laptop, objetivo)
  );
}

function miradaDelPuntero(s, t, pointer) {
  const previo = s.punteroPrevio;
  if (Math.abs(pointer.x - previo.x) + Math.abs(pointer.y - previo.y) > 0.002) {
    s.ultimoMovimiento = t;
  }
  previo.x = pointer.x;
  previo.y = pointer.y;
  if (t - s.ultimoMovimiento > ESPERA_MIRADA_LIBRE) {
    return {
      giro: Math.sin(t * 0.37) * 0.3 + Math.sin(t * 0.13) * 0.15,
      cabeceo: Math.sin(t * 0.29) * 0.06,
    };
  }
  return {
    giro: MathUtils.clamp(pointer.x, -1, 1) * GIRO_MAX,
    cabeceo: -MathUtils.clamp(pointer.y, -1, 1) * CABECEO_MAX,
  };
}

function orientarMirada(s, { t, delta, pointer, fase, mostrandoLaptop, pesoA }) {
  const factor = Math.min(1, delta * SUAVIDAD);
  const accion = s.accion ? ACCIONES[s.accion.tipo] : SIN_ACCION;
  const mirada = miradaDelPuntero(s, t, pointer);
  const conMusica = fase !== null;
  const asentir = conMusica ? Math.sin(fase * Math.PI * 2) * 0.05 : 0;
  const balanceo = conMusica ? Math.sin(fase * Math.PI) * 0.03 : 0;
  const giro = mostrandoLaptop ? 0 : MathUtils.lerp(mirada.giro, accion.giro, pesoA);
  const cabeceo = mostrandoLaptop
    ? -0.04
    : MathUtils.lerp(mirada.cabeceo, accion.cabeceo, pesoA) + asentir;
  s.giro += (giro - s.giro) * factor;
  s.cabeceo += (cabeceo - s.cabeceo) * Math.min(1, delta * (conMusica ? 9 : SUAVIDAD));
  s.ladeo += (accion.ladeo * pesoA + balanceo - s.ladeo) * factor;
}

function animarPie({ pivotes, base }, t, fase, temporal) {
  if (!pivotes.rodillaD || !base.rodillaD) return;
  const golpe =
    fase === null ? Math.sin(t * 2.1) * 0.5 + 0.5 : Math.max(0, Math.sin(fase * Math.PI * 2));
  girarDesdeBase(pivotes.rodillaD, base.rodillaD, [golpe * 0.05, 0, 0], temporal);
}

function animarSaludo({ pivotes, base }, peso, t, temporal) {
  if (!pivotes.hombroD || !base.hombroD) return;
  if (peso <= 0.001) return;
  orientarHacia(
    pivotes.hombroD,
    temporal.vectores.reposoBrazo.set(0.25, -1, 0),
    temporal.vectores.superior.set(0.7, 0.75, 0.25),
    temporal.objetivo
  );
  pivotes.hombroD.quaternion.slerp(temporal.objetivo, peso);
  if (!pivotes.codoD) return;
  orientarHacia(
    pivotes.codoD,
    temporal.vectores.reposoAntebrazo.set(0.12, -1, 0.04),
    temporal.vectores.inferior.set(0.25 + Math.sin(t * 9) * 0.35, 1, 0.2),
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

function crearTemporales() {
  const vectores = {};
  for (const nombre of [
    "centro",
    "hombro",
    "objetivo",
    "lateral",
    "direccion",
    "polo",
    "codo",
    "mano",
    "superior",
    "inferior",
    "reposoBrazo",
    "reposoAntebrazo",
    "ayuda",
    "cabeza",
  ]) {
    vectores[nombre] = new Vector3();
  }
  return {
    euler: new Euler(),
    cuaternion: new Quaternion(),
    objetivo: new Quaternion(),
    vectores,
  };
}

function Personaje({ modelo, ancla, mostrandoLaptop, saludando, noche }) {
  const escena = useMemo(() => {
    prepararMallas(modelo.scene);
    return modelo.scene;
  }, [modelo]);

  const piezas = useMemo(() => {
    const buscar = (nombre) => escena.getObjectByName(nombre);
    const pivotes = {
      cabeza: buscar("Pivote_Cabeza"),
      torso: buscar("Pivote_Torso"),
      hombroI: buscar("Pivote_Hombro_I"),
      hombroD: buscar("Pivote_Hombro_D"),
      codoI: buscar("Pivote_Codo_I"),
      codoD: buscar("Pivote_Codo_D"),
      rodillaD: buscar("Pivote_Rodilla_D"),
    };
    const base = {};
    for (const [clave, pivote] of Object.entries(pivotes)) {
      if (pivote) base[clave] = pivote.quaternion.clone();
    }
    const laptop = buscar("Interactivo_Laptop");
    if (laptop) {
      base.laptopPosicion = laptop.position.clone();
      base.laptopRotacion = laptop.quaternion.clone();
    }
    const ojos = ["PJ_Ojo_I", "PJ_Ojo_D", "PJ_Brillo_I", "PJ_Brillo_D"].map(buscar).filter(Boolean);
    const pantalla = buscar("PJ_Laptop_Pantalla");
    return { pivotes, base, ojos, laptop, pantalla };
  }, [escena]);

  const estado = useRef({
    giro: 0,
    cabeceo: 0,
    ladeo: 0,
    saludo: 0,
    laptop: mostrandoLaptop ? 1 : 0,
    proximoParpadeo: 2,
    accion: null,
    ultimaAccion: null,
    proximaAccion: 4,
    punteroPrevio: { x: 0, y: 0 },
    ultimoMovimiento: 0,
  });
  const temporal = useMemo(crearTemporales, []);

  useEffect(() => {
    const material = piezas.pantalla?.material;
    const texturas = material?.userData?.texturas;
    if (!texturas) return;
    material.map = noche ? texturas.noche : texturas.dia;
  }, [piezas, noche]);

  useEffect(() => () => document.body.classList.remove("cursor-escena"), []);

  useFrame(({ clock, pointer }, delta) => {
    const s = estado.current;
    const t = clock.getElapsedTime();
    const fase = musica.fase();
    avanzarLaptop(s, mostrandoLaptop, delta);
    const quiereSaludar = saludando && !mostrandoLaptop;
    actualizarAccion(s, t, !mostrandoLaptop && !quiereSaludar);
    const pesoA = pesoAccion(s.accion, t);
    orientarMirada(s, { t, delta, pointer, fase, mostrandoLaptop, pesoA });
    s.saludo += ((quiereSaludar ? 1 : 0) - s.saludo) * Math.min(1, delta * 5);

    const peso = suavizar(s.laptop);
    moverLaptop(piezas, s.laptop, temporal);
    animarCabeza(piezas, s, t, temporal);
    animarRespiracion(piezas, t);
    for (const clave of ["hombroI", "hombroD"]) {
      if (piezas.pivotes[clave]) piezas.pivotes[clave].quaternion.copy(piezas.base[clave]);
    }
    const ocupada = Math.max(s.saludo, pesoA);
    animarTecleo(piezas, (1 - ocupada) * (1 - peso) * 0.7, t, temporal);
    animarAccion(piezas, s, pesoA * (1 - peso), t, temporal);
    sostenerLaptop(piezas, peso, temporal);
    animarSaludo(piezas, s.saludo * (1 - peso), t, temporal);
    animarPie(piezas, t, fase, temporal);
    animarParpadeo(piezas, s, t);
  });

  return createPortal(<primitive object={escena} />, ancla);
}

export default Personaje;
