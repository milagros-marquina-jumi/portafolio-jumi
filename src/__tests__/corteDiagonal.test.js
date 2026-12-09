import { describe, expect, it } from "vitest";
import { areaPoligono, poligonoCss, trazarCorte } from "../escena/corteDiagonal";

const PANTALLAS = [
  { ancho: 1536, alto: 730, punto: { x: 1010, y: 420 } },
  { ancho: 1280, alto: 600, punto: { x: 860, y: 350 } },
  { ancho: 390, alto: 844, punto: { x: 300, y: 560 } },
  { ancho: 1920, alto: 950, punto: { x: 0, y: 950 } },
];

describe("corte diagonal de la bienvenida", () => {
  it.each(PANTALLAS)(
    "las dos mitades cubren la pantalla de $ancho x $alto",
    ({ ancho, alto, punto }) => {
      const corte = trazarCorte(punto, ancho, alto);
      const total = corte.mitades.reduce((suma, mitad) => suma + areaPoligono(mitad), 0);
      expect(total).toBeCloseTo(ancho * alto, 0);
    }
  );

  it("en móvil, con la barra pegada a la derecha, sale hacia la esquina superior izquierda", () => {
    const corte = trazarCorte({ x: 355, y: 380 }, 390, 844);
    expect(corte.direccion.x).toBeLessThan(0);
    expect(corte.direccion.y).toBeLessThan(0);
    expect(corte.adelante).toBeGreaterThan(400);
  });

  it("en escritorio apunta hacia la esquina superior derecha", () => {
    const corte = trazarCorte({ x: 1010, y: 420 }, 1536, 730);
    expect(corte.direccion.x).toBeGreaterThan(0);
    expect(corte.direccion.y).toBeLessThan(0);
    const salida = {
      x: corte.origen.x + corte.direccion.x * corte.adelante,
      y: corte.origen.y + corte.direccion.y * corte.adelante,
    };
    expect(salida.x).toBeCloseTo(1536, 3);
    expect(salida.y).toBeCloseTo(0, 3);
  });

  it("separa cada mitad hacia su lado del corte", () => {
    const corte = trazarCorte({ x: 1010, y: 420 }, 1536, 730);
    const [primera, segunda] = corte.mitades;
    expect(primera).toContainEqual({ x: 0, y: 0 });
    expect(segunda).toContainEqual({ x: 1536, y: 730 });
    expect(corte.normal.x).toBeGreaterThan(0);
    expect(corte.normal.y).toBeGreaterThan(0);
  });

  it("no se rompe si el cohete ya está en la esquina", () => {
    const corte = trazarCorte({ x: 1536, y: 0 }, 1536, 730);
    expect(Number.isFinite(corte.direccion.x)).toBe(true);
    expect(corte.mitades.every((mitad) => mitad.length >= 3)).toBe(true);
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
