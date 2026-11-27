// Every sound is synthesised with WebAudio — no audio files, nothing fetched.
// A tiny plucked-banjo loop keeps time under the run; effects are short envelopes.
export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  /** The banjo-ish pentatonic loop, in A major, one pluck every eighth note. */
  const MELODY = [220, 277, 330, 392, 440, 392, 330, 277, 220, 277, 330, 440, 494, 440, 392, 330];
  const BASS = [110, 110, 165, 110, 110, 165, 110, 98];

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, seconds, type, volume, when = 0, slideTo = 0) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function noise(seconds, volume, freq, when = 0) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function pluck(freq, volume) {
    if (!context || muted) return;
    const start = context.currentTime;
    const osc = context.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
    osc.connect(gain);
    gain.connect(musicGain);
    osc.start(start);
    osc.stop(start + 0.25);
  }

  function startMusic() {
    if (!context || musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted || !context) return;
      if (context.state === 'suspended') return;
      const step = musicStep % 16;
      pluck(MELODY[step], step % 4 === 0 ? 0.9 : 0.55);
      if (step % 2 === 0) pluck(BASS[(step / 2) % 8] / 2, 0.5);
      musicStep += 1;
    }, 190);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    /** Call from the first user gesture; browsers only let audio start then. */
    unlock() {
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume().catch(() => {});
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(320, 0.16, 'sine', 0.35, 0, 640);
    },
    slide() {
      noise(0.14, 0.25, 900);
    },
    corn(combo) {
      const base = 660 + Math.min(combo, 8) * 40;
      tone(base, 0.09, 'sine', 0.4);
      tone(base * 1.5, 0.14, 'sine', 0.35, 0.07);
    },
    golden() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.16, 'triangle', 0.35, i * 0.06));
    },
    thud() {
      tone(140, 0.25, 'sine', 0.6, 0, 55);
      noise(0.2, 0.4, 300);
    },
    gobble() {
      // The turkey's alarmed gobble: four short descending clucks.
      [420, 360, 320, 260].forEach((freq, i) => tone(freq, 0.09, 'square', 0.22, i * 0.09, freq * 0.7));
    },
    whoosh() {
      noise(0.28, 0.35, 1600);
    },
    farmerYell() {
      tone(180, 0.5, 'sawtooth', 0.3, 0, 90);
      tone(150, 0.5, 'sawtooth', 0.25, 0.08, 80);
    },
    hide() {
      noise(0.3, 0.2, 500);
      tone(300, 0.2, 'sine', 0.25, 0.05, 520);
    },
    stage() {
      [392, 494, 587].forEach((freq, i) => tone(freq, 0.18, 'triangle', 0.3, i * 0.08));
    },
    caught() {
      [330, 294, 262, 196].forEach((freq, i) => tone(freq, 0.35, 'sawtooth', 0.3, i * 0.22));
      tone(98, 0.9, 'sine', 0.4, 0.8, 49);
    },
    escaped() {
      [523, 659, 784, 1047, 1319].forEach((freq, i) => tone(freq, 0.3, 'triangle', 0.35, i * 0.11));
      [420, 360, 320, 260].forEach((freq, i) => tone(freq, 0.09, 'square', 0.15, 0.9 + i * 0.09, freq * 0.7));
    },
    click() {
      tone(700, 0.06, 'sine', 0.3);
    },
    stopMusic,
  };
}
