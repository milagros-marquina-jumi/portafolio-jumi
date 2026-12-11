export const PERROS = {
  copito: {
    nombre: "Copito",
    radio: 0.2,
    velocidad: { Caminar: 0.321, Trotar: 1.024 },
    gustos: {
      pasear: 3,
      trotar: 0.6,
      visitar: 0.8,
      sentarse: 2,
      acostarse: 2,
      dormir: 0.7,
      jugar: 1,
      olfatear: 1.4,
      cola: 1,
      mirar: 1,
    },
  },
  milo: {
    nombre: "Milo",
    radio: 0.16,
    velocidad: { Caminar: 0.175, Trotar: 0.551 },
    gustos: {
      pasear: 3.4,
      trotar: 1.2,
      visitar: 1,
      sentarse: 2.4,
      acostarse: 1,
      dormir: 0.4,
      jugar: 1.6,
      olfatear: 2,
      cola: 1.2,
      mirar: 1.2,
    },
  },
  cerecita: {
    nombre: "Cerecita",
    radio: 0.13,
    velocidad: { Caminar: 0.142, Trotar: 0.449 },
    gustos: {
      pasear: 2,
      trotar: 0.5,
      visitar: 1.2,
      sentarse: 1.5,
      acostarse: 1.4,
      dormir: 2.4,
      jugar: 1.2,
      olfatear: 1.2,
      cola: 1,
      mirar: 1,
    },
  },
};

export const POSTURA_DE_CLIP = {
  Caminar: "pie",
  Trotar: "pie",
  Respirar: "pie",
  Cola: "pie",
  GirarCabeza: "pie",
  Olfatear: "pie",
  Jugar: "pie",
  Sentado: "sentado",
  Acostado: "acostado",
  Dormir: "acostado",
};

export const TRANSICION_DE_POSTURA = {
  sentado: { clip: "Sentarse", bucle: "Sentado" },
  acostado: { clip: "Acostarse", bucle: "Acostado" },
};
