import { RectAreaLight, SpotLight } from "three";

export function installAreaLight(scene, origin, aim, size, color, intensity) {
  const light = new RectAreaLight(color, intensity, ...size);
  light.position.set(...origin);
  light.lookAt(...aim);
  light.rotateY(Math.PI); // RectAreaLight emits from its local -Z face.
  scene.add(light);
}

export function installShadowLight(scene, { color, intensity, origin, aim, angle, distance = 18, mapSize = 1024 }) {
  const light = new SpotLight(color, intensity, distance, angle, 0.72, 2);
  light.position.set(...origin);
  light.target.position.set(...aim);
  light.castShadow = true;
  light.shadow.mapSize.set(mapSize, mapSize);
  light.shadow.camera.near = 0.25;
  light.shadow.camera.far = distance;
  light.shadow.bias = -0.00035;
  light.shadow.normalBias = 0.007;
  light.shadow.radius = mapSize / 320;
  light.shadow.autoUpdate = false;
  light.shadow.needsUpdate = true;
  scene.add(light, light.target);
  return light;
}
