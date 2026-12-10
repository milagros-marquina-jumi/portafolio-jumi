import { Box3, Vector3 } from "three";

const PREFIJO_NOCHE = "Noche_";
const NOMBRE_PANTALLA_LAMPARA = "Deco_Lampara_Pantalla";
const LAMPARA_POR_DEFECTO = new Vector3(-1.5, 1.4, 0.4);
const BAJADA_BOMBILLA = 0.1;
const NOMBRE_CIELO_NOCHE = "Noche_Cielo";
const NOMBRE_VIDRIO = "Ventana_Vidrio";
const OPACIDAD_VIDRIO = 0.15;
const ORDEN_CIELO_NOCHE = -2;
const ORDEN_DETALLE_NOCHE = -1;
const ORDEN_VIDRIO = 1;
const PATRON_GRUPO = /^HN_(?:dia|noche)_(.+)$/;
const CLAVE_PROGRAMA = "rincon-horneado";

function grupoDe(material) {
  return PATRON_GRUPO.exec(material?.name ?? "")?.[1] ?? null;
}

function sinRayos() {
  return null;
}

function mezclarConAlterno(material, uniformes) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.mapaAlterno = uniformes.mapa;
    shader.uniforms.mezclaAlterno = uniformes.mezcla;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D mapaAlterno;\nuniform float mezclaAlterno;"
      )
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuse * texture2D(mapaAlterno, vMapUv).rgb, mezclaAlterno);"
      );
  };
  material.customProgramCacheKey = () => CLAVE_PROGRAMA;
}

function volverTransparente(objeto, opacidad) {
  const material = objeto.material.clone();
  material.transparent = true;
  material.opacity = opacidad;
  material.depthWrite = false;
  material.toneMapped = false;
  objeto.material = material;
}

function registrarNocturno(horneado, objeto) {
  volverTransparente(objeto, objeto.material.opacity);
  objeto.raycast = sinRayos;
  objeto.castShadow = false;
  objeto.renderOrder = objeto.name === NOMBRE_CIELO_NOCHE ? ORDEN_CIELO_NOCHE : ORDEN_DETALLE_NOCHE;
  horneado.nocturnos.push(objeto);
}

export function posicionDeLampara(escena) {
  const pantalla = escena.getObjectByName(NOMBRE_PANTALLA_LAMPARA);
  if (!pantalla) return LAMPARA_POR_DEFECTO.clone();
  escena.updateMatrixWorld(true);
  const centro = new Box3().setFromObject(pantalla).getCenter(new Vector3());
  centro.y -= BAJADA_BOMBILLA;
  return centro;
}

export function prepararHorneado(escena, base) {
  if (escena.userData.horneado) return escena.userData.horneado;
  const horneado = { base, mezcla: { value: 0 }, atlas: new Map(), nocturnos: [], alterno: null };
  const mallas = [];
  escena.traverse((objeto) => {
    if (objeto.isMesh) mallas.push(objeto);
  });
  for (const objeto of mallas) {
    objeto.castShadow = true;
    objeto.receiveShadow = false;
    objeto.material.toneMapped = false;
    if (objeto.name === NOMBRE_VIDRIO) {
      volverTransparente(objeto, OPACIDAD_VIDRIO);
      objeto.renderOrder = ORDEN_VIDRIO;
      continue;
    }
    if (objeto.name.startsWith(PREFIJO_NOCHE)) {
      registrarNocturno(horneado, objeto);
      continue;
    }
    const grupo = grupoDe(objeto.material);
    if (!grupo || !objeto.material.map || horneado.atlas.has(grupo)) continue;
    const uniformes = { mapa: { value: objeto.material.map }, mezcla: horneado.mezcla };
    mezclarConAlterno(objeto.material, uniformes);
    horneado.atlas.set(grupo, uniformes);
  }
  escena.userData.horneado = horneado;
  return horneado;
}

export function unirHorneadoAlterno(horneado, escenaBase, escenaAlterna) {
  if (horneado.alterno) return horneado.alterno;
  const texturas = [];
  const nocturnos = [];
  escenaAlterna.traverse((objeto) => {
    if (!objeto.isMesh) return;
    if (objeto.name.startsWith(PREFIJO_NOCHE)) {
      if (horneado.base === "dia") nocturnos.push(objeto.clone());
      return;
    }
    const uniformes = horneado.atlas.get(grupoDe(objeto.material));
    const mapa = objeto.material.map;
    if (!uniformes || !mapa || uniformes.mapa.value === mapa) return;
    uniformes.mapa.value = mapa;
    texturas.push(mapa);
  });
  for (const objeto of nocturnos) {
    registrarNocturno(horneado, objeto);
    escenaBase.add(objeto);
  }
  horneado.alterno = { texturas };
  aplicarMezclaHorneado(horneado, nocheDeBase(horneado));
  return horneado.alterno;
}

function nocheDeBase(horneado) {
  return horneado.base === "noche" ? 1 : 0;
}

export function destinoHorneado(horneado, noche) {
  if (horneado.alterno) return noche ? 1 : 0;
  return nocheDeBase(horneado);
}

export function aplicarMezclaHorneado(horneado, noche) {
  horneado.mezcla.value = horneado.base === "noche" ? 1 - noche : noche;
  for (const objeto of horneado.nocturnos) {
    objeto.material.opacity = noche;
    objeto.visible = noche > 0.002;
  }
}
