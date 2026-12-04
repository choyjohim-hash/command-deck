import { DodecahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry } from "three";
import { reception } from "./reception.js";

export const workshopEntrance = {
  threshold: reception.end,
  center: reception.center,
  halfWidth: 4.46,
  end: reception.end - 8.4,
  doorHalfWidth: 2.25,
  entry: { x: reception.center, y: 1.72, z: reception.end - 4.15, yaw: 0 },
};

const forecourtBench = { x: workshopEntrance.center + 3.25, z: workshopEntrance.threshold - 3.58, width: .74, depth: 1.95 };
const forecourtPlanter = { x: workshopEntrance.center + 3.22, z: workshopEntrance.threshold - 5.45, width: .91, depth: .96 };
export const forecourtFurniture = [forecourtBench, forecourtPlanter];

export function workshopMasonry(pbr) {
  return pbr("concrete", { color: 0xaaa49a, repeats: [2, 1.4], relief: .16, roughnessRange: [.56, .77] });
}

export function buildWorkshopEntrance({ scene, box, lamp, pbr, texture }) {
  const { threshold, center, end, halfWidth } = workshopEntrance;
  const depth = threshold - end;
  const mid = (threshold + end) / 2;
  const pavers = pbr("concrete", { color: 0x777c82, repeats: [2.8, 3.8], relief: .24, roughnessRange: [.68, .84] });
  const masonry = workshopMasonry(pbr);
  const steel = new MeshStandardMaterial({ color: 0x333a3d, metalness: .62, roughness: .49 });
  const opal = new MeshBasicMaterial({ color: 0xffcf93, toneMapped: false });
  const joint = new MeshBasicMaterial({ color: 0x333f49 });
  box(halfWidth * 2, .18, depth + .08, center, -.09, mid, pavers);
  for (let offset = -3.84; offset <= 3.85; offset += 1.28) {
    box(.012, .003, depth, center + offset, .002, mid, joint);
  }
  for (let z = end + .96; z < threshold; z += .96) {
    box(halfWidth * 2, .003, .012, center, .002, z, joint);
  }
  box(halfWidth * 2.14, .51, .28, center, .255, end, masonry, scene, .04);
  box(halfWidth * 2.14, .065, .35, center, .546, end, steel, scene, .014);
  for (const side of [-1, 1]) {
    const x = center + side * halfWidth;
    box(.23, .51, depth, x, .255, mid, masonry, scene, .03);
    box(.32, .065, depth + .1, x, .546, mid, steel, scene, .012);
    box(.034, .027, depth - .5, x - side * .14, .304, mid, opal);
    box(2.70, 4.30, .48, center + side * 3.94, 2.15, threshold - .14, masonry, scene, .012);
    box(.32, 3.89, .33, x - side * .23, 1.94, threshold - 2.44, steel, scene, .025);
  }
  box(9.4, .27, 2.75, center, 4.04, threshold - 1.24, steel, scene, .04);
  box(5.05, .86, .24, center, 3.77, threshold - .078, steel);
  for (const x of [center - 2.97, center + 2.97]) {
    box(1.12, .024, .09, x, 3.89, threshold - 1.53, opal, scene, .009);
    lamp(0xffd5a0, 35, x, 3.74, threshold - 1.85, 7.25);
  }
  lamp(0xa2c1e8, 70, center, 4.4, end + 1.7, 11);
  const benchWood = pbr("walnut", { color: 0x9f7b55, repeats: [1, 3], relief: .25, roughness: .73 });
  const { x: seatX, z: seatZ, depth: seatLength } = forecourtBench;
  for (const z of [seatZ - .75, seatZ + .75]) {
    box(.046, .43, .051, seatX - .246, .215, z, steel, scene, .011).castShadow = true;
    box(.051, .83, .055, seatX + .26, .415, z, steel, scene, .010).castShadow = true;
    box(.52, .036, .056, seatX, .406, z, steel, scene, .008);
  }
  for (let slat = 0; slat < 5; slat++) {
    box(.091, .043, seatLength, seatX - .223 + slat * .107, .455, seatZ, benchWood, scene, .008).receiveShadow = true;
  }
  for (const y of [.60, .71, .82]) {
    box(.048, .084, seatLength, seatX + .252, y, seatZ, benchWood, scene, .009).castShadow = true;
  }
  const { x: potX, z: potZ, width: potWidth, depth: potDepth } = forecourtPlanter;
  box(potWidth, .51, potDepth, potX, .255, potZ, masonry, scene, .032).castShadow = true;
  box(potWidth - .09, .027, potDepth - .09, potX, .515, potZ, joint, scene, .01);
  const leaves = [0x536b3c, 0x344f31, 0x688052].map((color) =>
    new MeshStandardMaterial({ color, roughness: .89 }));
  const foliageShape = new DodecahedronGeometry(1);
  const leafPose = new Object3D();
  for (const [shade, material] of leaves.entries()) {
    const branches = new InstancedMesh(foliageShape, material, 32);
    for (let index = 0; index < branches.count; index++) {
      const angle = (index * 3 + shade) * 2.4;
      const fraction = index / (branches.count - 1);
      const radius = (.13 + (index % 4) * .055) * (1 - .72 * fraction);
      leafPose.position.set(potX + Math.cos(angle) * radius, .57 + fraction * .48, potZ + Math.sin(angle) * radius);
      leafPose.scale.set(.060 + (index % 3) * .013, .13, .027);
      leafPose.rotation.set(.9 * Math.cos(angle), angle, .9 * Math.sin(angle));
      leafPose.updateMatrix();
      branches.setMatrixAt(index, leafPose.matrix);
    }
    scene.add(branches);
  }
  const plaque = new Mesh(new PlaneGeometry(4.9, .55), new MeshBasicMaterial({
    map: texture(980, 110, (ctx, w, h) => {
      ctx.fillStyle = "#252b2b";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e8d7b7";
      ctx.font = "600 49px sans-serif";
      ctx.letterSpacing = "8px";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("COMMAND DECK WORKSHOP", w / 2, h / 2);
    }), toneMapped: false,
  }));
  plaque.position.set(center, 3.78, threshold - .207);
  plaque.rotation.y = Math.PI;
  scene.add(plaque);
}
