import { createContext, useContext } from "react";

export const EscenaContexto = createContext(false);

export function useEscenaActiva() {
  return useContext(EscenaContexto);
}
