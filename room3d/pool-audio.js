export function createPoolAudio() {
  let context;
  let filter;
  let ambience;
  let splash;
  let output;
  let submerged = false;
  let active = false;

  function unlock() {
    if (!window.AudioContext) return;
    try {
      if (!context) {
        context = new AudioContext();
        // Coloured noise gives the water a continuous texture at low volume.
        const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
        const samples = buffer.getChannelData(0);
        let smooth = 0;
        for (let i = 0; i < samples.length; i += 1) {
          const noise = 2 * Math.random() - 1;
          smooth = 0.89 * smooth + 0.11 * noise;
          const edge = Math.min(1, i / 256, (samples.length - 1 - i) / 256);
          samples[i] = (smooth + noise * 0.18) * edge;
        }
        const water = context.createBufferSource();
        water.buffer = buffer;
        water.loop = true;
        filter = context.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 2500;
        filter.Q.value = 0.45;
        ambience = context.createGain();
        ambience.gain.value = 0.12;
        splash = context.createGain();
        splash.gain.value = 0;
        output = context.createGain();
        output.gain.value = active ? 0.9 : 0;
        water.connect(ambience).connect(filter);
        water.connect(splash).connect(filter);
        filter.connect(output).connect(context.destination);
        water.start();
        filter.frequency.value = submerged ? 330 : 2500;
        ambience.gain.value = submerged ? 0.21 : 0.12;
      }
      if (context.state === "suspended") context.resume().catch(() => {});
    } catch {
      // Audio support is optional for pool navigation.
    }
  }

  function update(inPool, underwater, stroke = 0) {
    if (!output) {
      active = inPool;
      submerged = underwater;
      return;
    }
    const now = context.currentTime;
    if (inPool !== active) output.gain.setTargetAtTime(inPool ? 0.9 : 0, now, 0.09);
    active = inPool;
    if (submerged !== underwater) {
      filter.frequency.setTargetAtTime(underwater ? 330 : 2500, now, 0.06);
      ambience.gain.setTargetAtTime(underwater ? 0.21 : 0.12, now, 0.08);
      submerged = underwater;
    }
    if (inPool && stroke) {
      if (splash.gain.cancelAndHoldAtTime) splash.gain.cancelAndHoldAtTime(now);
      else splash.gain.cancelScheduledValues(now);
      splash.gain.setTargetAtTime(stroke * 0.31, now, 0.017);
      splash.gain.setTargetAtTime(0, now + 0.065, 0.09);
    }
  }

  return {
    unlock,
    update,
    close: () => context?.close().catch(() => {})
  };
}
