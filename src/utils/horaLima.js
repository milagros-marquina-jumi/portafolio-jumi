import { useEffect, useState } from "react";

const FORMATO_HORA = new Intl.DateTimeFormat("es-PE", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Lima",
});
const INTERVALO_HORA = 30000;

export function horaLima() {
  return FORMATO_HORA.format(new Date());
}

export function useHoraLima() {
  const [hora, setHora] = useState(horaLima);

  useEffect(() => {
    const reloj = setInterval(() => setHora(horaLima()), INTERVALO_HORA);
    return () => clearInterval(reloj);
  }, []);

  return hora;
}
