import {
  CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace,
} from "three";
import { installShadowLight } from "./architectural-lighting.js";
import { greetingCaption, greetingMouth } from "./reception-dialogue.js";

export const staff = { x: -8.03, z: -11.87, width: .36, depth: .60 };

const media = new URL("models/", document.baseURI);
const atlasUrl = new URL("receptionist-portrait.webp?v=iu-inspired", media);
const turntableUrl = new URL("receptionist-turntable.webp", media);
const speechUrl = new URL("reception-intro-heart.mp3", media);

function drawBadge(context) {
  context.save();
  context.translate(165, 372);
  context.rotate(-.085);
  const brass = context.createLinearGradient(0, -12, 0, 12);
  brass.addColorStop(0, "#e5cf9b");
  brass.addColorStop(.48, "#b69150");
  brass.addColorStop(1, "#c4a672");
  context.shadowColor = "#34231fc0";
  context.shadowBlur = 2.5;
  context.shadowOffsetY = 2;
  context.fillStyle = brass;
  context.beginPath();
  context.roundRect(-37, -11, 74, 22, 2);
  context.fill();
  context.shadowColor = "transparent";
  context.fillStyle = "#2c2119";
  context.font = "bold 11px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("RECEPTION", 0, 1);
  context.restore();
}

export function installReceptionist(scene, redraw) {
  const group = new Group();
  group.position.set(staff.x, 0, staff.z);
  const atlas = new Image();
  const turntable = new Image();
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
  let viewsReady = false;
  let width, height;
  let previousTime;
  let pose = -1;
  let anglePose = 0;
  let mirroredPose = false;
  let attention = 0;
  let nextBlink = 0;
  let approached = false;
  let greetedAt = -Infinity;
  let playback = 0;
  let audioBlocked = false;

  function drawFrame(frame, mirrored = false) {
    const source = frame < 4 ? atlas : turntable;
    const cell = frame % 4;
    context.clearRect(0, 0, width, height);
    context.save();
    if (mirrored) {
      context.translate(width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(source, cell % 2 * width, Math.floor(cell / 2) * height,
      width, height, 0, 0, width, height);
    context.restore();
    if (frame < 4) drawBadge(context);
    texture.needsUpdate = true;
    pose = frame;
    mirroredPose = mirrored;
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
    turntable.src = turntableUrl.href;
  };
  atlas.onerror = () => console.warn("Could not load the receptionist portrait.");
  turntable.onload = () => {
    viewsReady = turntable.naturalWidth === width * 2 && turntable.naturalHeight === height * 2;
    redraw();
  };
  turntable.onerror = () => console.warn("Could not load the receptionist's side and rear views.");
  document.addEventListener("portfolio-first-frame", () => {
    atlas.src = atlasUrl.href;
    audio.preload = "auto";
    audio.src = speechUrl.href;
  }, { once: true, signal: abort.signal });

  function playIntro(time) {
    greetedAt = time;
    audioBlocked = false;
    audio.currentTime = 0;
    const attempt = ++playback;
    audio.play().catch(() => {
      if (attempt === playback) audioBlocked = true;
    });
  }

  return {
    get ready() { return ready; },
    get canReplay() { return approached; },
    replay() {
      if (!approached) return false;
      playIntro(performance.now() / 1000);
      return true;
    },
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
      if (nearDesk && !approached) playIntro(time);
      if (!nearDesk && approached) {
        playback++;
        audio.pause();
      }
      approached = nearDesk;
      const spoken = audioBlocked ? time - greetedAt : audio.currentTime;
      const text = nearDesk && !audio.ended ? greetingCaption(spoken) : "";
      if (caption.textContent !== text) caption.textContent = text;
      if (!inReception) return;

      const bearing = Math.atan2(dz, dx);
      const orbit = Math.abs(bearing);
      const engaged = active && orbit < 1.1 && distance < 3.25;
      const heading = viewsReady ? Math.PI / 2 - bearing
        : engaged ? MathUtils.clamp(Math.atan2(dx, dz), .92, 2.34) : 2.04;
      const ease = reducedMotion ? 1 : 1 - Math.exp(-8 * delta);
      attention = MathUtils.lerp(attention, Number(engaged), ease);
      // Follow the camera across the ±π seam without spinning the portrait around.
      const gap = heading - portrait.rotation.y;
      const turn = portrait.rotation.y + Math.atan2(Math.sin(gap), Math.cos(gap)) * ease;
      const lean = -.020 * (1 - attention);
      if (Math.abs(turn - portrait.rotation.y) > .001 || Math.abs(lean - portrait.rotation.z) > .001) {
        portrait.rotation.y = turn;
        portrait.rotation.z = lean;
        redraw();
      }

      if (!active || reducedMotion) nextBlink = time + 3.6;
      else if (time > nextBlink + .13) nextBlink = time + 3 + Math.random() * 2;
      const blink = !reducedMotion && active && time >= nextBlink;
      const speaking = nearDesk && !audio.paused && !audio.ended && greetingMouth(audio.currentTime);
      let frame = attention > .48 ? 1 : 0;
      if (frame === 1 && speaking && !reducedMotion) frame = 3;
      else if (frame === 1 && blink) frame = 2;
      let mirrored = false;
      if (viewsReady) {
        // Hysteresis keeps the profile and rear frames stable at sector boundaries.
        if (orbit > 2.86 || (anglePose === 3 && orbit > 2.72)) anglePose = 3;
        else if (orbit > 2.18 || (anglePose === 2 && orbit > 2.04)) anglePose = 2;
        else if (orbit > .99 || (anglePose === 1 && orbit > .87)) anglePose = 1;
        else anglePose = 0;
        if (anglePose === 1) frame = bearing > 0 ? 4 : 5;
        if (anglePose === 2) {
          frame = 7;
          mirrored = bearing < 0;
        }
        if (anglePose === 3) frame = 6;
      }
      if (pose !== frame || mirroredPose !== mirrored) drawFrame(frame, mirrored);
    },
    dispose() {
      abort.abort();
      atlas.onload = null;
      atlas.onerror = null;
      turntable.onload = null;
      turntable.onerror = null;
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
