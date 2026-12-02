import React, { Component, Suspense, useLayoutEffect, useMemo } from "react";
import { createRoot, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei/core/Gltf.js";
import { Box3, Euler, Group, MathUtils, MeshPhysicalMaterial, MeshStandardMaterial, PointLight, Quaternion, ShaderChunk, Vector3 } from "three";
import { staff } from "./receptionist.js";
import { installShadowLight } from "./architectural-lighting.js";
import { greeting, greetingPose, speechTargets } from "./reception-dialogue.js";
import { findScanBones, poseAtCounter } from "./reception-pose.js";

const facing = 2.40;
const models = new URL("models/", document.baseURI);
const modelUrl = new URL("receptionist.glb?v=scan-iu-tone", models).href;
const decoderUrl = new URL("draco/", models).href;
const speechUrl = new URL("reception-welcome.mp3", models).href;

function physicalMaterial(source) {
  if (source.isMeshPhysicalMaterial) return source.clone();
  const material = new MeshPhysicalMaterial();
  MeshStandardMaterial.prototype.copy.call(material, source);
  material.defines.PHYSICAL = "";
  return material;
}

function skinMaterial(source) {
  const material = physicalMaterial(source);
  material.roughness = .48;
  material.thickness = .4;
  material.attenuationColor.set("#d97a66");
  material.attenuationDistance = .35;
  material.sheen = .25;
  material.sheenColor.set("#e9a99a");
  material.sheenRoughness = .82;
  material.specularIntensity = .42;
  material.normalScale.set(.5, .5);
  // Wrapped diffuse adds a small, warm contribution at the light terminator.
  // This approximates skin scattering without the extra transmission pass.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.skinScatterColor = { value: material.attenuationColor };
    shader.uniforms.skinScatterDepth = { value: material.thickness / material.attenuationDistance };
    const lighting = ShaderChunk.lights_physical_pars_fragment.replace(
      "reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );",
      `float wrappedSkin = saturate( ( dot( geometryNormal, directLight.direction ) + 0.30 ) / 1.30 );
       vec3 skinBounce = directLight.color * skinScatterColor * ( wrappedSkin - dotNL )
         * 0.12 * ( 1.0 - exp( -skinScatterDepth ) );
       reflectedLight.directDiffuse += ( irradiance + skinBounce ) * BRDF_Lambert( material.diffuseColor );`
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_pars_fragment>",
      `uniform vec3 skinScatterColor;\nuniform float skinScatterDepth;\n${lighting}`
    );
  };
  material.customProgramCacheKey = () => "receptionist-skin-wrap";
  return material;
}

function eyeMaterial(source) {
  const material = physicalMaterial(source);
  material.roughness = .05;
  material.clearcoat = 1;
  material.clearcoatRoughness = .05;
  material.envMapIntensity = 1.4;
  return material;
}

function lightDesk(group) {
  const aim = [staff.x, 1.48, staff.z];
  const key = installShadowLight(group, {
    origin: [-6.12, 2.85, -13.52], aim, color: 0xffdfc1,
    intensity: 22, angle: .48, distance: 4.8, mapSize: 512,
  });
  key.shadow.radius = 3.4;
  const fill = new PointLight(0xbfd9ff, 5.5, 3.6);
  fill.position.set(-6.73, 1.98, -10.70);
  const rim = new PointLight(0xffdfb5, 4.5, 2.6);
  rim.position.set(-8.62, 2.22, -11.25);
  group.add(fill, rim);
  return key;
}

function prepareCharacter(asset) {
  const bones = findScanBones(asset);
  poseAtCounter(bones);
  const bounds = new Box3().setFromObject(asset, true);
  const centre = bounds.getCenter(new Vector3());
  const figure = new Group();
  figure.position.set(staff.x, 0, staff.z);
  figure.rotation.y = facing;
  figure.scale.setScalar(1.67 / (bounds.max.y - bounds.min.y));
  asset.position.set(-centre.x, -bounds.min.y, -centre.z);
  figure.add(asset);
  const materials = new Map();
  const eyelids = [];
  const mouth = [];
  const part = ({ name }) => name.toLowerCase().replace(/[^a-z]/g, "");
  asset.traverse((object) => {
    if (!object.isMesh) return;
    const source = object.material;
    const name = part(source);
    const eyes = /eyes|cornea|eyeball/.test(name);
    if (name.endsWith("skin") || eyes) {
      if (!materials.has(source)) materials.set(source, eyes ? eyeMaterial(source) : skinMaterial(source));
      object.material = materials.get(source);
    }
    // Let the desk and body catch the key shadow. Skip skin self-shadow
    // on the small map, where it can create artefacts under the eyes.
    object.castShadow = !eyes && !/eyelash|eyebrow|teeth/.test(name);
    object.receiveShadow = !eyes && !name.endsWith("skin");
    for (const [morphName, index] of Object.entries(object.morphTargetDictionary ?? {})) {
      const key = part({ name: morphName });
      if (/^(eye)?blink(left|right|l|r)?$/.test(key)) eyelids.push({ object, index });
      const channel = speechTargets.findIndex((name) => name.toLowerCase() === key);
      if (channel !== -1) mouth.push({ object, index, channel });
    }
  });
  const joints = [
    { bone: bones.get("neck"), share: .36 },
    { bone: bones.get("head"), share: .64 },
  ].filter(({ bone }) => bone);
  if (joints.length === 1) joints[0].share = 1;
  for (const joint of joints) joint.rest = joint.bone.quaternion.clone();
  return { figure, joints, eyelids, mouth, materials };
}

function animateCharacter({ figure, joints, eyelids, mouth }, bridge, key, audio) {
  const aim = new Vector3();
  const angles = new Euler(0, 0, 0, "YXZ");
  const turn = new Quaternion();
  const clamp = MathUtils.clamp;
  const blinkAt = () => 3 + Math.random() * 2;
  let nextBlink = blinkAt();
  let idleTime = 0;
  let pitch = 0;
  let yaw = 0;
  let lastBlink = 0;
  let approached = false;
  let greetedAt = -Infinity;
  let audioBlocked = false;
  let attempt = 0;
  const caption = document.querySelector(".reception-greeting");
  return (delta) => {
    const { camera, inReception, active, time, reducedMotion } = bridge.frame;
    const dx = camera.x - staff.x;
    const dz = camera.z - staff.z;
    const distance = Math.hypot(dx, dz);
    const nearDesk = active && dx > 1.05 && Math.abs(dz) < 1.85
      && distance < (approached ? 2.85 : 2.35);
    if (nearDesk && !approached) {
      greetedAt = time;
      audioBlocked = false;
      audio.currentTime = 0;
      const playback = ++attempt;
      audio.play().catch(() => {
        if (attempt === playback) audioBlocked = true;
      });
    }
    if (!nearDesk && approached) {
      attempt++;
      audio.pause();
    }
    approached = nearDesk;
    const text = nearDesk && time - greetedAt < 4.7 ? greeting : "";
    if (caption.textContent !== text) caption.textContent = text;
    if (!inReception) return;

    let targetPitch = .09;
    let targetYaw = 0;
    if (active && distance <= 4) {
      figure.worldToLocal(aim.copy(camera));
      targetYaw = clamp(Math.atan2(aim.x, aim.z), -.58, .58);
      targetPitch = clamp(-Math.atan2(camera.y - 1.55, distance), -.23, .24);
    }
    const blend = reducedMotion ? 1 : 1 - Math.exp(-5.5 * Math.min(delta, .12));
    const nextPitch = MathUtils.lerp(pitch, targetPitch, blend);
    const nextYaw = MathUtils.lerp(yaw, targetYaw, blend);
    let changed = false;
    if (Math.abs(nextPitch - pitch) > .001 || Math.abs(nextYaw - yaw) > .001) {
      pitch = nextPitch;
      yaw = nextYaw;
      for (const { bone, rest, share } of joints) {
        turn.setFromEuler(angles.set(pitch * share, yaw * share, 0, "YXZ"));
        bone.quaternion.copy(rest).multiply(turn);
      }
      changed = true;
    }

    if (active && !reducedMotion && eyelids.length) {
      idleTime += Math.min(delta, .12);
      const progress = (idleTime - nextBlink) / .16;
      const blink = progress > 0 && progress < 1 ? Math.sin(Math.PI * progress) : 0;
      if (progress >= 1) nextBlink = idleTime + blinkAt();
      if (blink !== lastBlink) {
        for (const { object, index } of eyelids) object.morphTargetInfluences[index] = blink;
        lastBlink = blink;
        changed = true;
      }
    }
    if (mouth.length) {
      const spoken = audioBlocked ? time - greetedAt : audio.currentTime;
      const pose = nearDesk ? greetingPose(spoken) : [];
      for (const { object, index, channel } of mouth) {
        const weight = pose[channel] ?? 0;
        if (object.morphTargetInfluences[index] === weight) continue;
        object.morphTargetInfluences[index] = weight;
        changed = true;
      }
    }
    if (changed) {
      if (time - bridge.lastShadow > .16) {
        key.shadow.needsUpdate = true;
        bridge.lastShadow = time;
      }
      bridge.redraw();
    }
  };
}

function Receptionist({ bridge }) {
  const { scene: asset } = useGLTF(modelUrl, decoderUrl, false);
  const character = useMemo(() => prepareCharacter(asset), [asset]);
  const desk = useMemo(() => {
    const group = new Group();
    const key = lightDesk(group);
    group.add(character.figure);
    return { group, key };
  }, [character]);
  const audio = useMemo(() => new Audio(), []);
  const tick = useMemo(() => animateCharacter(character, bridge, desk.key, audio), [character, bridge, desk, audio]);
  useLayoutEffect(() => {
    audio.preload = "auto";
    audio.src = speechUrl;
    bridge.scene.add(desk.group);
    bridge.desk = desk;
    bridge.redraw();
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      bridge.desk = undefined;
      bridge.scene.remove(desk.group);
      desk.key.shadow.dispose();
      for (const material of character.materials.values()) material.dispose();
    };
  }, [bridge, desk, character, audio]);
  useFrame((_, delta) => {
    if (bridge.frame) tick(delta);
  }, 1);
  return null;
}

class CharacterError extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.warn("Could not load the rigged receptionist.", error); }
  render() { return this.state.failed ? null : this.props.children; }
}

export async function mountReceptionist(scene, redraw) {
  const bridge = { scene, redraw, lastShadow: -Infinity };
  // Only the receptionist uses Fiber. The tour owns the canvas, renderer,
  // camera events and draw loop. This adapter schedules hooks without a second GL context.
  const root = createRoot(document.createElement("canvas"));
  await root.configure({
    gl: { render() {}, setSize() {}, setPixelRatio() {} },
    size: { width: 1, height: 1, top: 0, left: 0 },
    frameloop: "never",
    dpr: 1,
    onCreated: (state) => { bridge.advance = state.advance; },
  });
  root.render(<CharacterError><Suspense fallback={null}><Receptionist bridge={bridge} /></Suspense></CharacterError>);
  return {
    get ready() { return !!bridge.desk; },
    update(camera, inReception, active, milliseconds, reducedMotion) {
      if (!bridge.desk) return;
      const time = milliseconds / 1000;
      bridge.desk.group.visible = inReception;
      bridge.frame = { camera, inReception, active, time, reducedMotion };
      bridge.advance(time, false);
    },
    dispose() { root.unmount(); },
  };
}
