import { describe, expect, it } from "vitest";
import { desplazamientoDeRaiz } from "../escena/perros/animadorPerro";
import { ACTIVIDADES, elegirActividad, reaccionAlClic } from "../escena/perros/cerebroPerro";
import { PERROS, POSTURA_DE_CLIP } from "../escena/perros/datosPerros";
import {
  crearNavegadorEscritorio,
  mismaZona,
  zonaLibreEscritorio,
} from "../escena/perros/navegadorEscritorio";
import { crearPaseo } from "../escena/perros/paseoPerro";
import { crearSuelo } from "../escena/perros/sueloRincon";

function semilla(valor) {
  let estado = valor;
  return () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296;
    return estado / 4294967296;
  };
}

function rectanguloSuelo(minX, minZ, maxX, maxZ, y = 0) {
  return [
    [minX, y, minZ, maxX, y, minZ, maxX, y, maxZ],
    [minX, y, minZ, maxX, y, maxZ, minX, y, maxZ],
  ];
}

function caja(minX, minZ, maxX, maxZ, alto) {
  const caras = [];
  const pared = (ax, az, bx, bz) => {
    caras.push([ax, 0, az, bx, 0, bz, bx, alto, bz]);
    caras.push([ax, 0, az, bx, alto, bz, ax, alto, az]);
  };
  pared(minX, minZ, maxX, minZ);
  pared(maxX, minZ, maxX, maxZ);
  pared(maxX, maxZ, minX, maxZ);
  pared(minX, maxZ, minX, minZ);
  return caras;
}

function cuarto(...piezas) {
  return new Float32Array(piezas.flat(2));
}

function recorrido(camino, desde) {
  let largo = 0;
  let previo = desde;
  for (const punto of camino) {
    largo += Math.hypot(punto.x - previo.x, punto.z - previo.z);
    previo = punto;
  }
  return largo;
}

describe("suelo del rincón", () => {
  const suelo = crearSuelo(cuarto(rectanguloSuelo(-1, -1, 1, 1), caja(-0.2, -0.6, 0.2, 0.6, 0.5)));

  it("cubre el suelo con celdas de 4 cm", () => {
    expect(suelo.columnas).toBe(50);
    expect(suelo.filas).toBe(50);
    expect(suelo.alturaEn(0.5, 0.5)).toBe(0);
  });

  it("los obstáculos no tienen holgura y el espacio abierto sí", () => {
    expect(suelo.holgura(0, 0)).toBe(0);
    expect(suelo.holgura(-0.6, 0)).toBeGreaterThan(0.3);
    expect(suelo.holgura(5, 5)).toBe(0);
  });

  it("rodea el obstáculo sin atravesarlo", () => {
    const desde = { x: -0.7, z: 0 };
    const hasta = { x: 0.7, z: 0 };
    const camino = suelo.buscarCamino(desde, hasta, 0.1);
    expect(camino).not.toBeNull();
    expect(camino.at(-1)).toEqual(hasta);
    expect(recorrido(camino, desde)).toBeGreaterThan(1.6);
    let previo = desde;
    for (const punto of camino) {
      expect(suelo.lineaLibre(previo, punto, 0.1)).toBe(true);
      previo = punto;
    }
  });

  it("va en línea recta si no hay nada en medio", () => {
    expect(suelo.buscarCamino({ x: -0.7, z: -0.85 }, { x: 0.7, z: -0.85 }, 0.1)).toEqual([
      { x: 0.7, z: -0.85 },
    ]);
  });

  it("devuelve null si una pared corta el paso", () => {
    const cerrado = crearSuelo(cuarto(rectanguloSuelo(-1, -1, 1, 1), caja(-0.1, -1, 0.1, 1, 1)));
    expect(cerrado.buscarCamino({ x: -0.7, z: 0 }, { x: 0.7, z: 0 }, 0.1)).toBeNull();
  });

  it("esquiva a otro perro que estorba", () => {
    const libre = crearSuelo(cuarto(rectanguloSuelo(-1, -1, 1, 1)));
    const desde = { x: -0.7, z: 0 };
    const camino = libre.buscarCamino(desde, { x: 0.7, z: 0 }, 0.1, [{ x: 0, z: 0, radio: 0.3 }]);
    expect(camino.length).toBeGreaterThan(1);
    expect(camino.every((p) => Math.hypot(p.x, p.z) >= 0.3)).toBe(true);
  });

  it("sin suelo no hay mapa", () => {
    expect(crearSuelo(cuarto(caja(0, 0, 1, 1, 1)))).toBeNull();
  });
});

describe("cerebro de los perros", () => {
  it("elige actividades conocidas con duraciones dentro de su rango", () => {
    const aleatorio = semilla(7);
    for (let i = 0; i < 300; i += 1) {
      const actividad = elegirActividad(PERROS.milo.gustos, null, aleatorio);
      const definicion = ACTIVIDADES[actividad.tipo];
      expect(definicion).toBeDefined();
      if (definicion.duracion) {
        expect(actividad.duracion).toBeGreaterThanOrEqual(definicion.duracion[0]);
        expect(actividad.duracion).toBeLessThanOrEqual(definicion.duracion[1]);
      }
    }
  });

  it("casi nunca repite la misma actividad seguida", () => {
    const aleatorio = semilla(3);
    let anterior = null;
    let repetidas = 0;
    for (let i = 0; i < 2000; i += 1) {
      const { tipo } = elegirActividad(PERROS.copito.gustos, anterior, aleatorio);
      if (tipo === anterior) repetidas += 1;
      anterior = tipo;
    }
    expect(repetidas / 2000).toBeLessThan(0.05);
  });

  it("todas las actividades usan clips con postura conocida", () => {
    for (const actividad of Object.values(ACTIVIDADES)) {
      if (actividad.clip) expect(POSTURA_DE_CLIP[actividad.clip]).toBe(actividad.postura);
      if (actividad.desplazamiento) expect(POSTURA_DE_CLIP[actividad.desplazamiento]).toBe("pie");
    }
  });

  it("al hacer clic juega o mueve la cola mirando a la cámara", () => {
    const reaccion = reaccionAlClic(semilla(1));
    expect(["jugar", "cola"]).toContain(reaccion.tipo);
    expect(reaccion.mirar).toBe("camara");
    expect(reaccion.postura).toBe("pie");
  });
});

describe("desplazamiento de raíz de las transiciones", () => {
  it("mide cuánto avanza el cuerpo entre el final de la transición y el bucle", () => {
    const transicion = { tracks: [{ name: "Rig.position", values: [0, 0, 0, 0, 0.04, 0.09] }] };
    const bucle = { tracks: [{ name: "Rig.position", values: [0, 0.04, 0, 0, 0.04, 0] }] };
    const { x, z } = desplazamientoDeRaiz(transicion, bucle, "Rig");
    expect(x).toBeCloseTo(0);
    expect(z).toBeCloseTo(0.09);
    expect(desplazamientoDeRaiz(transicion, bucle, "Otro")).toEqual({ x: 0, z: 0 });
  });

  it("usa la pose de reposo si al bucle le quitaron la pista constante de la raíz", () => {
    const transicion = { tracks: [{ name: "Rig.position", values: [0, 0, 0, 0, 0.04, 0.09] }] };
    const bucleSinRaiz = { tracks: [] };
    const { x, z } = desplazamientoDeRaiz(transicion, bucleSinRaiz, "Rig", [0, 0.04, 0]);
    expect(x).toBeCloseTo(0);
    expect(z).toBeCloseTo(0.09);
    expect(desplazamientoDeRaiz(transicion, bucleSinRaiz, "Rig")).toEqual({ x: 0, z: 0 });
  });
});

function animadorFalso() {
  const estado = { postura: "pie", accion: { timeScale: 1 }, clip: null, alDesplazar: null };
  return {
    estado,
    tiene: () => true,
    iniciarEn: (clip) => {
      estado.postura = POSTURA_DE_CLIP[clip];
      estado.clip = clip;
    },
    irAPostura: (postura) => {
      estado.postura = postura;
    },
    reproducir: (clip, velocidad = 1) => {
      if (POSTURA_DE_CLIP[clip] !== estado.postura) return false;
      estado.clip = clip;
      estado.accion.timeScale = velocidad;
      return true;
    },
    actualizar: () => {},
    get postura() {
      return estado.postura;
    },
    enTransicion: false,
    get posturaVisible() {
      return estado.postura;
    },
    set alDesplazar(funcion) {
      estado.alDesplazar = funcion;
    },
  };
}

function navegadorFalso(aleatorio) {
  return {
    visible: () => true,
    destino: () => ({ x: aleatorio() * 2 - 1, z: aleatorio() * 2 - 1 }),
    camino: (_, hasta) => [hasta],
    bloqueado: () => false,
    mirarA: () => 0,
    altura: () => 0,
  };
}

describe("paseo de un perro", () => {
  it("pasea, descansa y no se queda colgado en ninguna fase", () => {
    const aleatorio = semilla(11);
    const animador = animadorFalso();
    animador.iniciarEn("Acostado");
    const cuerpo = { x: 0, z: 0, yaw: 0, destino: null };
    const paseo = crearPaseo({
      animador,
      navegador: navegadorFalso(aleatorio),
      datos: PERROS.copito,
      cuerpo,
      inicio: { restante: 1 },
      aleatorio,
    });
    const fases = new Set();
    const clips = new Set();
    let fasesSeguidas = 0;
    let faseAnterior = null;
    for (let paso = 0; paso < 60 * 240; paso += 1) {
      paseo.actualizar(1 / 60);
      fases.add(paseo.estado.fase);
      clips.add(animador.estado.clip);
      fasesSeguidas = paseo.estado.fase === faseAnterior ? fasesSeguidas + 1 : 0;
      faseAnterior = paseo.estado.fase;
      expect(fasesSeguidas).toBeLessThan(60 * 40);
      expect(Number.isFinite(cuerpo.x) && Number.isFinite(cuerpo.z)).toBe(true);
    }
    expect(fases).toContain("caminar");
    expect(fases).toContain("actividad");
    expect(clips).toContain("Caminar");
    expect(Math.abs(cuerpo.x)).toBeLessThan(1.5);
  });

  it("reacciona al clic aunque esté tumbado", () => {
    const animador = animadorFalso();
    animador.iniciarEn("Dormir");
    const cuerpo = { x: 0, z: 0, yaw: 2, destino: null };
    const paseo = crearPaseo({
      animador,
      navegador: navegadorFalso(semilla(5)),
      datos: PERROS.cerecita,
      cuerpo,
      inicio: { restante: 30 },
      aleatorio: semilla(5),
    });
    paseo.reaccionar();
    for (let paso = 0; paso < 120; paso += 1) paseo.actualizar(1 / 60);
    expect(animador.postura).toBe("pie");
    expect(["Jugar", "Cola"]).toContain(animador.estado.clip);
    expect(Math.abs(cuerpo.yaw)).toBeLessThan(0.15);
  });
});

describe("perros del escritorio y el dock", () => {
  const ESCALA = 115;
  const dockDe = (anchoPantalla, anchoDock, alto = 980) => ({
    left: (anchoPantalla - anchoDock) / 2,
    right: (anchoPantalla + anchoDock) / 2,
    top: alto - 8 - 64,
    width: anchoDock,
  });
  const lienzoDe = (ancho, alto = 980) => ({ left: 0, width: ancho, bottom: alto });

  it("en pantalla ancha cada lado tiene su tramo y ninguno pisa el dock", () => {
    const dock = dockDe(1920, 570);
    const zona = zonaLibreEscritorio({ lienzo: lienzoDe(1920), dock, escala: ESCALA });
    expect(zona.suelo).toBe(14);
    const bordeIzquierdo = (dock.left - 960) / ESCALA;
    const bordeDerecho = (dock.right - 960) / ESCALA;
    expect(zona.tramos[-1][1]).toBeLessThan(bordeIzquierdo);
    expect(zona.tramos[1][0]).toBeGreaterThan(bordeDerecho);
  });

  it("si no caben a los lados, el suelo sube por encima del dock", () => {
    const dock = dockDe(390, 300, 700);
    const zona = zonaLibreEscritorio({ lienzo: lienzoDe(390, 700), dock, escala: 85 });
    expect(zona.tramos).toBeNull();
    expect(zona.suelo).toBeGreaterThanOrEqual(700 - dock.top);
  });

  it("sin dock usan todo el ancho", () => {
    const zona = zonaLibreEscritorio({ lienzo: lienzoDe(1280), dock: null, escala: ESCALA });
    expect(zona).toMatchObject({ suelo: 14, tramos: null });
    expect(zona.actual[1]).toBeCloseTo(1280 / ESCALA / 2 - 0.35);
  });

  it("los destinos de cada perro se quedan en su lado del dock", () => {
    const limites = zonaLibreEscritorio({
      lienzo: lienzoDe(1920),
      dock: dockDe(1920, 570),
      escala: ESCALA,
    });
    const perros = new Map([
      ["copito", { x: -6, z: 0 }],
      ["milo", { x: 6, z: 0 }],
    ]);
    const aleatorio = semilla(7);
    for (const [perro, lado] of [
      ["copito", -1],
      ["milo", 1],
    ]) {
      const navegador = crearNavegadorEscritorio({
        limites,
        perros,
        propio: perro,
        carril: 0,
        lado,
        aleatorio,
      });
      const [minimo, maximo] = limites.tramos[lado];
      for (const destino of ["libre", "lejos", "compania", "rincon"]) {
        for (let i = 0; i < 20; i += 1) {
          const punto = navegador.destino({ destino }, perros.get(perro));
          expect(punto.x).toBeGreaterThanOrEqual(minimo);
          expect(punto.x).toBeLessThanOrEqual(maximo);
        }
      }
      const rincon = navegador.destino({ destino: "rincon" }, perros.get(perro));
      expect(Math.sign(rincon.x)).toBe(lado);
    }
  });

  it("no cambia de zona por diferencias de unos pocos píxeles", () => {
    const base = zonaLibreEscritorio({
      lienzo: lienzoDe(1920),
      dock: dockDe(1920, 570),
      escala: ESCALA,
    });
    const casi = zonaLibreEscritorio({
      lienzo: lienzoDe(1920),
      dock: dockDe(1920, 580),
      escala: ESCALA,
    });
    const otra = zonaLibreEscritorio({
      lienzo: lienzoDe(900),
      dock: dockDe(900, 570),
      escala: ESCALA,
    });
    expect(mismaZona(base, casi)).toBe(true);
    expect(mismaZona(base, otra)).toBe(false);
  });
});
