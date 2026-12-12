import {
  CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Texture, Vector4,
} from "three";
import { installShadowLight } from "./architectural-lighting.js";
import { greetingCaption, greetingMouth } from "./reception-dialogue.js";

export const staff = { x: -8.03, z: -11.87, width: .36, depth: .60 };

const media = new URL("models/", document.baseURI);
const atlasUrl = new URL("host-front.webp", media);
const turntableUrl = new URL("host-angles.webp", media);
const speechUrl = new URL("reception-intro-heart.mp3", media);

function drawBadge(context) {
  context.save();
  context.translate(192, 435);
  context.scale(1.16,1.16);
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
  // Reuse original expression details without switching the entire face.
  // Only four floats change per frame, even during speech.
  const expressions = new Texture(atlas);
  expressions.colorSpace = SRGBColorSpace;
  const expression = new Vector4(0,0,0,0);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.poses = { value: expressions };
    shader.uniforms.articulation = { value: expression };
    shader.fragmentShader = "uniform sampler2D poses; uniform vec4 articulation;\n" +
      shader.fragmentShader.replace("#include <map_fragment>", `
        #include <map_fragment>
        vec2 p = vec2(vMapUv.x,1.-vMapUv.y)*vec2(549.,715.);
        if (articulation.w > 0. && p.y < 207.) {
          vec2 centre = p.x < 265. ? vec2(230.,181.) : vec2(301.,178.);
          float mask = 1.-smoothstep(.67,1.,length((p-centre)/vec2(31.,20.)));
          vec2 uv = vec2(p.x+5.5,1431.-p.y-725.)/vec2(1099.,1431.);
          diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(poses,uv).rgb,mask*articulation.w);
        }
        if (articulation.x > 0. && abs(p.y-257.) < 29.) {
          vec2 d = p-vec2(270.,257.);
          float mask = 1.-smoothstep(.69,1.,length(d/vec2(45.,26.)));
          float roundness = articulation.y;
          float width = 1.04+.085*articulation.z-.24*roundness;
          float aperture = .63+.37*articulation.x;
          vec2 lip = d/vec2(width,aperture);
          vec2 uv = vec2(821.+lip.x,455.-lip.y)/vec2(1099.,1431.);
          vec3 spoken = texture2D(poses,uv).rgb;
          // Rounded vowels obscure the upper teeth.
          float inner = 1.-smoothstep(.55,1.,length((lip+vec2(0.,1.))/vec2(21.,6.)));
          spoken *= 1.-.65*inner*roundness;
          diffuseColor.rgb = mix(diffuseColor.rgb,spoken,mask*smoothstep(.015,.56,articulation.x));
        }
      `);
  };
  // Shallow curved projection for the hair and shoulder silhouette.
  const surface = new PlaneGeometry(1, 1, 36, 32);
  const vertices = surface.attributes.position;
  for (let i=0; i<vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i);
    const taper = MathUtils.smoothstep(y, -.12, .13);
    vertices.setZ(i, .023 - (.34 + taper * .46) * x*x);
  }
  surface.computeVertexNormals();
  const portrait = new Mesh(surface, material);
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
  let lastTick = -1;
  let talking = false;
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
    const sw = Math.floor(source.width / 2), sh = Math.floor(source.height / 2);
    context.drawImage(source, cell % 2 * (source.width - sw), Math.floor(cell / 2) * (source.height - sh),
      sw, sh, 0, 0, width, height);
    context.restore();
    if (frame < 4) drawBadge(context);
    texture.needsUpdate = true;
    pose = frame;
    mirroredPose = mirrored;
    redraw();
  }

  let key;
  atlas.onload = () => {
    expressions.needsUpdate = true;
    width = Math.floor(atlas.naturalWidth / 2);
    height = Math.floor(atlas.naturalHeight / 2);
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
    viewsReady = turntable.naturalWidth > 0;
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
    get speaking() { return talking; },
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
      const delta = MathUtils.clamp(time - (previousTime ?? time), 0, .1);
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
      talking = nearDesk && !audio.paused && !audio.ended && !reducedMotion;
      if (!inReception) return;

      const bearing = Math.atan2(dz, dx);
      const orbit = Math.abs(bearing);
      const engaged = nearDesk || (active && orbit < 1.1 && distance < 3.25);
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
      else if (time > nextBlink + .18) nextBlink = time + 3 + Math.random()*2;
      const phase = time - nextBlink;
      const blink = MathUtils.smoothstep(phase,0,.064)*(1-MathUtils.smoothstep(phase,.081,.18));
      let frame = attention > .48 ? 1 : 0;
      let mirrored = false;
      if (viewsReady) {
        // Hysteresis keeps the profile and rear frames stable at sector boundaries.
        // Keep the expressive front view throughout the desk interaction.
        if (nearDesk) anglePose = 0;
        else if (orbit > 2.86 || (anglePose === 3 && orbit > 2.72)) anglePose = 3;
        else if (orbit > 2.18 || (anglePose === 2 && orbit > 2.04)) anglePose = 2;
        else if (orbit > .99 || (anglePose === 1 && orbit > .87)) anglePose = 1;
        else anglePose = 0;
        if (anglePose === 1) frame = bearing > 0 ? 5 : 4;
        if (anglePose === 2) {
          frame = 7;
          mirrored = bearing < 0;
        }
        if (anglePose === 3) frame = 6;
      }
      const tick = talking && frame === 1 ? Math.floor(spoken*30) : -1;
      const lids = frame === 1 && !reducedMotion ? blink : 0;
      if (tick !== lastTick || lids !== expression.w) {
        lastTick = tick;
        const mouth = greetingMouth(tick < 0 ? 0 : spoken);
        expression.set(...mouth, lids);
        // Small acknowledgement on greeting and at phrase breaks.
        const nod = t => Math.exp(-(((spoken-t)/.18)**2));
        const beat = tick < 0 ? 0 : nod(.32)+.62*nod(2.03)+.7*nod(5.27)+.6*nod(9.36);
        portrait.position.y = 1.27 - beat*.005;
        portrait.rotation.x = -.023*beat;
        redraw();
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
      expressions.dispose();
      texture.dispose();
    },
  };
}
