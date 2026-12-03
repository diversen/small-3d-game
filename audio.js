'use strict';

function createGameAudio() {
  const rate = 22050;
  const tau = 2 * Math.PI;
  let context, output, soundtrack, musicSource;
  let playing = false, muted = false, beatOffset = 0, musicStart = 0;
  const clips = new Map();

  function makeClip(seconds, sample) {
    const buffer = context.createBuffer(1, Math.ceil(rate * seconds), rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = sample(i / rate);
    return buffer;
  }

  // A falling oscillator gives impacts weight beneath the short noise transient.
  function thump(t, low, drop, decay) {
    return Math.sin(tau * (low * t + drop * (1 - Math.exp(-32 * t)) / 32)) * Math.exp(-decay * t);
  }
  const hiss = () => Math.random() * 2 - 1;
  function metal(t, frequency) {
    if (t < 0) return 0;
    return (0.6 * Math.sin(tau * frequency * t) + 0.4 * Math.sin(tau * frequency * 1.47 * t)) * Math.exp(-38 * t);
  }
  const sounds = {
    shot: [.32, t => .65 * hiss() * Math.exp(-43 * t) + .43 * thump(t, 65, 155, 20)
        + (t > .075 ? .14 * hiss() * Math.exp(-23 * (t - .075)) : 0)],
    hit: [.21, t => .34 * metal(t, 1220) + .24 * metal(t - .037, 860)],
    destroyed: [.55, t => .42 * thump(t, 39, 200, 8) + .52 * hiss() * Math.exp(-11 * t)],
    reload: [.25, t => .24 * metal(t, 630) + .2 * metal(t - .12, 460) + .16 * hiss() * Math.exp(-18 * t)],
    loaded: [.12, t => .36 * metal(t, 940) + .2 * hiss() * Math.exp(-50 * t)],
    step: [.14, t => .19 * thump(t, 92, 75, 43) + .12 * hiss() * Math.exp(-33 * t)],
    damage: [.36, t => .36 * thump(t, 46, 265, 13) + .22 * metal(t - .08, 180)]
  };

  function compose() {
    // Eight bars in D minor. The bass and drums leave room for the shot transient.
    const eighth = 60 / 108 / 2;
    const roots = [38, 38, 34, 36, 38, 41, 36, 33];
    const melody = [12, null, 19, 15, null, 22, 19, null];
    const hz = note => 440 * 2 ** ((note - 69) / 12);
    const buffer = context.createBuffer(1, Math.round(64 * eighth * rate), rate);
    const data = buffer.getChannelData(0);
    for (let step = 0; step < 64; step++) {
      const bar = Math.floor(step / 8), beat = step % 8;
      const root = roots[bar], bass = hz(root - (beat === 6 ? 5 : 0));
      const note = melody[(beat + (bar % 2) * 2) % 8];
      const lead = note === null ? 0 : hz(root + note + 12);
      const start = Math.round(step * eighth * rate);
      const end = Math.round((step + 1) * eighth * rate);
      let previousNoise = 0;
      for (let i = start; i < end; i++) {
        const t = (i - start) / rate;
        const attack = Math.min(1, t * 170);
        const release = Math.min(1, (end - i - 1) / (rate * .014));
        const bassLine = (.55 * Math.sin(tau * bass * t) + .18 * Math.sin(tau * 2 * bass * t)) * Math.exp(-9 * t);
        const arp = .32 * Math.sin(tau * lead * t) * Math.exp(-12 * t);
        const kick = beat % 4 === 0 ? .8 * thump(t, 50, 95, 19) : 0;
        const noise = hiss();
        const snare = beat % 4 === 2 ? .4 * noise * Math.exp(-31 * t) : 0;
        const hat = .19 * (noise - previousNoise) * Math.exp(-(beat % 2 ? 48 : 100) * t);
        previousNoise = noise;
        data[i] = .14 * release * (attack * (bassLine + arp) + kick + snare + hat);
      }
    }
    return buffer;
  }

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      output = context.createGain();
      output.gain.value = muted ? 0 : .8;
      output.connect(context.destination);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  }

  function updateMusic() {
    if (!context) return;
    if (playing && !muted && !musicSource) {
      soundtrack ??= compose();
      musicSource = context.createBufferSource();
      musicSource.buffer = soundtrack;
      musicSource.loop = true;
      musicSource.connect(output);
      musicStart = context.currentTime;
      musicSource.start(musicStart, beatOffset);
    } else if ((!playing || muted) && musicSource) {
      beatOffset = (beatOffset + context.currentTime - musicStart) % soundtrack.duration;
      musicSource.stop();
      musicSource.disconnect();
      musicSource = null;
    }
  }

  return {
    unlock,
    setPlaying(value) {
      playing = value;
      updateMusic();
    },
    setMuted(value) {
      muted = value;
      if (output) output.gain.setTargetAtTime(muted ? 0 : .8, context.currentTime, .005);
      updateMusic();
    },
    effect(name) {
      if (!context || muted || !playing) return;
      if (!clips.has(name)) clips.set(name, makeClip(...sounds[name]));
      const source = context.createBufferSource();
      source.buffer = clips.get(name);
      source.playbackRate.value = .96 + Math.random() * .08;
      source.connect(output);
      source.onended = () => source.disconnect();
      source.start();
    }
  };
}
