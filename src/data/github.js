import { USUARIO } from "./contacto";

const API = "https://api.github.com";
const ORIGEN_REPOS = "https://github.com/";
const CLAVE_CACHE = `portafolio:github:${USUARIO}`;
const VIGENCIA_MS = 30 * 60 * 1000;
const LIMITE_REPOS = 6;

const COLORES_LENGUAJE = {
  CSS: "#663399",
  Dart: "#00b4ab",
  HTML: "#e34c26",
  Java: "#b07219",
  JavaScript: "#f1e05a",
  Kotlin: "#a97bff",
  Python: "#3572a5",
  Shell: "#89e051",
  Swift: "#f05138",
  TypeScript: "#3178c6",
  Vue: "#41b883",
};

export function colorDeLenguaje(lenguaje) {
  return COLORES_LENGUAJE[lenguaje] ?? null;
}

function numero(valor) {
  return Number.isFinite(valor) ? valor : 0;
}

export function resumirGithub(perfil, repos) {
  const lista = Array.isArray(repos) ? repos : [];
  const publicos = lista
    .filter((repo) => !repo.fork && !repo.archived && repo.html_url?.startsWith(ORIGEN_REPOS))
    .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
    .slice(0, LIMITE_REPOS)
    .map((repo) => ({
      nombre: repo.name,
      url: repo.html_url,
      descripcion: repo.description ?? "",
      lenguaje: repo.language ?? "",
      estrellas: numero(repo.stargazers_count),
      actualizado: repo.pushed_at,
    }));

  return {
    seguidores: numero(perfil?.followers),
    siguiendo: numero(perfil?.following),
    totalRepos: Number.isFinite(perfil?.public_repos) ? perfil.public_repos : publicos.length,
    repos: publicos,
  };
}

function almacenDeSesion() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

function leerCache(almacen, ahora) {
  try {
    const guardado = JSON.parse(almacen?.getItem(CLAVE_CACHE) ?? "null");
    return guardado && ahora - guardado.fecha < VIGENCIA_MS ? guardado.datos : null;
  } catch {
    return null;
  }
}

function guardarCache(almacen, ahora, datos) {
  try {
    almacen?.setItem(CLAVE_CACHE, JSON.stringify({ fecha: ahora, datos }));
  } catch {
    return;
  }
}

async function pedir(ruta, signal, pedirA) {
  const respuesta = await pedirA(`${API}${ruta}`, {
    signal,
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!respuesta.ok) throw new Error(`GitHub respondió ${respuesta.status} en ${ruta}`);
  return respuesta.json();
}

export async function cargarGithub({
  signal,
  almacen = almacenDeSesion(),
  ahora = Date.now(),
  pedirA = globalThis.fetch,
} = {}) {
  const enCache = leerCache(almacen, ahora);
  if (enCache) return enCache;

  const [perfil, repos] = await Promise.all([
    pedir(`/users/${USUARIO}`, signal, pedirA),
    pedir(`/users/${USUARIO}/repos?type=owner&sort=pushed&per_page=30`, signal, pedirA),
  ]);
  const datos = resumirGithub(perfil, repos);
  guardarCache(almacen, ahora, datos);
  return datos;
}
