import { BackSide, Mesh, MeshBasicMaterial, SphereGeometry } from "three";

export function buildWorkshopCampus(photograph) {
  // Dylan Sisson's CC0 photograph of the Pixar Animation Studios campus.
  // Both outdoor areas look into the same fixed 360-degree panorama.
  const panorama = photograph("modern-workshop-campus.webp");
  // The panorama is viewed from inside the sphere. Keep photographed text legible.
  panorama.repeat.x = -1;
  panorama.offset.x = 1;
  const material = new MeshBasicMaterial({
    map: panorama,
    side: BackSide,
    fog: false,
    toneMapped: false,
    depthWrite: false,
  });
  const sky = new Mesh(new SphereGeometry(62, 96, 48), material);
  sky.position.set(-10, .7, -14);
  sky.rotation.y = Math.PI * .80;
  sky.renderOrder = -100;
  sky.userData.outdoorSky = true;
  return sky;
}
