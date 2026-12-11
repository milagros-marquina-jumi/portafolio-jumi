const TEMPO = 74;
const PULSO = 60 / TEMPO;
const SEMICORCHEA = PULSO / 4;
const ANTICIPACION = 0.15;
const INTERVALO_PROGRAMADOR = 25;
const VOLUMEN = 0.2;
const ACORDES = [
  [53, 57, 60, 64],
  [52, 55, 59, 62],
  [50, 53, 57, 60],
  [48, 52, 55, 59],
];
const BAJOS = [41, 40, 38, 36];
const MELODIA = [72, 74, 76, 79, 81];
const BOMBO = new Set([0, 7, 10]);
const CAJA = new Set([4, 12]);

function frecuencia(nota) {
  return 440 * 2 ** ((nota - 69) / 12);
}

function crearRuido(contexto) {
  const muestras = contexto.sampleRate * 2;
  const buffer = contexto.createBuffer(1, muestras, contexto.sampleRate);
  const datos = buffer.getChannelData(0);
  for (let i = 0; i < muestras; i += 1) datos[i] = Math.random() * 2 - 1;
  return buffer;
}

function crearMusicaLofi() {
  let contexto = null;
  let entrada = null;
  let maestro = null;
  let ruido = null;
  let crepitar = null;
  let temporizador = null;
  let paso = 0;
  let proximo = 0;
  let inicio = 0;

  const preparar = () => {
    contexto = new AudioContext();
    entrada = contexto.createBiquadFilter();
    entrada.type = "lowpass";
    entrada.frequency.value = 3200;
    const compresor = contexto.createDynamicsCompressor();
    maestro = contexto.createGain();
    maestro.gain.value = 0;
    entrada.connect(compresor).connect(maestro).connect(contexto.destination);
    ruido = crearRuido(contexto);
  };

  const envolvente = (ganancia, t, pico, ataque, caida) => {
    ganancia.gain.setValueAtTime(0.0001, t);
    ganancia.gain.exponentialRampToValueAtTime(pico, t + ataque);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
  };

  const tono = (
    nota,
    t,
    { tipo = "triangle", pico = 0.05, ataque = 0.02, caida = 1, desafino = 0 }
  ) => {
    const oscilador = contexto.createOscillator();
    const ganancia = contexto.createGain();
    oscilador.type = tipo;
    oscilador.frequency.value = frecuencia(nota);
    oscilador.detune.value = desafino;
    envolvente(ganancia, t, pico, ataque, caida);
    oscilador.connect(ganancia).connect(entrada);
    oscilador.start(t);
    oscilador.stop(t + ataque + caida + 0.05);
  };

  const golpeRuido = (t, { filtro, frecuenciaFiltro, pico, caida }) => {
    const fuente = contexto.createBufferSource();
    const banda = contexto.createBiquadFilter();
    const ganancia = contexto.createGain();
    fuente.buffer = ruido;
    banda.type = filtro;
    banda.frequency.value = frecuenciaFiltro;
    envolvente(ganancia, t, pico, 0.004, caida);
    fuente.connect(banda).connect(ganancia).connect(entrada);
    fuente.start(t, Math.random());
    fuente.stop(t + caida + 0.05);
  };

  const bombo = (t) => {
    const oscilador = contexto.createOscillator();
    const ganancia = contexto.createGain();
    oscilador.frequency.setValueAtTime(110, t);
    oscilador.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    envolvente(ganancia, t, 0.55, 0.004, 0.32);
    oscilador.connect(ganancia).connect(entrada);
    oscilador.start(t);
    oscilador.stop(t + 0.4);
  };

  const programar = (numero, t) => {
    const enCompas = numero % 16;
    const acorde = Math.floor(numero / 16) % ACORDES.length;
    if (enCompas === 0 || enCompas === 10) {
      for (const nota of ACORDES[acorde]) {
        tono(nota, t, {
          pico: 0.035,
          ataque: 0.03,
          caida: enCompas === 0 ? 1.6 : 0.9,
          desafino: -6,
        });
        tono(nota + 12, t, { tipo: "sine", pico: 0.012, ataque: 0.03, caida: 1.1, desafino: 5 });
      }
    }
    if (enCompas === 0 || enCompas === 8) {
      tono(BAJOS[acorde] + (enCompas === 8 ? 7 : 0), t, { tipo: "sine", pico: 0.16, caida: 0.9 });
    }
    if (BOMBO.has(enCompas)) bombo(t);
    if (CAJA.has(enCompas)) {
      golpeRuido(t, { filtro: "bandpass", frecuenciaFiltro: 1700, pico: 0.12, caida: 0.16 });
    }
    if (enCompas % 2 === 0) {
      golpeRuido(t, {
        filtro: "highpass",
        frecuenciaFiltro: 7000,
        pico: enCompas % 4 === 0 ? 0.03 : 0.018,
        caida: 0.05,
      });
    }
    if (enCompas % 4 === 2 && Math.random() < 0.28) {
      const nota = MELODIA[Math.floor(Math.random() * MELODIA.length)];
      tono(nota, t, { tipo: "sine", pico: 0.03, ataque: 0.02, caida: 0.9 });
    }
  };

  const bucle = () => {
    while (proximo < contexto.currentTime + ANTICIPACION) {
      const vaiven = paso % 2 === 1 ? SEMICORCHEA * 0.2 : 0;
      programar(paso, proximo + vaiven);
      proximo += SEMICORCHEA;
      paso += 1;
    }
  };

  const iniciarCrepitar = () => {
    crepitar = contexto.createBufferSource();
    const banda = contexto.createBiquadFilter();
    const ganancia = contexto.createGain();
    crepitar.buffer = ruido;
    crepitar.loop = true;
    banda.type = "bandpass";
    banda.frequency.value = 2600;
    banda.Q.value = 0.6;
    ganancia.gain.value = 0.012;
    crepitar.connect(banda).connect(ganancia).connect(entrada);
    crepitar.start();
  };

  const iniciar = async () => {
    if (!contexto) preparar();
    await contexto.resume();
    if (temporizador) return;
    paso = 0;
    proximo = contexto.currentTime + 0.1;
    inicio = proximo;
    iniciarCrepitar();
    temporizador = window.setInterval(bucle, INTERVALO_PROGRAMADOR);
    maestro.gain.cancelScheduledValues(contexto.currentTime);
    maestro.gain.setTargetAtTime(VOLUMEN, contexto.currentTime, 0.8);
  };

  const detener = () => {
    if (!contexto || !temporizador) return;
    window.clearInterval(temporizador);
    temporizador = null;
    maestro.gain.cancelScheduledValues(contexto.currentTime);
    maestro.gain.setTargetAtTime(0, contexto.currentTime, 0.25);
    crepitar?.stop(contexto.currentTime + 1.2);
    crepitar = null;
  };

  const fase = () => {
    if (!contexto || !temporizador) return null;
    return ((((contexto.currentTime - inicio) % PULSO) + PULSO) % PULSO) / PULSO;
  };

  return { iniciar, detener, fase, sonando: () => temporizador !== null };
}

export const musica = crearMusicaLofi();
