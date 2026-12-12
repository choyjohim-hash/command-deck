import { LinearMipmapLinearFilter, Matrix4, PlaneGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { listeningRoom } from "./listening-room.js";
import { plantWindow } from "./space.js";
import { trophyRoom } from "./trophy-room.js";
import { reception } from "./reception.js";

const reflectionShader = {
  uniforms: {
    ...Reflector.ReflectorShader.uniforms,
    windowPane: { value: false },
    pixelAspect: { value: 1 }
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 reflectionUV;
    varying vec3 surfacePosition;
    varying vec3 surfaceNormal;
    void main() {
      reflectionUV = textureMatrix * vec4(position, 1.0);
      surfacePosition = (modelMatrix * vec4(position, 1.0)).xyz;
      surfaceNormal = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform bool windowPane;
    uniform float pixelAspect;
    varying vec4 reflectionUV;
    varying vec3 surfacePosition;
    varying vec3 surfaceNormal;
    void main() {
      vec2 uv = reflectionUV.xy / reflectionUV.w;
      float facing = clamp(dot(normalize(cameraPosition - surfacePosition), surfaceNormal), 0.0, 1.0);
      float fresnel = 0.04 + 0.96 * pow(1.0 - facing, 5.0);
      float lounge = step(${listeningRoom.threshold.toFixed(2)}, surfacePosition.z);
      float gallery = step(${trophyRoom.threshold.toFixed(2)}, surfacePosition.x);
      float lobby = step(surfacePosition.z, ${reception.threshold.toFixed(2)});
      // Prefilter the reflection once per capture. Stretch floor highlights
      // along the view direction without repeating distinct ghost images.
      float wear = sin(surfacePosition.x*4.7+surfacePosition.z*.69)
                 * sin(surfacePosition.z*3.21-surfacePosition.x*.27);
      float lod = windowPane ? .38 : 1.38+.52*max(lounge,gallery)+.19*wear+.62*facing;
      vec2 slope = normalize(uv-vec2(.5,1.28));
      vec2 tap = slope*vec2(pixelAspect,1.)*(windowPane?.00065:.0065);
      vec3 reflected = textureLod(tDiffuse,uv,lod).rgb*.5
                     + textureLod(tDiffuse,uv+tap,lod).rgb*.25
                     + textureLod(tDiffuse,uv-tap,lod).rgb*.25;
      float strength = windowPane ? min(fresnel * 1.3, 0.42)
        : mix(mix(0.69, 0.40, max(lounge, gallery)), 0.55, lobby) * (0.043 + 0.32 * fresnel);
      gl_FragColor = vec4(reflected, strength);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
};

export function makePlanarReflections(scene, camera) {
  // The interior floors share a reflection plane, with rugs occluding it.
  const receivers = [
    new PlaneGeometry(15.56, 18.21),
    new PlaneGeometry(7.44,8.69).translate(3.64,13.67,0),
    new PlaneGeometry(11.70, 9.02).translate(0, -13.66, 0),
    new PlaneGeometry(8.87, 9.21).translate(trophyRoom.threshold + 4.45, -trophyRoom.center, 0),
    new PlaneGeometry(reception.halfWidth * 2 - 0.16, reception.threshold - reception.end - 0.12)
      .translate(reception.center, -(reception.threshold + reception.end) / 2, 0)
  ];
  const floor = new Reflector(mergeGeometries(receivers), {
    textureWidth: 512, textureHeight: 288, multisample: 0, clipBias: 0.002, shader: reflectionShader
  });
  receivers.forEach((geometry) => geometry.dispose());
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.003;
  const window = new Reflector(new PlaneGeometry(plantWindow.width, plantWindow.height), {
    textureWidth: 768, textureHeight: 432, multisample: 0, clipBias: 0.001, shader: reflectionShader
  });
  window.rotation.y = -Math.PI / 2;
  window.position.set(plantWindow.x, plantWindow.y, plantWindow.z);
  window.material.uniforms.windowPane.value = true;

  const surfaces = [floor, window];
  for (const [i, surface] of surfaces.entries()) {
    const reflection = surface.getRenderTarget().texture;
    reflection.generateMipmaps = true;
    reflection.minFilter = LinearMipmapLinearFilter;
    surface.material.transparent = true;
    surface.material.depthWrite = false;
    surface.renderOrder = i + 1;
    const other = surfaces[1 - i];
    const capture = surface.onBeforeRender;
    const lastView = new Matrix4();
    let expires = 0;
    surface.userData.invalidate = () => { expires = 0; };
    surface.onBeforeRender = function (renderer, world, viewpoint) {
      if (viewpoint !== camera) return;
      const now=performance.now();
      // At rest the reflected displays change more slowly than the main displays.
      if (now < expires && lastView.equals(camera.matrixWorld)) return;
      // A projective floor can reuse a recent capture during small camera moves.
      if (typeof CINEMA !== 'undefined' && CINEMA && i===0 && now < expires-902 &&
          lastView.elements[8]*camera.matrixWorld.elements[8]+lastView.elements[9]*camera.matrixWorld.elements[9]+
          lastView.elements[10]*camera.matrixWorld.elements[10]>.995) return;
      lastView.copy(camera.matrixWorld);
      expires = now + 1000;
      const otherVisible = other.visible;
      other.visible = false;
      try {
        capture.call(this, renderer, world, viewpoint);
      } finally {
        this.visible = true;
        other.visible = otherVisible;
      }
    };
    scene.add(surface);
  }

  return {
    resize(width, height) {
      for (const [i, surface] of surfaces.entries()) {
        const scale = Math.min(i ? 0.65 : 0.45, (i ? 832 : 576) / Math.max(width, height));
        surface.userData.invalidate();
        surface.getRenderTarget().setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
        surface.material.uniforms.pixelAspect.value = height / Math.max(1, width);
      }
    },
    update(enabled, room, moving=false) {
      if(!enabled)for(const surface of surfaces)surface.userData.invalidate();
      floor.visible = enabled;
      window.visible = enabled && !moving && room === "deck" && camera.position.x < plantWindow.x;
    },
    dispose() {
      for (const surface of surfaces) {
        scene.remove(surface);
        surface.geometry.dispose();
        surface.dispose();
      }
    }
  };
}
