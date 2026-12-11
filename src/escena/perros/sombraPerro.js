import {
  AnimationClip,
  Box3,
  DataTexture,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MultiplyBlending,
  PlaneGeometry,
  Vector3,
} from "three";

export const NOMBRE_SOMBRA = "Sombra_Perro";

const TAMANO_TEXTURA = 64;
const MARGEN = 1.5;
const ALTURA = 0.004;
const SALTO_MUESTRAS = 3;
const COLOR = "#4c4363";
const VELOCIDAD_AJUSTE = 3;
const LIMITE_SUELO = 0.02;
const CLIP_DE_POSTURA = { pie: "Respirar", sentado: "Sentado", acostado: "Acostado" };
const GEOMETRIA = new PlaneGeometry(1, 1);

let textura = null;

function sinRayos() {
  return null;
}

function texturaDeSombra() {
  if (textura) return textura;
  const lado = TAMANO_TEXTURA;
  const datos = new Uint8Array(lado * lado * 4);
  for (let y = 0; y < lado; y += 1) {
    for (let x = 0; x < lado; x += 1) {
      const dx = ((x + 0.5) / lado) * 2 - 1;
      const dy = ((y + 0.5) / lado) * 2 - 1;
      const caida = 1 - MathUtils.smoothstep(Math.hypot(dx, dy), 0.5, 1);
      const i = (y * lado + x) * 4;
      datos[i] = 255;
      datos[i + 1] = 255;
      datos[i + 2] = 255;
      datos[i + 3] = Math.round(caida * 255);
    }
  }
  textura = new DataTexture(datos, lado, lado);
  textura.needsUpdate = true;
  return textura;
}

export function crearSombra({ multiplicar = true, color = COLOR } = {}) {
  const fusion = multiplicar ? { blending: MultiplyBlending, premultipliedAlpha: true } : {};
  const sombra = new Mesh(
    GEOMETRIA,
    new MeshBasicMaterial({
      map: texturaDeSombra(),
      color,
      ...fusion,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  sombra.name = NOMBRE_SOMBRA;
  sombra.rotation.x = -Math.PI / 2;
  sombra.raycast = sinRayos;
  sombra.userData.esPerro = true;
  return sombra;
}

export function huellaDe(escena) {
  escena.updateMatrixWorld(true);
  const inversa = new Matrix4().copy(escena.matrixWorld).invert();
  const relativa = new Matrix4();
  const punto = new Vector3();
  const caja = new Box3();
  escena.traverse((objeto) => {
    if (!objeto.isMesh || objeto.name === NOMBRE_SOMBRA || objeto.userData.esCaja) return;
    relativa.multiplyMatrices(inversa, objeto.matrixWorld);
    const posiciones = objeto.geometry.attributes.position;
    for (let i = 0; i < posiciones.count; i += SALTO_MUESTRAS) {
      objeto.getVertexPosition(i, punto).applyMatrix4(relativa);
      caja.expandByPoint(punto);
    }
  });
  return caja;
}

export function huellasPorPostura(escena, mezclador, clips) {
  const huellas = {};
  for (const [postura, nombre] of Object.entries(CLIP_DE_POSTURA)) {
    const clip = AnimationClip.findByName(clips, nombre);
    if (!clip) continue;
    const accion = mezclador.clipAction(clip);
    accion.reset().play();
    mezclador.update(0);
    const caja = huellaDe(escena);
    accion.stop();
    if (caja.isEmpty()) continue;
    huellas[postura] = {
      centro: caja.getCenter(new Vector3()),
      tamano: caja.getSize(new Vector3()),
      suelo: MathUtils.clamp(caja.min.y, -LIMITE_SUELO, LIMITE_SUELO),
    };
  }
  return huellas;
}

export function ajustarSombra(sombra, huella, delta = Number.POSITIVE_INFINITY) {
  if (!huella) return;
  const paso = Math.min(1, delta * VELOCIDAD_AJUSTE);
  sombra.position.x += (huella.centro.x - sombra.position.x) * paso;
  sombra.position.z += (huella.centro.z - sombra.position.z) * paso;
  sombra.position.y = huella.suelo + ALTURA;
  sombra.scale.x += (huella.tamano.x * MARGEN - sombra.scale.x) * paso;
  sombra.scale.y += (huella.tamano.z * MARGEN - sombra.scale.y) * paso;
}
