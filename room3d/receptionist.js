import {
  CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace,
} from "three";
import { installShadowLight } from "./architectural-lighting.js";
import { greeting, greetingMouth } from "./reception-dialogue.js";

export const staff = { x: -8.10, z: -11.87, width: .56, depth: .60 };

const media = new URL("models/", document.baseURI);
const atlasUrl = new URL("receptionist-portrait.webp?v=iu-inspired", media);
const speechUrl = new URL("reception-welcome.mp3", media);

export function installReceptionist(scene, redraw) {
  const group = new Group();
  group.position.set(staff.x, 0, staff.z);
  const atlas = new Image();
  const audio = new Audio();
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const caption = document.querySelector(".reception-greeting");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const material = new MeshBasicMaterial({
    map: texture, transparent: true, alphaTest: .10, depthWrite: false, toneMapped: false,
  });
  const portrait = new Mesh(new PlaneGeometry(1, 1), material);
  portrait.rotation.y = 2.04;
  group.add(portrait);
  group.visible = false;
  const abort = new AbortController();
  let ready = false;
  let width, height;
  let previousTime;
  let pose = -1;
  let attention = 0;
  let nextBlink = 0;
  let approached = false;
  let greetedAt = -Infinity;
  let playback = 0;
  let audioBlocked = false;

  function drawFrame(frame) {
    context.clearRect(0, 0, width, height);
    context.drawImage(atlas, frame % 2 * width, Math.floor(frame / 2) * height,
      width, height, 0, 0, width, height);
    texture.needsUpdate = true;
    pose = frame;
    redraw();
  }

  let key;
  atlas.onload = () => {
    width = atlas.naturalWidth / 2;
    height = atlas.naturalHeight / 2;
    canvas.width = width;
    canvas.height = height;
    portrait.scale.set(.86 * width / height, .86, 1);
    portrait.position.y = 1.27;
    // Keep the desk's warm pool of light. The portrait has its own baked lighting.
    key = installShadowLight(group, {
      origin: [.9, 2.85, -1.65], aim: [0, 1.48, 0], color: 0xffdfc1,
      intensity: 16, angle: .48, distance: 4.8, mapSize: 512,
    });
    scene.add(group);
    drawFrame(0);
    ready = true;
  };
  atlas.onerror = () => console.warn("Could not load the receptionist portrait.");
  document.addEventListener("portfolio-first-frame", () => {
    atlas.src = atlasUrl.href;
    audio.preload = "auto";
    audio.src = speechUrl.href;
  }, { once: true, signal: abort.signal });

  return {
    get ready() { return ready; },
    update(camera, inReception, active, milliseconds, reducedMotion) {
      if (!ready) return;
      group.visible = inReception;
      const time = milliseconds / 1000;
      const delta = Math.min(.1, time - (previousTime ?? time));
      previousTime = time;
      const dx = camera.x - staff.x;
      const dz = camera.z - staff.z;
      const distance = Math.hypot(dx, dz);
      const nearDesk = active && dx > .95 && Math.abs(dz) < 1.85
        && distance < (approached ? 2.85 : 2.50);
      if (nearDesk && !approached) {
        greetedAt = time;
        audioBlocked = false;
        audio.currentTime = 0;
        const attempt = ++playback;
        audio.play().catch(() => {
          if (attempt === playback) audioBlocked = true;
        });
      }
      if (!nearDesk && approached) {
        playback++;
        audio.pause();
      }
      approached = nearDesk;
      const text = nearDesk && time - greetedAt < 4.7 ? greeting : "";
      if (caption.textContent !== text) caption.textContent = text;
      if (!inReception) return;

      const engaged = active && dx > .6 && distance < 3.25;
      const heading = engaged ? MathUtils.clamp(Math.atan2(dx, dz), .92, 2.34) : 2.04;
      const ease = reducedMotion ? 1 : 1 - Math.exp(-8 * delta);
      attention = MathUtils.lerp(attention, Number(engaged), ease);
      const turn = MathUtils.lerp(portrait.rotation.y, heading, ease);
      const lean = -.020 * (1 - attention);
      if (Math.abs(turn - portrait.rotation.y) > .001 || Math.abs(lean - portrait.rotation.z) > .001) {
        portrait.rotation.y = turn;
        portrait.rotation.z = lean;
        redraw();
      }

      if (!active || reducedMotion) nextBlink = time + 3.6;
      else if (time > nextBlink + .13) nextBlink = time + 3 + Math.random() * 2;
      const blink = !reducedMotion && active && time >= nextBlink;
      const spoken = audioBlocked ? time - greetedAt : audio.currentTime;
      const speaking = nearDesk && greetingMouth(spoken);
      let frame = attention > .48 ? 1 : 0;
      if (frame === 1 && blink) frame = 2;
      else if (frame === 1 && speaking && !reducedMotion) frame = 3;
      if (pose !== frame) drawFrame(frame);
    },
    dispose() {
      abort.abort();
      atlas.onload = null;
      atlas.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      scene.remove(group);
      key?.shadow.dispose();
      portrait.geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
