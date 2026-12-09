const DIRECCION_POR_DEFECTO = { x: Math.SQRT1_2, y: -Math.SQRT1_2 };

function limitar(valor, minimo, maximo) {
  return Math.min(maximo, Math.max(minimo, valor));
}

function distanciaAlBorde(origen, direccion, ancho, alto) {
  const distancias = [];
  if (direccion.x > 0) distancias.push((ancho - origen.x) / direccion.x);
  if (direccion.x < 0) distancias.push(-origen.x / direccion.x);
  if (direccion.y > 0) distancias.push((alto - origen.y) / direccion.y);
  if (direccion.y < 0) distancias.push(-origen.y / direccion.y);
  return distancias.length ? Math.min(...distancias) : 0;
}

function desvioDeDiagonal(vector) {
  return Math.abs(Math.atan2(-vector.y, Math.abs(vector.x)) - Math.PI / 4);
}

function rumboDiagonal(origen, ancho) {
  const candidatos = [
    { x: ancho - origen.x, y: -origen.y },
    { x: -origen.x, y: -origen.y },
  ].filter((vector) => Math.hypot(vector.x, vector.y) > 1);
  if (!candidatos.length) return DIRECCION_POR_DEFECTO;
  const mejor = candidatos.reduce((elegido, vector) =>
    desvioDeDiagonal(vector) < desvioDeDiagonal(elegido) ? vector : elegido
  );
  const largo = Math.hypot(mejor.x, mejor.y);
  return { x: mejor.x / largo, y: mejor.y / largo };
}

function ordenar(puntos) {
  const centro = puntos.reduce(
    (suma, punto) => ({ x: suma.x + punto.x / puntos.length, y: suma.y + punto.y / puntos.length }),
    { x: 0, y: 0 }
  );
  return [...puntos].sort(
    (a, b) =>
      Math.atan2(a.y - centro.y, a.x - centro.x) - Math.atan2(b.y - centro.y, b.x - centro.x)
  );
}

export function areaPoligono(puntos) {
  let doble = 0;
  for (let i = 0; i < puntos.length; i += 1) {
    const a = puntos[i];
    const b = puntos[(i + 1) % puntos.length];
    doble += a.x * b.y - b.x * a.y;
  }
  return Math.abs(doble) / 2;
}

export function poligonoCss(puntos) {
  const vertices = puntos.map(({ x, y }) => `${x.toFixed(1)}px ${y.toFixed(1)}px`);
  return `polygon(${vertices.join(", ")})`;
}

export function trazarCorte(punto, ancho, alto) {
  const origen = { x: limitar(punto.x, 0, ancho), y: limitar(punto.y, 0, alto) };
  const direccion = rumboDiagonal(origen, ancho);
  const adelante = distanciaAlBorde(origen, direccion, ancho, alto);
  const atras = distanciaAlBorde(origen, { x: -direccion.x, y: -direccion.y }, ancho, alto);
  const salida = { x: origen.x + direccion.x * adelante, y: origen.y + direccion.y * adelante };
  const entrada = { x: origen.x - direccion.x * atras, y: origen.y - direccion.y * atras };
  const esquinas = [
    { x: 0, y: 0 },
    { x: ancho, y: 0 },
    { x: ancho, y: alto },
    { x: 0, y: alto },
  ];
  const lado = (p) => direccion.x * (p.y - origen.y) - direccion.y * (p.x - origen.x);
  const primera = ordenar([entrada, salida, ...esquinas.filter((p) => lado(p) < 0)]);
  const segunda = ordenar([entrada, salida, ...esquinas.filter((p) => lado(p) >= 0)]);
  const normal = { x: -direccion.y, y: direccion.x };
  return { origen, direccion, adelante, atras, normal, mitades: [primera, segunda] };
}
