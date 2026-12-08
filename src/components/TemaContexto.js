import { createContext, useContext } from "react";

export const TemaContexto = createContext({ tema: "dark", cambiarTema: null });

export function useTema() {
  return useContext(TemaContexto);
}
