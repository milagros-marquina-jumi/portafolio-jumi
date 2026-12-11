const CANALES_UV = 4;
const MAPAS = [
  "map",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "aoMap",
  "emissiveMap",
  "clearcoatMap",
  "sheenColorMap",
];

function canalValido(canal) {
  return Number.isInteger(canal) && canal >= 0 && canal < CANALES_UV;
}

export function corregirCanalesUV(raiz) {
  raiz.traverse((objeto) => {
    if (!objeto.isMesh) return;
    const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
    for (const material of materiales) {
      for (const clave of MAPAS) {
        const textura = material?.[clave];
        if (textura && !canalValido(textura.channel)) textura.channel = 0;
      }
    }
  });
  return raiz;
}
