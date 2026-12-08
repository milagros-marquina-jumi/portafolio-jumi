function Svg({ children, tamano = 24 }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function IconoCarpeta(props) {
  return (
    <Svg {...props}>
      <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.2l2 2.2h8.8A1.5 1.5 0 0 1 21 8.7v9.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z" />
      <path d="M3 10h18" />
    </Svg>
  );
}

export function IconoArchivo(props) {
  return (
    <Svg {...props}>
      <path d="M6 3h8l4 4v13.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6M9 15.5h6M9 9h2" />
    </Svg>
  );
}

export function IconoCorreo(props) {
  return (
    <Svg {...props}>
      <rect x="3" y="5.5" width="18" height="13" rx="1.5" />
      <path d="m3.5 7 8.5 6.2L20.5 7" />
    </Svg>
  );
}

export function IconoTerminal(props) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="4" width="19" height="16" rx="1.5" />
      <path d="m6.5 9.5 3 2.5-3 2.5M11.5 15h5.5" />
    </Svg>
  );
}

export function IconoPdf(props) {
  return (
    <Svg {...props}>
      <path d="M6 3h8l4 4v13.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5z" />
      <path d="M14 3v4h4" />
      <path d="M8.5 16.5v-4h1.3a1.2 1.2 0 0 1 0 2.4H8.5M13 12.5v4h.9a1.6 1.6 0 0 0 1.6-1.6v-.8a1.6 1.6 0 0 0-1.6-1.6z" />
    </Svg>
  );
}

export function IconoRincon(props) {
  return (
    <Svg {...props}>
      <path d="M4 20V9.5L12 4l8 5.5V20" />
      <path d="M4 20h16M9.5 20v-5.5h5V20" />
    </Svg>
  );
}

export function IconoCerrar(props) {
  return (
    <Svg {...props}>
      <path d="m7 7 10 10M17 7 7 17" />
    </Svg>
  );
}

export function IconoBuscar(props) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-4.5-4.5" />
    </Svg>
  );
}

export function IconoEnlace(props) {
  return (
    <Svg {...props}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </Svg>
  );
}

export function IconoCodigo(props) {
  return (
    <Svg {...props}>
      <path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13" />
    </Svg>
  );
}

export function IconoMovil(props) {
  return (
    <Svg {...props}>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2" />
      <path d="M10.5 18.5h3" />
    </Svg>
  );
}

export function IconoAtras(props) {
  return (
    <Svg {...props}>
      <path d="M14.5 6 8.5 12l6 6" />
    </Svg>
  );
}

export function IconoMinimizar(props) {
  return (
    <Svg {...props}>
      <path d="M7 15.5h10" />
    </Svg>
  );
}

export function IconoMaximizar(props) {
  return (
    <Svg {...props}>
      <rect x="7" y="7" width="10" height="10" rx="1.5" />
    </Svg>
  );
}

export function IconoCuadricula(props) {
  return (
    <Svg {...props}>
      {[6, 12, 18].map((y) =>
        [6, 12, 18].map((x) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="currentColor" />
        ))
      )}
    </Svg>
  );
}

export function IconoWifi(props) {
  return (
    <Svg {...props}>
      <path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.2a9.5 9.5 0 0 1 13 0M8.6 15.3a5 5 0 0 1 6.8 0" />
      <circle cx="12" cy="18.6" r="1.2" fill="currentColor" />
    </Svg>
  );
}

export function IconoVolumen(props) {
  return (
    <Svg {...props}>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
    </Svg>
  );
}

export function IconoBateria(props) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="7.5" width="17" height="9" rx="2" />
      <path d="M21.5 10.5v3" />
      <rect x="4.5" y="9.5" width="10" height="5" rx="0.8" fill="currentColor" />
    </Svg>
  );
}

export function IconoSol(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
    </Svg>
  );
}

export function IconoLuna(props) {
  return (
    <Svg {...props}>
      <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />
    </Svg>
  );
}

export function IconoEditor(props) {
  return (
    <Svg {...props}>
      <path d="M6 3h8l4 4v13.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5z" />
      <path d="M14 3v4h4" />
      <path d="M8.5 11.5h7M8.5 14.5h7M8.5 17.5h4.5" />
    </Svg>
  );
}
