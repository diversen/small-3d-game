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
    step: [.14, t => .095 * thump(t, 92, 75, 43) + .06 * hiss() * Math.exp(-33 * t)],
    volley: [.29, t => .44 * thump(t, 58, 210, 14) + .18 * hiss() * Math.exp(-34 * t)],
    warning: [.5, t => .22 * metal(t, 480) + .27 * metal(t - .19, 720)],
    damage: [.36, t => .36 * thump(t, 46, 265, 13) + .22 * metal(t - .08, 180)]
  };

  function compose() {
    const beat = 60 / 128;
    const bar = 4 * beat;
    const buffer = context.createBuffer(1, Math.round(8 * bar * rate), rate);
    const data = buffer.getChannelData(0);

    // Slightly detuned motors beat against one another. Whole cycles keep the loop seamless.
    const cycles = Math.round(36.71 * buffer.duration);
    for (let i = 0; i < data.length; i++) {
      const phase = tau * i / data.length;
      const swell = .7 - .3 * Math.cos(phase * 2);
      data[i] = swell * (.032 * Math.sin(cycles * phase)
        + .021 * Math.sin((cycles * 2 + 3) * phase) + .014 * Math.sin((cycles * 3 - 5) * phase));
    }

    // Let each instrument ring across the bar line, including the end of the last bar.
    function mix(start, duration, voice) {
      const offset = Math.round(start * rate);
      const length = Math.round(duration * rate);
      for (let i = 0; i < length; i++) {
        const t = i / rate;
        const edge = Math.min(1, t / .004, (length - 1 - i) / (rate * .025));
        data[(offset + i) % data.length] += edge * voice(t);
      }
    }

    const roots = [38, 38, 39, 38, 38, 32, 39, 37];
    for (let n = 0; n < roots.length; n++) {
      const start = n * bar;
      const root = 440 * 2 ** ((roots[n] - 69) / 12);
      for (let pulse = 0; pulse < 4; pulse++) {
        const downbeat = start + pulse * beat;
        mix(downbeat, .42, t => .32 * Math.tanh(1.7 * thump(t, 45, 136, 8))
          + .034 * hiss() * Math.exp(-130 * t));

        // Open hat on the offbeat, with a short pickup before alternate downbeats.
        let previousNoise = 0;
        mix(downbeat + beat / 2, .19, t => {
          const noise = hiss();
          const high = noise - previousNoise;
          previousNoise = noise;
          return .052 * high * Math.exp(-22 * t);
        });
        if (pulse % 2 === 1) {
          mix(downbeat, .21, t => .075 * hiss() * Math.exp(-22 * t) + .065 * metal(t, 184));
          mix(downbeat + .75 * beat, .08, t => .036 * metal(t, 2900));
        }
      }

      // Leave the first sixteenth free for the kick; octave pickups vary the bass phrase.
      const bassSteps = n % 2 ? [2, 5, 6, 10, 13, 15] : [2, 6, 9, 10, 14];
      for (const step of bassSteps) {
        const pitch = step === 15 ? root * 2 : root;
        mix(start + step * beat / 4, .49 * beat, t => {
          const phase = tau * pitch * t;
          const bite = 1.7 * Math.exp(-12 * t) * Math.sin(2 * phase);
          return .19 * Math.exp(-7 * t) * Math.tanh(1.5 * Math.sin(phase + bite))
            + .042 * Math.sin(phase / 2) * Math.exp(-9 * t);
        });
      }

      // A bowed metal tone swells into the empty space at the end of alternate bars.
      if (n % 2 === 1) {
        const pitch = n === 7 ? 155.56 : 103.83;
        mix(start + 2.5 * beat, 2.7 * beat, t => {
          const envelope = Math.sin(Math.PI * t / (2.7 * beat)) ** 2;
          const phase = tau * pitch * t;
          return .026 * envelope * (Math.sin(phase) + .64 * Math.sin(phase * 1.05946)
            + .35 * Math.sin(phase * 2.71));
        });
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
