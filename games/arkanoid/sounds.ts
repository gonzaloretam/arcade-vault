const SOURCES = {
  bounce: { src: "/assets/arkanoid/ball-bounce.mp3", volume: 1 },
  // Suena seguido y tapa al rebote a volumen completo
  break: { src: "/assets/arkanoid/break-sound.mp3", volume: 0.35 },
} as const;

export type SoundName = keyof typeof SOURCES;

/** Elementos por sonido: permiten superponerlo sin pedir el archivo de nuevo. */
const VOICES = 4;

function createVoices({ src, volume }: { src: string; volume: number }) {
  const voices = Array.from({ length: VOICES }, () => {
    const voice = new Audio(src);
    voice.volume = volume;
    return voice;
  });
  let next = 0;
  return {
    voices,
    play() {
      const voice = voices[next];
      next = (next + 1) % VOICES;
      voice.currentTime = 0;
      // Bloqueado, interrumpido o sin archivo: el juego sigue sin sonido
      voice.play().catch(() => {});
    },
  };
}

export function createSounds() {
  const sounds = {
    bounce: createVoices(SOURCES.bounce),
    break: createVoices(SOURCES.break),
  };

  return {
    play(name: SoundName) {
      sounds[name].play();
    },
    stop() {
      for (const { voices } of Object.values(sounds))
        for (const voice of voices) {
          voice.pause();
          voice.currentTime = 0;
        }
    },
  };
}
