import { Box3, Euler, Float32BufferAttribute, Group, Quaternion, Vector3, MathUtils } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mouthWeights, shapeFace, speechPose } from "./reception-face.js";

export const staff = { x: -8.10, z: -11.87, width: .56, depth: .60 };

const facing = 2.19;
const greeting = "Welcome to Command Deck.";
const wordCues = new Map([[0, 0], [8, .56], [11, .79], [19, 1.34]]);

// The source is an unrigged mesh. Keep the shoulders fixed and blend the
// rotation through the neck so the head, eyes and hair move together.
function headPose(asset) {
  const pivot = new Vector3(.025, 1.285, .025);
  const parts = [];
  asset.traverse((mesh) => {
    if (!mesh.isMesh || /shoes|elegantsuit/.test(mesh.name)) return;
    const { position, normal, uv } = mesh.geometry.attributes;
    const hair = mesh.name.includes("long_hair");
    const part = mesh.material.name.split(" ").at(-1);
    const vertices = [];
    let interiorColors;
    for (let i = 0; i < position.count; i++) {
      const height = position.getY(i);
      const weight = hair
        ? MathUtils.lerp(.2, 1, MathUtils.smoothstep(height, 1.02, 1.36))
        : MathUtils.smoothstep(height, 1.23, 1.34);
      if (!weight) continue;
      const rest = new Vector3().fromBufferAttribute(position, i);
      const mouth = mouthWeights(rest, part, uv?.getX(i), uv?.getY(i));
      shapeFace(rest, part);
      if (mouth?.cavity) {
        interiorColors ??= new Float32Array(position.count * 3).fill(1);
        const shade = 1 - mouth.cavity * .90;
        interiorColors.set([shade, shade, shade], i * 3);
      }
      vertices.push({
        i, weight,
        position: rest, mouth,
        normal: new Vector3().fromBufferAttribute(normal, i),
      });
    }
    if (interiorColors) {
      mesh.geometry.setAttribute("color", new Float32BufferAttribute(interiorColors, 3));
      mesh.material = mesh.material.clone();
      mesh.material.vertexColors = true;
    }
    if (vertices.length) parts.push({ position, normal, vertices });
  });
  const angles = new Euler(0, 0, 0, "YXZ");
  const turn = new Quaternion();
  const point = new Vector3();
  const direction = new Vector3();
  const surface = new Vector3();
  return (pitch, yaw, opening = 0, width = 0) => {
    turn.setFromEuler(angles.set(pitch, yaw, 0));
    for (const { position, normal, vertices } of parts) {
      for (const vertex of vertices) {
        surface.copy(vertex.position);
        const { mouth } = vertex;
        if (mouth) {
          surface.x += mouth.spread * width;
          surface.y += mouth.open * opening;
          surface.z += mouth.retract * opening + mouth.round * Math.max(0, -width);
        }
        point.copy(surface).sub(pivot).applyQuaternion(turn).add(pivot)
          .lerp(surface, 1 - vertex.weight);
        direction.copy(vertex.normal).applyQuaternion(turn)
          .lerp(vertex.normal, 1 - vertex.weight).normalize();
        position.setXYZ(vertex.i, point.x, point.y, point.z);
        normal.setXYZ(vertex.i, direction.x, direction.y, direction.z);
      }
      position.needsUpdate = normal.needsUpdate = true;
    }
  };
}

export function installReceptionist(scene, redraw) {
  const caption = document.querySelector(".reception-greeting");
  let applyPose;
  let approached = false;
  let greetedAt = -Infinity;
  let previousPose = 0;
  let pitch = .24;
  let yaw = -.23;
  let lastOpening = 0;
  let lastWidth = 0;
  let speechClock = -Infinity;
  let speechLine;

  document.addEventListener("portfolio-first-frame", () => {
    requestAnimationFrame(() => {
      new GLTFLoader().load("models/receptionist-photo.glb", ({ scene: asset }) => {
        const bounds = new Box3().setFromObject(asset);
        const center = bounds.getCenter(new Vector3());
        const figure = new Group();
        figure.position.set(staff.x, 0, staff.z);
        figure.rotation.y = facing;
        figure.scale.setScalar(1.67 / (bounds.max.y - bounds.min.y));
        asset.position.set(-center.x, -bounds.min.y, -center.z);
        figure.add(asset);
        applyPose = headPose(asset);
        applyPose(pitch, yaw);
        scene.add(figure);
        redraw();
      }, undefined, (error) => console.warn("Could not load the receptionist model.", error));
    });
  }, { once: true });

  return function updateReceptionist(camera, active, time, reducedMotion) {
    if (!applyPose) return;
    const dx = camera.x - staff.x;
    const dz = camera.z - staff.z;
    const distance = Math.hypot(dx, dz);
    // The counter faces +X. A visitor approaching from the lobby side
    // triggers the greeting once, until they step away.
    const nearDesk = active && dx > 1.05 && Math.abs(dz) < 1.85
      && distance < (approached ? 2.85 : 2.35);
    if (nearDesk && !approached) {
      greetedAt = time;
      speechClock = time + 110;
      if ("speechSynthesis" in window && "SpeechSynthesisUtterance" in window) {
        const line = new SpeechSynthesisUtterance(greeting);
        line.lang = "en-GB";
        line.rate = .94;
        line.onstart = () => {
          if (speechLine === line) speechClock = performance.now();
        };
        line.onboundary = (event) => {
          const cue = wordCues.get(event.charIndex);
          if (speechLine === line && event.name === "word" && cue !== undefined) {
            speechClock = performance.now() - cue * 1000;
          }
        };
        line.onend = () => {
          if (speechLine === line) speechClock = -Infinity;
        };
        speechLine = line;
        window.speechSynthesis.speak(line);
      }
    }
    if (!nearDesk && approached) {
      speechLine = undefined;
      speechClock = -Infinity;
    }
    approached = nearDesk;
    const text = nearDesk && time - greetedAt < 4700 ? greeting : "";
    if (caption.textContent !== text) caption.textContent = text;

    if (time - previousPose < 34) return;
    const seconds = Math.min(.15, (time - previousPose) / 1000);
    previousPose = time;
    const targetPitch = nearDesk ? MathUtils.clamp(-Math.atan2(camera.y - 1.53, distance), -.18, .12) : .24;
    const targetYaw = nearDesk ? MathUtils.clamp(Math.atan2(dx, dz) - facing, -.72, .66) : -.23;
    const nextPitch = reducedMotion ? targetPitch : MathUtils.damp(pitch, targetPitch, 6, seconds);
    const nextYaw = reducedMotion ? targetYaw : MathUtils.damp(yaw, targetYaw, 6, seconds);
    const [opening, width] = speechPose((time - speechClock) / 1000);
    if (Math.abs(nextPitch - pitch) < .0015 && Math.abs(nextYaw - yaw) < .0015
      && opening === lastOpening && width === lastWidth) return;
    pitch = nextPitch;
    yaw = nextYaw;
    lastOpening = opening;
    lastWidth = width;
    applyPose(pitch, yaw, opening, width);
    redraw();
  };
}
