"use strict";

const soundtrackFiles = document.querySelector("#soundtrack-files");
const soundtrackSelect = document.querySelector("#soundtrack-track");
const soundtrackLabel = document.querySelector('label[for="soundtrack-track"]');
const soundtrackAudio = document.querySelector("#soundtrack-audio");
const soundtrackStatus = document.querySelector("#soundtrack-status");
let soundtrackQueue = [];
let currentAudioUrl;

function loadSoundtrackTrack(index, resume = false) {
  soundtrackAudio.pause();
  if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
  currentAudioUrl = URL.createObjectURL(soundtrackQueue[index]);
  soundtrackSelect.value = String(index);
  soundtrackStatus.textContent = "";
  soundtrackAudio.src = currentAudioUrl;
  if (resume) {
    const requestedUrl = currentAudioUrl;
    soundtrackAudio.play().catch(() => {
      if (requestedUrl === currentAudioUrl && !soundtrackAudio.error) {
        soundtrackStatus.textContent = "Press Play to start the selected track.";
      }
    });
  }
}

soundtrackFiles.addEventListener("change", () => {
  if (!soundtrackFiles.files.length) return;
  soundtrackQueue = Array.from(soundtrackFiles.files);
  soundtrackSelect.replaceChildren(...soundtrackQueue.map((file, index) =>
    new Option(file.name, String(index))
  ));
  soundtrackSelect.hidden = soundtrackLabel.hidden = soundtrackAudio.hidden = false;
  loadSoundtrackTrack(0);
});

soundtrackSelect.addEventListener("change", () => {
  loadSoundtrackTrack(Number(soundtrackSelect.value), !soundtrackAudio.paused);
});

soundtrackAudio.addEventListener("ended", () => {
  const next = Number(soundtrackSelect.value) + 1;
  if (next < soundtrackQueue.length) loadSoundtrackTrack(next, true);
});

soundtrackAudio.addEventListener("error", () => {
  soundtrackStatus.textContent = "This file could not be played. Choose another audio file.";
});

document.addEventListener("room-soundtrack-command", (event) => {
  if (!soundtrackQueue.length) return;
  if (event.detail === "toggle") {
    if (soundtrackAudio.paused) {
      soundtrackAudio.play().catch(() => {
        soundtrackStatus.textContent = "Press Play in the Soundtrack menu to start this track.";
      });
    } else {
      soundtrackAudio.pause();
    }
    return;
  }
  const offset = { previous: -1, next: 1 }[event.detail];
  if (!offset) return;
  const index = (Number(soundtrackSelect.value) + offset + soundtrackQueue.length) % soundtrackQueue.length;
  loadSoundtrackTrack(index, !soundtrackAudio.paused);
});
