const habilidades = [
  { grupo: "lenguajes", items: ["Java (8 - 21)", "TypeScript", "JavaScript", "Node.js", "Kotlin"] },
  { grupo: "frontend", items: ["Angular", "React", "Vue", "Microfrontends", "TailwindCSS"] },
  { grupo: "backend", items: ["Spring Boot", "NestJS", "Quarkus", "GraphQL", "Kafka"] },
  {
    grupo: "datos-nube-ia",
    items: ["PostgreSQL", "MongoDB", "AWS / Azure", "Docker / Kubernetes", "RAG / LLMs"],
  },
];

export function getHabilidades() {
  return habilidades;
}
