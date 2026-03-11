/**
 * Синтезатор звуков для Sound Panel
 *
 * Генерирует звуковые эффекты через Web Audio API (осцилляторы, шум).
 * Не требует внешних файлов -- все звуки создаются программно.
 *
 * Каждый звук -- функция, принимающая AudioContext и AudioNode (destination),
 * к которому подключается граф обработки. Это позволяет маршрутизировать
 * один и тот же звук на speakers (ctx.destination) и LiveKit (MediaStreamDestination).
 *
 * @module features/voice/sounds
 */

/** Описание звука для UI */
export interface SoundDef {
  /** Уникальный идентификатор */
  id: string;
  /** Название для кнопки */
  label: string;
  /** Эмодзи-иконка */
  emoji: string;
  /** Продолжительность в секундах (для блокировки повторного нажатия) */
  duration: number;
  /** Функция-генератор звука */
  play: (ctx: AudioContext, dest: AudioNode) => void;
}

/**
 * Каталог доступных звуков.
 * Все генерируются через Web Audio API.
 */
export const SOUNDS: SoundDef[] = [
  {
    id: "airhorn",
    label: "Airhorn",
    emoji: "📯",
    duration: 1.2,
    play: (ctx, dest) => {
      /** Airhorn: несколько расстроенных sawtooth осцилляторов */
      const now = ctx.currentTime;
      const freqs = [480, 500, 520];
      for (const freq of freqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 1.2);
      }
    },
  },
  {
    id: "rimshot",
    label: "Rimshot",
    emoji: "🥁",
    duration: 0.6,
    play: (ctx, dest) => {
      /** Ba-dum-tss: три быстрых удара */
      const now = ctx.currentTime;
      const times = [0, 0.15, 0.3];
      const freqs = [150, 180, 8000];
      const types: OscillatorType[] = ["sine", "sine", "square"];
      times.forEach((t, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = types[i];
        osc.frequency.setValueAtTime(freqs[i], now + t);
        if (i === 2) {
          /** "тарелка" -- noise-подобный */
          osc.frequency.exponentialRampToValueAtTime(100, now + t + 0.25);
        }
        gain.gain.setValueAtTime(i === 2 ? 0.08 : 0.2, now + t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.25);
        osc.connect(gain).connect(dest);
        osc.start(now + t);
        osc.stop(now + t + 0.3);
      });
    },
  },
  {
    id: "sad-trombone",
    label: "Sad Trombone",
    emoji: "😢",
    duration: 2.0,
    play: (ctx, dest) => {
      /** Descending "wah-wah-wah-wahhh" */
      const now = ctx.currentTime;
      const notes = [392, 370, 349, 330]; // G-F#-F-E descending
      const durations = [0.35, 0.35, 0.35, 0.8];
      let offset = 0;
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(notes[i], now + offset);
        /** Вибрато */
        const vibrato = ctx.createOscillator();
        const vibratoGain = ctx.createGain();
        vibrato.frequency.value = 5;
        vibratoGain.gain.value = i === 3 ? 15 : 5;
        vibrato.connect(vibratoGain).connect(osc.frequency);
        vibrato.start(now + offset);
        vibrato.stop(now + offset + durations[i]);
        gain.gain.setValueAtTime(0.12, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + durations[i]);
        osc.connect(gain).connect(dest);
        osc.start(now + offset);
        osc.stop(now + offset + durations[i]);
        offset += durations[i];
      }
    },
  },
  {
    id: "fanfare",
    label: "Fanfare",
    emoji: "🎺",
    duration: 1.5,
    play: (ctx, dest) => {
      /** Triumphant ascending fanfare */
      const now = ctx.currentTime;
      const notes = [523, 659, 784, 1047]; // C-E-G-C
      const starts = [0, 0.2, 0.4, 0.6];
      const durs = [0.3, 0.3, 0.3, 0.8];
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(notes[i], now + starts[i]);
        gain.gain.setValueAtTime(0.1, now + starts[i]);
        gain.gain.exponentialRampToValueAtTime(0.001, now + starts[i] + durs[i]);
        osc.connect(gain).connect(dest);
        osc.start(now + starts[i]);
        osc.stop(now + starts[i] + durs[i]);
      }
    },
  },
  {
    id: "notification",
    label: "Notification",
    emoji: "🔔",
    duration: 0.6,
    play: (ctx, dest) => {
      /** Clean two-tone chime */
      const now = ctx.currentTime;
      [880, 1100].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.15);
        gain.gain.setValueAtTime(0.2, now + i * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.35);
        osc.connect(gain).connect(dest);
        osc.start(now + i * 0.15);
        osc.stop(now + i * 0.15 + 0.4);
      });
    },
  },
  {
    id: "error",
    label: "Error",
    emoji: "⚠️",
    duration: 0.8,
    play: (ctx, dest) => {
      /** Two harsh buzzes */
      const now = ctx.currentTime;
      [0, 0.25].forEach((t) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(220, now + t);
        gain.gain.setValueAtTime(0.12, now + t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.15);
        osc.connect(gain).connect(dest);
        osc.start(now + t);
        osc.stop(now + t + 0.2);
      });
    },
  },
  {
    id: "victory",
    label: "Victory",
    emoji: "🏆",
    duration: 1.8,
    play: (ctx, dest) => {
      /** Gaming victory jingle */
      const now = ctx.currentTime;
      const melody = [
        { f: 523, t: 0, d: 0.15 },
        { f: 587, t: 0.15, d: 0.15 },
        { f: 659, t: 0.3, d: 0.15 },
        { f: 784, t: 0.45, d: 0.15 },
        { f: 880, t: 0.65, d: 0.15 },
        { f: 1047, t: 0.85, d: 0.8 },
      ];
      for (const note of melody) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(note.f, now + note.t);
        gain.gain.setValueAtTime(0.08, now + note.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.d);
        osc.connect(gain).connect(dest);
        osc.start(now + note.t);
        osc.stop(now + note.t + note.d + 0.05);
      }
    },
  },
  {
    id: "crickets",
    label: "Crickets",
    emoji: "🦗",
    duration: 2.5,
    play: (ctx, dest) => {
      /** Awkward silence crickets */
      const now = ctx.currentTime;
      for (let i = 0; i < 8; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(4200 + Math.random() * 800, now + i * 0.3);
        gain.gain.setValueAtTime(0.06, now + i * 0.3);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.3 + 0.08);
        osc.connect(gain).connect(dest);
        osc.start(now + i * 0.3);
        osc.stop(now + i * 0.3 + 0.1);
      }
    },
  },
];
