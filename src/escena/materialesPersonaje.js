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
    map: original.map ?? null,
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

const ANCHO_PANTALLA = 640;
const ALTO_PANTALLA = 400;
const COLORES_DOCK = [
  "#e7a83b",
  "#8bb83f",
  "#3d8bd9",
  "#2d2b29",
  "#c9503e",
  "#24292f",
  "#0a66c2",
  "#1fae55",
];

function dibujarFondo(ctx, imagen, noche) {
  ctx.fillStyle = noche ? "#141821" : "#e9e1d6";
  ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);
  if (!imagen) return;
  const escala = Math.max(ANCHO_PANTALLA / imagen.width, ALTO_PANTALLA / imagen.height);
  const ancho = imagen.width * escala;
  const alto = imagen.height * escala;
  ctx.drawImage(imagen, (ANCHO_PANTALLA - ancho) / 2, (ALTO_PANTALLA - alto) / 2, ancho, alto);
}

function dibujarSistema(ctx, noche) {
  ctx.fillStyle = noche ? "rgba(20, 20, 24, 0.55)" : "rgba(246, 244, 240, 0.6)";
  ctx.fillRect(0, 0, ANCHO_PANTALLA, 18);
  ctx.fillStyle = "#e7a83b";
  ctx.beginPath();
  ctx.arc(14, 9, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = noche ? "rgba(255, 255, 255, 0.85)" : "rgba(30, 30, 30, 0.8)";
  ctx.fillRect(26, 6, 46, 6);
  ctx.fillRect(560, 6, 66, 6);
  const anchoDock = COLORES_DOCK.length * 34 + 14;
  const xDock = (ANCHO_PANTALLA - anchoDock) / 2;
  ctx.fillStyle = noche ? "rgba(40, 40, 46, 0.6)" : "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.roundRect(xDock, ALTO_PANTALLA - 46, anchoDock, 40, 12);
  ctx.fill();
  COLORES_DOCK.forEach((color, indice) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(xDock + 10 + indice * 34, ALTO_PANTALLA - 40, 28, 28, 7);
    ctx.fill();
  });
}

export function texturaEscritorio(urlFondo, noche) {
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO_PANTALLA;
  lienzo.height = ALTO_PANTALLA;
  const ctx = lienzo.getContext("2d");
  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  textura.flipY = false;
  const dibujar = (imagen) => {
    dibujarFondo(ctx, imagen, noche);
    dibujarSistema(ctx, noche);
    textura.needsUpdate = true;
  };
  dibujar(null);
  const imagen = new Image();
  imagen.onload = () => dibujar(imagen);
  imagen.src = urlFondo;
  return textura;
}
