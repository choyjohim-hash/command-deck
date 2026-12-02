import { Box3, Group, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const loader = new GLTFLoader();

export function installFurniture({ scene, file, placements, tint, redraw }) {
  loader.load(`models/${file}.glb`, ({ scene: asset }) => {
    const bounds = new Box3().setFromObject(asset);
    const center = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    asset.position.set(-center.x, -bounds.min.y, -center.z);
    asset.traverse((item) => {
      if (!item.isMesh) return;
      item.castShadow = true;
      item.receiveShadow = true;
      if (tint && item.material.name.startsWith("Textile |")) {
        item.material = item.material.clone();
        item.material.color.setHex(tint);
      }
    });
    for (const { x, z, yaw, width = size.x, height = size.y, depth = size.z } of placements) {
      const furniture = new Group();
      furniture.position.set(x, 0, z);
      furniture.rotation.y = yaw;
      furniture.scale.set(width / size.x, height / size.y, depth / size.z);
      furniture.add(asset.clone(true));
      scene.add(furniture);
    }
    scene.traverse((item) => {
      if (item.isLight && item.castShadow) item.shadow.needsUpdate = true;
    });
    redraw();
  }, undefined, (error) => console.warn(`Could not load furniture model ${file}.`, error));
}
