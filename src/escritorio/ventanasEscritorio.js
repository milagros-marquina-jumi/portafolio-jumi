const ALTO_BARRA = 28;
const RESERVA_DOCK = 92;
const MARGEN = 12;
const PREFIJO_PROYECTO = "proyecto:";

const MEDIDAS = {
  proyectos: { ancho: 940, alto: 600, dx: -80, dy: 0 },
  "sobre-mi": { ancho: 900, alto: 590, dx: -10, dy: 22 },
  correo: { ancho: 820, alto: 600, dx: 40, dy: 12 },
  terminal: { ancho: 600, alto: 360, dx: 200, dy: 150 },
  proyecto: { ancho: 900, alto: 610, dx: 20, dy: 34 },
};

function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), Math.max(minimo, maximo));
}

function partesDeRuta(ruta) {
  return ruta.split("/").filter(Boolean);
}

export function esVentanaProyecto(id) {
  return id.startsWith(PREFIJO_PROYECTO);
}

export function idVentanaProyecto(tipo, nombre) {
  return `${PREFIJO_PROYECTO}${tipo}:${nombre}`;
}

export function datosVentanaProyecto(id) {
  const [, tipo, nombre] = id.split(":");
  return { tipo, nombre };
}

export function ventanaDeRuta(ruta) {
  const [raiz, tipo, nombre] = partesDeRuta(ruta);
  if (raiz === "projects") return nombre ? idVentanaProyecto(tipo, nombre) : "proyectos";
  if (raiz === "about-me") return "sobre-mi";
  if (raiz === "contact") return "correo";
  return null;
}

export function carpetaDeRuta(ruta) {
  const [raiz, tipo, nombre] = partesDeRuta(ruta);
  if (raiz !== "projects" || nombre) return null;
  return tipo ?? "todos";
}

export function rutaDeVentana(id, carpeta) {
  if (id === "proyectos")
    return carpeta && carpeta !== "todos" ? `/projects/${carpeta}` : "/projects";
  if (esVentanaProyecto(id)) {
    const { tipo, nombre } = datosVentanaProyecto(id);
    return `/projects/${tipo}/${nombre}`;
  }
  if (id === "sobre-mi") return "/about-me";
  if (id === "correo") return "/contact";
  return null;
}

export function geometriaInicial(id, abiertas) {
  const medidas = MEDIDAS[esVentanaProyecto(id) ? "proyecto" : id] ?? MEDIDAS.proyecto;
  const anchoVista = window.innerWidth;
  const altoVista = window.innerHeight;
  const ancho = Math.min(medidas.ancho, anchoVista - 2 * MARGEN);
  const alto = Math.min(medidas.alto, altoVista - ALTO_BARRA - RESERVA_DOCK);
  const cascada = (abiertas % 4) * 24;
  const x = limitar(
    (anchoVista - ancho) / 2 + medidas.dx + cascada - 40,
    MARGEN,
    anchoVista - ancho - MARGEN
  );
  const y = limitar(
    ALTO_BARRA + (altoVista - ALTO_BARRA - RESERVA_DOCK - alto) / 2 + medidas.dy + cascada,
    ALTO_BARRA + 8,
    altoVista - RESERVA_DOCK - alto
  );
  return { x, y, ancho, alto };
}

export function ventanaSuperior(ventanas) {
  return ventanas
    .filter((ventana) => !ventana.minimizada)
    .reduce(
      (superior, ventana) => (!superior || ventana.z > superior.z ? ventana : superior),
      null
    );
}
