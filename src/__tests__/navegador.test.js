import { describe, expect, it } from "vitest";
import { USUARIO } from "../data/contacto";
import { cargarGithub, colorDeLenguaje, resumirGithub } from "../data/github";
import { getTrayectoria } from "../data/trayectoria";
import en from "../translations/en/global.json";
import es from "../translations/es/global.json";
import { duracionEnPartes, formatearMes, mesesEntre, tiempoRelativo } from "../utils/fechas";

const PERFIL = { name: "Milagros", followers: 10, following: 2, public_repos: 3 };

function repo(nombre, extra = {}) {
  return {
    name: nombre,
    html_url: `https://github.com/${USUARIO}/${nombre}`,
    description: `Descripción de ${nombre}`,
    language: "JavaScript",
    stargazers_count: 1,
    pushed_at: "2026-12-01T10:00:00Z",
    fork: false,
    archived: false,
    ...extra,
  };
}

function almacenEnMemoria() {
  const datos = new Map();
  return {
    getItem: (clave) => datos.get(clave) ?? null,
    setItem: (clave, valor) => datos.set(clave, valor),
  };
}

function respuestasDeGithub(repos, estado = 200) {
  const llamadas = [];
  const pedirA = async (url) => {
    llamadas.push(url);
    const cuerpo = url.includes("/repos") ? repos : PERFIL;
    return { ok: estado === 200, status: estado, json: async () => cuerpo };
  };
  return { pedirA, llamadas };
}

describe("resumen de GitHub", () => {
  it("deja fuera forks, archivados y enlaces que no son de github.com", () => {
    const datos = resumirGithub(PERFIL, [
      repo("propio"),
      repo("bifurcado", { fork: true }),
      repo("archivado", { archived: true }),
      repo("raro", { html_url: "https://ejemplo.com/raro" }),
    ]);
    expect(datos.repos.map(({ nombre }) => nombre)).toEqual(["propio"]);
  });

  it("ordena por el último push y limita a seis", () => {
    const repos = Array.from({ length: 8 }, (_, i) =>
      repo(`r${i}`, { pushed_at: `2026-0${i + 1}-01T00:00:00Z` })
    );
    const datos = resumirGithub(PERFIL, repos);
    expect(datos.repos).toHaveLength(6);
    expect(datos.repos[0].nombre).toBe("r7");
  });

  it("toma los contadores del perfil y aguanta campos ausentes", () => {
    const datos = resumirGithub(PERFIL, [repo("sin-nada", { description: null, language: null })]);
    expect(datos).toMatchObject({ seguidores: 10, siguiendo: 2, totalRepos: 3 });
    expect(datos.repos[0]).toMatchObject({ descripcion: "", lenguaje: "" });
    expect(resumirGithub(null, null)).toEqual({
      seguidores: 0,
      siguiendo: 0,
      totalRepos: 0,
      repos: [],
    });
  });

  it("conoce el color de los lenguajes habituales", () => {
    expect(colorDeLenguaje("JavaScript")).toBe("#f1e05a");
    expect(colorDeLenguaje("Cobol")).toBeNull();
  });
});

describe("carga de GitHub", () => {
  it("consulta la API pública una vez y reutiliza la caché de la sesión", async () => {
    const almacen = almacenEnMemoria();
    const { pedirA, llamadas } = respuestasDeGithub([repo("portafolio")]);
    const primera = await cargarGithub({ almacen, ahora: 1000, pedirA });
    const segunda = await cargarGithub({ almacen, ahora: 2000, pedirA });
    expect(llamadas).toEqual([
      `https://api.github.com/users/${USUARIO}`,
      `https://api.github.com/users/${USUARIO}/repos?type=owner&sort=pushed&per_page=30`,
    ]);
    expect(segunda).toEqual(primera);
  });

  it("vuelve a consultar cuando la caché caduca", async () => {
    const almacen = almacenEnMemoria();
    const { pedirA, llamadas } = respuestasDeGithub([repo("portafolio")]);
    await cargarGithub({ almacen, ahora: 0, pedirA });
    await cargarGithub({ almacen, ahora: 31 * 60 * 1000, pedirA });
    expect(llamadas).toHaveLength(4);
  });

  it("falla si GitHub no responde bien, sin guardar nada", async () => {
    const almacen = almacenEnMemoria();
    const { pedirA } = respuestasDeGithub([], 403);
    await expect(cargarGithub({ almacen, ahora: 0, pedirA })).rejects.toThrow("403");
    const { pedirA: correcto, llamadas } = respuestasDeGithub([repo("portafolio")]);
    await cargarGithub({ almacen, ahora: 1, pedirA: correcto });
    expect(llamadas).toHaveLength(2);
  });

  it("funciona sin almacenamiento de sesión", async () => {
    const { pedirA } = respuestasDeGithub([repo("portafolio")]);
    const datos = await cargarGithub({ almacen: null, ahora: 0, pedirA });
    expect(datos.repos).toHaveLength(1);
  });
});

describe("fechas", () => {
  it("cuenta los meses de un puesto incluyendo el primero y el último", () => {
    expect(mesesEntre("2025-07", "2026-11")).toBe(17);
    expect(mesesEntre("2019-02", "2019-09")).toBe(8);
    expect(duracionEnPartes("2025-07", "2026-11")).toEqual({ anios: 1, meses: 5 });
    expect(duracionEnPartes("2019-10", "2022-01")).toEqual({ anios: 2, meses: 4 });
  });

  it("escribe el mes abreviado según el idioma", () => {
    expect(formatearMes("2025-07", "es")).toMatch(/jul/i);
    expect(formatearMes("2025-07", "en")).toBe("Jul 2025");
  });

  it("escribe el tiempo transcurrido de forma natural", () => {
    const ahora = Date.parse("2026-12-10T12:00:00Z");
    expect(tiempoRelativo("2026-12-09T12:00:00Z", "es", ahora)).toBe("ayer");
    expect(tiempoRelativo("2026-09-03T12:00:00Z", "en", ahora)).toBe("3 months ago");
    expect(tiempoRelativo("no es fecha", "es", ahora)).toBe("");
  });
});

describe("trayectoria", () => {
  const { experiencia, educacion, certificaciones, idiomas } = getTrayectoria();
  const leer = (objeto, ruta) => ruta.split(".").reduce((valor, parte) => valor?.[parte], objeto);

  it("cada entrada tiene su texto en español y en inglés", () => {
    const claves = [
      ...experiencia.flatMap(({ id }) => [
        `trayectoria.puesto.${id}.cargo`,
        `trayectoria.puesto.${id}.resumen`,
      ]),
      ...educacion.flatMap(({ id, conNota }) => [
        `trayectoria.estudio.${id}.grado`,
        ...(conNota ? [`trayectoria.estudio.${id}.nota`] : []),
      ]),
      ...certificaciones.map(({ id }) => `trayectoria.certificado.${id}`),
      ...idiomas.flatMap((id) => [
        `trayectoria.idioma.${id}.nombre`,
        `trayectoria.idioma.${id}.nivel`,
      ]),
    ];
    for (const idioma of [es, en]) {
      const faltan = claves.filter((clave) => typeof leer(idioma, clave) !== "string");
      expect(faltan).toEqual([]);
    }
  });

  it("la experiencia va de la más reciente a la más antigua y sin fechas imposibles", () => {
    for (const [indice, puesto] of experiencia.entries()) {
      expect(puesto.inicio <= puesto.fin).toBe(true);
      expect(puesto.empresa || puesto.clientes.length).toBeTruthy();
      if (indice > 0) expect(experiencia[indice - 1].inicio > puesto.inicio).toBe(true);
    }
  });
});
