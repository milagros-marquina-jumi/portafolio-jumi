import { describe, expect, it } from "vitest";
import {
  DURACION_DESPEGUE,
  despegue,
  ENCENDIDO,
  fotogramasMitades,
  LLEGADA,
  llegada,
  medirDiagonal,
  mitades,
  poligonoCss,
  puntoEn,
} from "../escena/vueloCohete";

const PANTALLAS = [
  [1536, 730],
  [2744, 986],
  [390, 844],
];

function area(puntos) {
  let doble = 0;
  for (let i = 0; i < puntos.length; i += 1) {
    const a = puntos[i];
    const b = puntos[(i + 1) % puntos.length];
    doble += a.x * b.y - b.x * a.y;
  }
  return Math.abs(doble) / 2;
}

function contiene(puntos, { x, y }) {
  let dentro = false;
  for (let i = 0, j = puntos.length - 1; i < puntos.length; j = i, i += 1) {
    const a = puntos[i];
    const b = puntos[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) dentro = !dentro;
  }
  return dentro;
}

describe("vuelo del cohete en la bienvenida", () => {
  it.each(PANTALLAS)(
    "la diagonal va de la esquina inferior izquierda a la superior derecha en %i x %i",
    (ancho, alto) => {
      const diagonal = medirDiagonal(ancho, alto);
      expect(puntoEn(diagonal, 0)).toEqual({ x: 0, y: alto });
      const fin = puntoEn(diagonal, diagonal.largo);
      expect(fin.x).toBeCloseTo(ancho, 6);
      expect(fin.y).toBeCloseTo(0, 6);
    }
  );

  it("el cohete entra desde fuera de la pantalla y se queda dentro", () => {
    const diagonal = medirDiagonal(1536, 730);
    expect(llegada(0, diagonal).distancia).toBeLessThan(-diagonal.largoCohete / 2);
    const espera = llegada(LLEGADA + 1, diagonal);
    expect(espera.reposo).toBe(true);
    expect(espera.distancia).toBeGreaterThan(0);
    expect(espera.giro).toBeCloseTo(0, 6);
  });

  it("antes de despegar las dos mitades cubren toda la pantalla sin abertura", () => {
    const diagonal = medirDiagonal(1536, 730);
    const inicio = despegue(0, diagonal, 200);
    const [primera, segunda] = mitades(diagonal, inicio);
    expect(area(primera) + area(segunda)).toBeCloseTo(1536 * 730, 0);
  });

  it("detrás del cohete la pantalla se abre en cuña", () => {
    const diagonal = medirDiagonal(1536, 730);
    const enVuelo = despegue(ENCENDIDO + 0.6, diagonal, 200);
    expect(enVuelo.distancia).toBeGreaterThan(200);
    const [primera, segunda] = mitades(diagonal, enVuelo);
    const enLaCuna = puntoEn(diagonal, enVuelo.cola / 2, 1);
    const delante = puntoEn(diagonal, enVuelo.cola + 40, 1);
    expect(contiene(primera, enLaCuna) || contiene(segunda, enLaCuna)).toBe(false);
    expect(contiene(segunda, delante)).toBe(true);
  });

  it("al final el cohete sale por la esquina superior derecha y las mitades se separan", () => {
    const diagonal = medirDiagonal(390, 844);
    const final = despegue(DURACION_DESPEGUE, diagonal, 80);
    expect(final.distancia).toBeGreaterThan(diagonal.largo + diagonal.largoCohete / 2);
    expect(final.separacion).toBeCloseTo(1, 6);
    expect(final.estela).toBe(0);
  });

  it("prepara fotogramas para las dos mitades con el mismo número de vértices", () => {
    const diagonal = medirDiagonal(1280, 600);
    const [original, copia] = fotogramasMitades(diagonal, 150, 24);
    expect(original).toHaveLength(25);
    expect(copia).toHaveLength(25);
    expect(original[0].clipPath).toBe("none");
    expect(original.at(-1).clipPath.startsWith("polygon(")).toBe(true);
    for (const fotograma of copia) expect(fotograma.clipPath.split(",")).toHaveLength(4);
    expect(original.at(-1).offset).toBe(1);
  });

  it("escribe el polígono en píxeles para clip-path", () => {
    expect(
      poligonoCss([
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 0, y: 5 },
      ])
    ).toBe("polygon(0.0px 0.0px, 10.0px 0.0px, 0.0px 5.0px)");
  });
});
