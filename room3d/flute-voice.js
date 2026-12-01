const frequencies = [523.251, 587.330, 659.255, 698.456, 783.991, 880, 987.767, 1046.502];

export function connectFluteKeys(panel) {
  const keys = Array.from(panel.querySelectorAll("[data-flute-note]"));
  const status = panel.querySelector("[data-flute-status]");
  let audio;
  let timbre;
  let breath;

  function initialize() {
    audio = new AudioContext();
    timbre = audio.createPeriodicWave(
      new Float32Array(5), new Float32Array([0, 1, 0.28, 0.16, 0.04])
    );
    breath = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
    const noise = breath.getChannelData(0);
    for (let i = 0; i < noise.length; i += 1) noise[i] = Math.random() * 2 - 1;
  }

  async function play(index) {
    const key = keys[index];
    if (key.classList.contains("sounding")) return;
    key.classList.add("sounding");
    setTimeout(() => key.classList.remove("sounding"), 350);
    try {
      if (!audio) initialize();
      if (audio.state !== "running") await audio.resume();
      if (panel.hidden) return;
      const start = audio.currentTime;
      const envelope = audio.createGain();
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(0.12, start + 0.043);
      envelope.gain.exponentialRampToValueAtTime(0.078, start + 0.24);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);
      envelope.connect(audio.destination);

      const tone = audio.createOscillator();
      tone.setPeriodicWave(timbre);
      tone.frequency.value = frequencies[index];
      tone.connect(envelope);
      tone.start(start);
      tone.stop(start + 0.39);

      const air = audio.createBufferSource();
      air.buffer = breath;
      const filter = audio.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2700;
      const level = audio.createGain();
      level.gain.value = 0.18;
      air.connect(filter).connect(level).connect(envelope);
      air.start(start);
      air.stop(start + 0.39);
      tone.onended = () => envelope.disconnect();
      status.textContent = key.dataset.fluteNote;
    } catch {
      status.textContent = "Audio is unavailable in this browser.";
    }
  }

  for (const [index, key] of keys.entries()) key.addEventListener("click", () => play(index));
  return play;
}
