import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export const RUTA_COHETE = new URL("../assets/models/cohete-v4.glb", import.meta.url).href;
export const EXPOSICION = 0.96;

export function configurarCargador(cargador) {
  cargador.setMeshoptDecoder(MeshoptDecoder);
}
