const experiencia = [
  {
    id: "interbank",
    empresa: null,
    porProyectos: false,
    clientes: ["Interbank"],
    inicio: "2025-07",
    fin: "2026-11",
    tecnologias: ["Angular", "React", "Java", "Spring Boot", "Azure Service Bus", "Azure OpenAI"],
  },
  {
    id: "seidor",
    empresa: "Seidor",
    porProyectos: false,
    clientes: ["Banco BanBif"],
    inicio: "2024-09",
    fin: "2025-06",
    tecnologias: ["Angular", "Microfrontends", "Module Federation", "Auth0", "AWS CodePipeline"],
  },
  {
    id: "sermaluc",
    empresa: "Sermaluc",
    porProyectos: false,
    clientes: ["BCI", "Banco Azteca"],
    inicio: "2023-10",
    fin: "2024-06",
    tecnologias: ["Angular 17", "Java", "Quarkus", "Storybook", "SonarQube"],
  },
  {
    id: "canvia",
    empresa: "Canvia",
    porProyectos: false,
    clientes: ["SUNAT"],
    inicio: "2022-10",
    fin: "2023-09",
    tecnologias: ["Java 17", "Spring WebFlux", "Kafka", "Watson Assistant", "GCP"],
  },
  {
    id: "bbva",
    empresa: "BBVA",
    porProyectos: false,
    clientes: [],
    inicio: "2022-01",
    fin: "2022-09",
    tecnologias: ["Java", "Spring Boot", "Spring Cloud", "Oracle", "Mainframe"],
  },
  {
    id: "pisa-allianz",
    empresa: null,
    porProyectos: true,
    clientes: ["PiSA Farmacéutica", "Allianz Seguros"],
    inicio: "2019-10",
    fin: "2022-01",
    tecnologias: ["Next.js", "React", "Node.js", "GCP", "Playwright"],
  },
  {
    id: "partner-tech",
    empresa: "Partner Tech",
    porProyectos: false,
    clientes: ["EsSalud", "DentiHome"],
    inicio: "2019-02",
    fin: "2019-09",
    tecnologias: ["Java", "Spring Boot", "Angular", "PostgreSQL", "Docker"],
  },
];

const educacion = [
  {
    id: "unmsm",
    institucion: "Universidad Nacional Mayor de San Marcos",
    inicio: 2017,
    fin: 2022,
    conNota: false,
  },
  { id: "cibertec", institucion: "Cibertec", inicio: 2019, fin: 2021, conNota: true },
];

const certificaciones = [
  { id: "meta", emisor: "Meta" },
  { id: "virginia", emisor: "University of Virginia" },
  { id: "austral", emisor: "Universidad Austral" },
  { id: "docker", emisor: "IBM" },
  { id: "chatbots", emisor: "IBM" },
  { id: "scrum", emisor: "SCRUMstudy" },
];

const idiomas = ["espanol", "ingles"];

export function getTrayectoria() {
  return { experiencia, educacion, certificaciones, idiomas };
}
