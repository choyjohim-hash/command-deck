import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { HalfFloatType, Vector2, WebGLRenderTarget } from "three";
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

export function makeArchitecturalRenderer(renderer, scene, camera, mobile) {
  const direct = () => renderer.render(scene, camera);
  if (mobile || !renderer.extensions.has("EXT_color_buffer_float")) {
    return { render: direct, resize() {}, dispose() {} };
  }
  const target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    samples: Math.min(renderer.capabilities.maxSamples, 2)
  });
  const composer = new EffectComposer(renderer, target);
  const beauty = new RenderPass(scene, camera);
  const ambient = new OpaqueAmbientOcclusion(scene, camera, 256, 144);
  // Only light above display white contributes to lens scatter.
  const scatter = new UnrealBloomPass(new Vector2(128,72),.105,.26,1.32);
  const output = new OutputPass();
  const reflections = makePlanarReflections(scene, camera);
  ambient.blendIntensity = 0.39;
  ambient.updateGtaoMaterial({ radius: 0.30, thickness: 0.31, distanceFallOff: 0.85, samples: 16 });
  ambient.updatePdMaterial({ radius: 5, rings: 2, samples: 12 });
  composer.addPass(beauty);
  composer.addPass(ambient);
  composer.addPass(scatter);
  composer.addPass(output);
  let available = true;

  let pixelRatio = renderer.getPixelRatio();

  return {
    resize(width, height, ratio) {
      if (ratio !== pixelRatio) {
        pixelRatio = ratio;
        composer.setPixelRatio(ratio);
      }
      composer.setSize(width, height);
      const scale = Math.min(0.82, 1050 / Math.max(width, height));
      ambient.setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
      const ratioFX = Math.min(1, 1140/Math.max(width,height));
      scatter.setSize(Math.max(64,Math.round(width*ratioFX)),Math.max(64,Math.round(height*ratioFX)));
      reflections.resize(width, height);
    },
    render(moving, room, transitioning) {
      if (!available) {
        direct();
        return;
      }
      if (transitioning || moving || room === "outside" || room === "pool") {
        const reflectMoving = typeof CINEMA !== 'undefined' && CINEMA && !transitioning && moving &&
          room!=="outside" && room!=="pool" && room!=="plant";
        reflections.update(reflectMoving,room,true);
        direct();
        return;
      }
      ambient.enabled = true;
      reflections.update(room !== "plant",room);
      try {
        composer.render(0);
      } catch (error) {
        ambient._restoreVisibility();
        renderer.setRenderTarget(null);
        available = false;
        reflections.update(false);
        console.warn("Using standard 3D rendering after a post-processing error.", error);
        direct();
      }
    },
    dispose() {
      composer.dispose();
      ambient.dispose();
      scatter.dispose();
      output.dispose();
      reflections.dispose();
    }
  };
}
