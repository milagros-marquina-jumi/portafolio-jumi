const TELEFONO_WHATSAPP = "51950135713";
export const USUARIO = "milagros-marquina-jumi";

export const PERFIL_GITHUB = `https://github.com/${USUARIO}`;
export const PERFIL_LINKEDIN = `https://www.linkedin.com/in/${USUARIO}/`;

export function direccionVisible(url) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

export function enlaceWhatsapp(mensaje) {
  return `https://wa.me/${TELEFONO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
}

export function repositoriosDestacados(proyectos, limite = 6) {
  const vistos = new Set();
  const repositorios = [];
  for (const proyecto of proyectos) {
    const url = proyecto.github_link?.replace(/\/$/, "");
    if (!url || vistos.has(url)) continue;
    vistos.add(url);
    repositorios.push({
      nombre: url.split("/").pop(),
      url,
      proyecto,
      lenguaje: proyecto.technologies?.[0] ?? "",
    });
    if (repositorios.length === limite) break;
  }
  return repositorios;
}
