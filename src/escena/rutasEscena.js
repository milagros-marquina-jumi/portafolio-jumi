const RUTA_POR_SECCION = {
  proyectos: "/projects",
  "sobre-mi": "/about-me",
  personaje: "/about-me",
  contacto: "/contact",
};

export function rutaDeSeccion(seccion) {
  return RUTA_POR_SECCION[seccion] ?? null;
}

export function seccionDeRuta(ruta) {
  if (ruta.startsWith("/projects")) return "proyectos";
  if (ruta.startsWith("/about-me")) return "sobre-mi";
  if (ruta.startsWith("/contact")) return "contacto";
  if (ruta.startsWith("/desktop")) return "escritorio";
  return null;
}
