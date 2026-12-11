import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AnimationMixer, Color, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import LimiteDeError from "../components/LimiteDeError";
import { configurarCargador, EXPOSICION } from "../escena/modelosEscena";
import { crearAnimador } from "../escena/perros/animadorPerro";
import { PERROS } from "../escena/perros/datosPerros";
import { corregirCanalesUV } from "../escena/perros/materialesPerro";
import {
  crearNavegadorEscritorio,
  mismaZona,
  zonaLibreEscritorio,
} from "../escena/perros/navegadorEscritorio";
import { crearPaseo } from "../escena/perros/paseoPerro";
import { RUTAS_PERROS } from "../escena/perros/rutasPerros";
import { ajustarSombra, crearSombra, huellasPorPostura } from "../escena/perros/sombraPerro";
import { esPantallaPequena } from "../utils/soporte3D";

const ESCALA = 115;
const ESCALA_MOVIL = 85;
const ALTO_LIBRE = 1.2;
const ENTRADA = 0.7;
const ESPERA_ENTRADA = [0.6, 1.8, 3.2];
const PASO_MAXIMO = 0.1;
const COLOR_SOMBRA = "#2b2233";
const OPACIDAD_SOMBRA = 0.32;
const VELOCIDAD_TEMA = 2.2;
const POSICION_CAMARA = new Vector3(0, 1.4, 8);
const OBJETIVO_CAMARA = new Vector3(0, 0.2, 0);
const PERROS_ESCRITORIO = [
  { perro: "copito", carril: -0.28, lado: -1 },
  { perro: "milo", carril: 0, lado: 1 },
  { perro: "cerecita", carril: 0.28, lado: -1 },
];
const LUCES = {
  dia: { cielo: "#fff1de", suelo: "#9c8a76", hemisferio: 0.95, clave: "#ffe2bf", intensidad: 2.2 },
  noche: {
    cielo: "#8a97c4",
    suelo: "#2b241f",
    hemisferio: 0.55,
    clave: "#ffc58a",
    intensidad: 1.1,
  },
};

function prepararCopia(original) {
  const copia = corregirCanalesUV(clone(original));
  copia.traverse((objeto) => {
    if (!objeto.isMesh) return;
    objeto.material = objeto.material.clone();
    objeto.castShadow = false;
    objeto.receiveShadow = false;
  });
  copia.position.set(0, 0, 0);
  copia.rotation.set(0, 0, 0);
  copia.scale.setScalar(1);
  return copia;
}

const centroPantalla = new Vector3();

function colocarBoton(boton, cuerpo, huella, camara, tamano, escala) {
  if (!boton || !huella) return;
  centroPantalla.set(cuerpo.x, huella.tamano.y / 2, cuerpo.z).project(camara);
  const x = ((centroPantalla.x + 1) / 2) * tamano.width;
  const y = ((1 - centroPantalla.y) / 2) * tamano.height;
  const ancho = Math.max(huella.tamano.x, huella.tamano.z) * escala;
  const alto = huella.tamano.y * escala;
  boton.style.width = `${ancho}px`;
  boton.style.height = `${alto}px`;
  boton.style.transform = `translate(${x - ancho / 2}px, ${y - alto / 2}px)`;
}

function useZonaLibre(seccion, dock, escala, limites) {
  const [zona, setZona] = useState(null);

  useLayoutEffect(() => {
    const elemento = seccion.current;
    if (!elemento) return undefined;
    const medir = () => {
      const siguiente = zonaLibreEscritorio({
        lienzo: elemento.getBoundingClientRect(),
        dock: dock?.current?.getBoundingClientRect() ?? null,
        escala,
      });
      limites.actual = siguiente.actual;
      limites.tramos = siguiente.tramos;
      setZona((anterior) => (mismaZona(anterior, siguiente) ? anterior : siguiente));
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    if (dock?.current) observador.observe(dock.current);
    window.addEventListener("resize", medir);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [seccion, dock, escala, limites]);

  return zona;
}

function CamaraEscritorio({ escala, suelo }) {
  const camara = useThree((estado) => estado.camera);
  const tamano = useThree((estado) => estado.size);

  useLayoutEffect(() => {
    camara.zoom = escala;
    camara.position.copy(POSICION_CAMARA);
    camara.lookAt(OBJETIVO_CAMARA);
    camara.updateProjectionMatrix();
    camara.updateMatrixWorld(true);
    const origen = new Vector3(0, 0, 0).project(camara);
    const actual = ((1 - origen.y) / 2) * tamano.height;
    const arriba = new Vector3(0, 1, 0).applyQuaternion(camara.quaternion);
    camara.position.addScaledVector(arriba, (tamano.height - suelo - actual) / escala);
    camara.updateMatrixWorld(true);
  }, [camara, tamano, escala, suelo]);

  return null;
}

function LucesEscritorio({ noche }) {
  const hemisferio = useRef(null);
  const clave = useRef(null);
  const mezcla = useRef(noche ? 1 : 0);
  const colores = useMemo(
    () => ({
      cieloDia: new Color(LUCES.dia.cielo),
      cieloNoche: new Color(LUCES.noche.cielo),
      sueloDia: new Color(LUCES.dia.suelo),
      sueloNoche: new Color(LUCES.noche.suelo),
      claveDia: new Color(LUCES.dia.clave),
      claveNoche: new Color(LUCES.noche.clave),
    }),
    []
  );

  useFrame((_, delta) => {
    mezcla.current += ((noche ? 1 : 0) - mezcla.current) * Math.min(1, delta * VELOCIDAD_TEMA);
    const m = mezcla.current;
    if (hemisferio.current) {
      hemisferio.current.color.copy(colores.cieloDia).lerp(colores.cieloNoche, m);
      hemisferio.current.groundColor.copy(colores.sueloDia).lerp(colores.sueloNoche, m);
      hemisferio.current.intensity =
        LUCES.dia.hemisferio + (LUCES.noche.hemisferio - LUCES.dia.hemisferio) * m;
    }
    if (clave.current) {
      clave.current.color.copy(colores.claveDia).lerp(colores.claveNoche, m);
      clave.current.intensity =
        LUCES.dia.intensidad + (LUCES.noche.intensidad - LUCES.dia.intensidad) * m;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemisferio} />
      <directionalLight ref={clave} position={[-2.5, 4, 5]} />
    </>
  );
}

function PerroEscritorio({ perro, carril, lado, orden, mundo }) {
  const { perros, limites, botones, reacciones, escala } = mundo;
  const datos = PERROS[perro];
  const modelo = useLoader(GLTFLoader, RUTAS_PERROS[perro], configurarCargador);
  const camara = useThree((estado) => estado.camera);
  const tamano = useThree((estado) => estado.size);
  const escena = useMemo(() => prepararCopia(modelo.scene), [modelo]);
  const sombra = useMemo(() => crearSombra({ multiplicar: false, color: COLOR_SOMBRA }), []);
  const piezas = useMemo(() => {
    const mezclador = new AnimationMixer(escena);
    const huellas = huellasPorPostura(escena, mezclador, modelo.animations);
    const animador = crearAnimador(mezclador, modelo.animations, escena.children[0]?.name ?? "");
    animador.iniciarEn("Respirar");
    return { mezclador, huellas, animador };
  }, [escena, modelo]);

  const control = useMemo(() => {
    const [minimo, maximo] = limites.actual;
    const cuerpo = {
      x: lado < 0 ? minimo - ENTRADA : maximo + ENTRADA,
      z: carril,
      yaw: (lado < 0 ? 1 : -1) * (Math.PI / 2),
      destino: null,
    };
    perros.set(perro, cuerpo);
    const paseo = crearPaseo({
      animador: piezas.animador,
      navegador: crearNavegadorEscritorio({ limites, perros, propio: perro, carril, lado }),
      datos,
      cuerpo,
      inicio: { restante: ESPERA_ENTRADA[orden] ?? 1, siguiente: "pasear" },
    });
    return { cuerpo, paseo };
  }, [limites, lado, carril, perros, perro, piezas, datos, orden]);

  useLayoutEffect(() => {
    escena.add(sombra);
    sombra.material.opacity = OPACIDAD_SOMBRA;
    reacciones.current[perro] = () => control.paseo.reaccionar();
    return () => {
      escena.remove(sombra);
      perros.delete(perro);
      delete reacciones.current[perro];
    };
  }, [escena, sombra, reacciones, perro, control, perros]);

  useFrame((_, deltaReal) => {
    const delta = Math.min(deltaReal, PASO_MAXIMO);
    const { cuerpo, paseo } = control;
    piezas.mezclador.update(delta);
    piezas.animador.actualizar();
    paseo.actualizar(delta);
    escena.position.set(cuerpo.x, 0, cuerpo.z);
    escena.rotation.y = cuerpo.yaw;
    ajustarSombra(sombra, piezas.huellas[piezas.animador.posturaVisible], delta);
    colocarBoton(botones.current[perro], cuerpo, piezas.huellas.pie, camara, tamano, escala);
  });

  return <primitive object={escena} />;
}

function MascotasEscritorio({ noche, dock }) {
  const [t] = useTranslation("global");
  const seccion = useRef(null);
  const botones = useRef({});
  const reacciones = useRef({});
  const mundo = useMemo(() => {
    const escala = esPantallaPequena() ? ESCALA_MOVIL : ESCALA;
    return {
      escala,
      perros: new Map(),
      limites: { actual: [0, 0], tramos: null },
      botones,
      reacciones,
    };
  }, []);
  const zona = useZonaLibre(seccion, dock, mundo.escala, mundo.limites);
  const alto = zona ? zona.suelo + ALTO_LIBRE * mundo.escala : undefined;

  return (
    <section
      ref={seccion}
      className="mascotas-escritorio"
      style={alto ? { height: `${Math.round(alto)}px` } : undefined}
      aria-label={t("escritorio.mascotas")}
    >
      <LimiteDeError nombre="Mascotas del escritorio" alternativa={null}>
        {zona ? (
          <Canvas
            className="mascotas-lienzo"
            orthographic
            dpr={[1, 1.5]}
            camera={{ position: POSICION_CAMARA.toArray(), zoom: mundo.escala, near: 0.1, far: 40 }}
            gl={{ antialias: true, alpha: true }}
            onCreated={({ gl }) => {
              gl.toneMappingExposure = EXPOSICION;
            }}
          >
            <CamaraEscritorio escala={mundo.escala} suelo={zona.suelo} />
            <LucesEscritorio noche={noche} />
            {PERROS_ESCRITORIO.map(({ perro, carril, lado }, orden) => (
              <Suspense key={perro} fallback={null}>
                <PerroEscritorio
                  perro={perro}
                  carril={carril}
                  lado={lado}
                  orden={orden}
                  mundo={mundo}
                />
              </Suspense>
            ))}
          </Canvas>
        ) : null}
      </LimiteDeError>
      {PERROS_ESCRITORIO.map(({ perro }) => (
        <button
          key={perro}
          ref={(elemento) => {
            botones.current[perro] = elemento;
          }}
          type="button"
          className="mascota-boton"
          aria-label={t(`escritorio.acariciar-${perro}`)}
          onClick={() => reacciones.current[perro]?.()}
        />
      ))}
    </section>
  );
}

export default MascotasEscritorio;
