import { createContext, useContext } from "react";

export const MusicaContexto = createContext({ activa: false, alternar: null });

export function useMusica() {
  return useContext(MusicaContexto);
}
