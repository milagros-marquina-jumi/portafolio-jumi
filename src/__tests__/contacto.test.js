import { describe, expect, it } from "vitest";
import {
  direccionVisible,
  enlaceWhatsapp,
  PERFIL_GITHUB,
  PERFIL_LINKEDIN,
  repositoriosDestacados,
} from "../data/contacto";

describe("contacto", () => {
  it("arma el enlace de WhatsApp con wa.me y el mensaje codificado", () => {
    const enlace = enlaceWhatsapp("Hola Milagros, ¿conversamos?");
    expect(enlace.startsWith("https://wa.me/51950135713?text=")).toBe(true);
    expect(decodeURIComponent(enlace.split("text=")[1])).toBe("Hola Milagros, ¿conversamos?");
  });

  it("muestra las direcciones de los perfiles sin protocolo ni barra final", () => {
    expect(direccionVisible(PERFIL_GITHUB)).toBe("github.com/milagros-marquina-jumi");
    expect(direccionVisible(PERFIL_LINKEDIN)).toBe("linkedin.com/in/milagros-marquina-jumi");
  });

  it("no repite repositorios y respeta el límite", () => {
    const proyectos = [
      { id: "a", github_link: "https://github.com/u/uno", technologies: ["React"] },
      { id: "b", github_link: "https://github.com/u/uno/", technologies: ["Vue"] },
      { id: "c", github_link: "https://github.com/u/dos", technologies: [] },
      { id: "d" },
      { id: "e", github_link: "https://github.com/u/tres", technologies: ["Kotlin"] },
    ];
    const repositorios = repositoriosDestacados(proyectos, 2);
    expect(repositorios.map((r) => r.nombre)).toEqual(["uno", "dos"]);
    expect(repositorios[0].lenguaje).toBe("React");
    expect(repositorios[1].lenguaje).toBe("");
  });
});
