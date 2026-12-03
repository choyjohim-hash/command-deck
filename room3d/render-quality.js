import { HalfFloatType, WebGLRenderTarget } from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { makePlanarReflections } from "./planar-reflections.js";

class OpaqueAmbientOcclusion extends GTAOPass {
  _overrideVisibility() {
    super._overrideVisibility();
    // Glass and invisible picking volumes must not contribute to the opaque depth buffer.
    this.scene.traverse((object) => {
      if (!object.isMesh || !object.visible) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      if (object.userData.outdoorSky || materials.every((material) => material.transparent || !material.visible)) {
        object.visible = false;
        this._visibilityCache.push(object);
      }
    });
  }
}

export function makeArchitecturalRenderer(renderer, scene, camera) {
  const direct = () => renderer.render(scene, camera);
  if (!renderer.extensions.has("EXT_color_buffer_float")) {
    return { render: direct, resize() {}, dispose() {} };
  }
  const target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    samples: Math.min(renderer.capabilities.maxSamples, 2)
  });
  const composer = new EffectComposer(renderer, target);
  const beauty = new RenderPass(scene, camera);
  const ambient = new OpaqueAmbientOcclusion(scene, camera, 256, 144);
  const output = new OutputPass();
  const reflections = makePlanarReflections(scene, camera);
  ambient.blendIntensity = 0.53;
  ambient.updateGtaoMaterial({ radius: 0.30, thickness: 0.31, distanceFallOff: 0.85, samples: 16 });
  ambient.updatePdMaterial({ radius: 5, rings: 2, samples: 12 });
  composer.addPass(beauty);
  composer.addPass(ambient);
  composer.addPass(output);
  let available = true;
  let slowFrames = 0;
  let pixelRatio = renderer.getPixelRatio();

  return {
    resize(width, height, ratio) {
      if (ratio !== pixelRatio) {
        pixelRatio = ratio;
        composer.setPixelRatio(ratio);
      }
      composer.setSize(width, height);
      const scale = Math.min(0.74, 720 / Math.max(width, height));
      ambient.setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
      reflections.resize(width, height);
    },
    render(moving, frameTime, inReception, transitioning) {
      if (!available) {
        direct();
        return;
      }
      if (inReception) {
        reflections.update(false);
        direct();
        return;
      }
      if (!moving) slowFrames = 0;
      else if (frameTime > 0.034) slowFrames += 1;
      ambient.enabled = !transitioning && (!moving || slowFrames < 3);
      reflections.update(ambient.enabled);
      try {
        composer.render(0);
      } catch (error) {
        available = false;
        reflections.update(false);
        console.warn("Using standard 3D rendering after a post-processing error.", error);
        direct();
      }
    },
    dispose() {
      composer.dispose();
      ambient.dispose();
      output.dispose();
      reflections.dispose();
    }
  };
}
