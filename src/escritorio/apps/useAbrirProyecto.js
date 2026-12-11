import { useNavigate } from "react-router-dom";

export function useAbrirProyecto() {
  const navegar = useNavigate();
  return (proyecto) => navegar(`/projects/${proyecto.type}/${proyecto.id}`);
}
