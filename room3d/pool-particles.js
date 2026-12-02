import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Points, ShaderMaterial } from "three";

export function makePoolParticles(scene, basin) {
  const particles = Array.from({ length: 52 }, () => ({ end: 0 }));
  const geometry = new BufferGeometry();
  const slots = {};
  for (const [name, width] of [["position", 3], ["effect", 3]]) {
    const data = new Float32Array(particles.length * width);
    slots[name] = new BufferAttribute(data, width).setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, slots[name]);
  }
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec3 effect;
      varying vec3 style;
      void main() {
        style = effect;
        vec4 view = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(effect.x / max(.22, -view.z), 1., 28.);
      }
    `,
    fragmentShader: `
      varying vec3 style;
      void main() {
        vec2 p = gl_PointCoord - .5;
        float rim = length(p);
        float edge = 1. - smoothstep(.43, .50, rim);
        float highlight = exp(-27. * length(p - vec2(-.19, -.20)));
        float ring = smoothstep(.25, .43, rim) * .65 + highlight * 2.5;
        float opacity = mix(ring + .055, .72 + highlight, style.z);
        gl_FragColor = vec4(mix(vec3(.56, .87, .95), vec3(.86, .94, .98), style.z), style.y * edge * opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  points.renderOrder = 2;
  scene.add(points);
  let next = 0;
  let nextBreath = 0;

  const inBasin = (value, center, span) => Math.max(center - span / 2 + .14, Math.min(value, center + span / 2 - .14));
  const jitter = (span) => (Math.random() - .5) * span;
  function emit(time, swimmer, yaw, splash) {
    const x = inBasin(swimmer.x - Math.sin(yaw) * .75, basin.x, basin.width);
    const z = inBasin(swimmer.z - Math.cos(yaw) * .75, basin.z, basin.depth);
    const count = splash ? 20 : 5;
    for (let i = 0; i < count; i += 1) {
      const life = splash ? .55 + Math.random() * .25 : 1 + Math.random() * .5;
      Object.assign(particles[next], {
        x: x + jitter(.28), y: splash ? basin.waterY + .015 : swimmer.y - .13 + jitter(.09), z: z + jitter(.22),
        vx: jitter(splash ? 2.1 : .24), vy: splash ? 1.25 + Math.random() * 1.35 : .33 + Math.random() * .21,
        vz: jitter(splash ? 2.1 : .24), start: time, end: time + life, splash,
        size: (splash ? 4 : 5) + Math.random() * 8
      });
      next = (next + 1) % particles.length;
    }
  }

  return (time, swimmer, yaw, surfaced) => {
    if (!swimmer) {
      points.visible = false;
      nextBreath = 0;
      for (const particle of particles) particle.end = 0;
      return;
    }
    if (surfaced) emit(time, swimmer, yaw, true);
    if (swimmer.y < basin.waterY - .18 && time >= nextBreath) {
      emit(time, swimmer, yaw, false);
      nextBreath = time + .48;
    }
    let count = 0;
    for (const particle of particles) {
      if (time >= particle.end) continue;
      const t = time - particle.start;
      const y = particle.y + t * particle.vy - (particle.splash ? 4.9 * t * t : 0);
      if (particle.splash ? y < basin.waterY : y >= basin.waterY) continue;
      const x = inBasin(particle.x + particle.vx * t, basin.x, basin.width);
      const z = inBasin(particle.z + particle.vz * t, basin.z, basin.depth);
      slots.position.setXYZ(count, x, y, z);
      const fade = Math.min(1, (particle.end - time) * 5);
      slots.effect.setXYZ(count, particle.size, fade * (particle.splash ? .7 : .88), Number(particle.splash));
      count += 1;
    }
    geometry.setDrawRange(0, count);
    points.visible = count > 0;
    if (points.visible) {
      slots.position.needsUpdate = true;
      slots.effect.needsUpdate = true;
    }
  };
}
