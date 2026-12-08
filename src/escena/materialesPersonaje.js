import {
  BackSide,
  CanvasTexture,
  DataTexture,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
  SRGBColorSpace,
} from "three";

const TONOS = new Uint8Array([105, 185, 255]);
const COLOR_CONTORNO = "#1c1a19";
const GROSOR_CONTORNO = 0.0055;
const SIN_CONTORNO = [
  "PJ_Ojo",
  "PJ_Brillo",
  "PJ_Pestana",
  "PJ_Boca",
  "PJ_Laptop_Pantalla",
  "PJ_Laptop_Teclado",
];

let mapaTonos = null;

function obtenerMapaTonos() {
  if (mapaTonos) return mapaTonos;
  mapaTonos = new DataTexture(TONOS, TONOS.length, 1, RedFormat);
  mapaTonos.minFilter = NearestFilter;
  mapaTonos.magFilter = NearestFilter;
  mapaTonos.generateMipmaps = false;
  mapaTonos.needsUpdate = true;
  return mapaTonos;
}

export function materialToon(original) {
  return new MeshToonMaterial({
    color: original.color.clone(),
    gradientMap: obtenerMapaTonos(),
    name: original.name,
  });
}

export function materialContorno() {
  const material = new MeshBasicMaterial({ color: COLOR_CONTORNO, side: BackSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\ntransformed += normalize(normal) * ${GROSOR_CONTORNO.toFixed(4)};`
    );
  };
  return material;
}

export function llevaContorno(nombre) {
  return !SIN_CONTORNO.some((prefijo) => nombre.startsWith(prefijo));
}

export function texturaEscritorio() {
  const lienzo = document.createElement("canvas");
  lienzo.width = 640;
  lienzo.height = 400;
  const ctx = lienzo.getContext("2d");
  ctx.fillStyle = "#161514";
  ctx.fillRect(0, 0, 640, 400);
  ctx.fillStyle = "#211f1d";
  ctx.fillRect(0, 0, 640, 26);
  ctx.fillStyle = "#e7a83b";
  ctx.beginPath();
  ctx.arc(18, 13, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(548, 7, 80, 12);
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = "#e7a83b";
    ctx.fillRect(16, 46 + i * 52, 26, 20);
    ctx.fillStyle = "#3a3633";
    ctx.fillRect(12, 70 + i * 52, 34, 5);
  }
  ctx.fillStyle = "#211f1d";
  ctx.fillRect(90, 46, 470, 290);
  ctx.fillStyle = "#2b2826";
  ctx.fillRect(90, 46, 470, 24);
  ctx.fillStyle = "#9dc54c";
  ctx.fillRect(104, 54, 90, 8);
  for (let fila = 0; fila < 2; fila += 1) {
    for (let col = 0; col < 3; col += 1) {
      const x = 196 + col * 120;
      const y = 92 + fila * 116;
      ctx.fillStyle = "#2b2826";
      ctx.fillRect(x, y, 108, 100);
      ctx.fillStyle = ["#3d5a8a", "#8a5a3d", "#e7a83b", "#5a8a3d", "#6a4a8a", "#3d7a8a"][
        fila * 3 + col
      ];
      ctx.fillRect(x + 6, y + 6, 96, 60);
      ctx.fillStyle = "#cfc8bc";
      ctx.fillRect(x + 6, y + 74, 70, 6);
    }
  }
  ctx.fillStyle = "#211f1d";
  ctx.fillRect(220, 356, 200, 32);
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i === 1 ? "#e7a83b" : "#3a3633";
    ctx.fillRect(232 + i * 38, 362, 24, 20);
  }
  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  return textura;
}
