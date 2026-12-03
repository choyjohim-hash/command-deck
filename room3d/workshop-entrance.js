import { Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from "three";
import { reception } from "./reception.js";

export const workshopEntrance = {
  threshold: reception.end,
  center: reception.center,
  halfWidth: 4.46,
  end: reception.end - 8.4,
  doorHalfWidth: 2.25,
  entry: { x: reception.center, y: 1.72, z: reception.end - 4.15, yaw: 0 },
};

export function buildWorkshopEntrance({ scene, box, lamp, pbr, texture, photograph }) {
  const { threshold, center, end, halfWidth } = workshopEntrance;
  const depth = threshold - end;
  const mid = (threshold + end) / 2;
  const pavers = pbr("concrete", { color: 0x777c82, repeats: [2.8, 3.8], relief: .24, roughnessRange: [.68, .84] });
  const masonry = pbr("concrete", { color: 0xaaa49a, repeats: [2, 1.4], relief: .16, roughnessRange: [.56, .77] });
  const steel = new MeshStandardMaterial({ color: 0x333a3d, metalness: .62, roughness: .49 });
  const opal = new MeshBasicMaterial({ color: 0xffcf93, toneMapped: false });
  const joint = new MeshBasicMaterial({ color: 0x333f49 });
  const landscape = photograph(new URL("workshop-approach.webp", document.baseURI).href);
  const backdrop = new Mesh(new PlaneGeometry(44, 24.75), new MeshBasicMaterial({ map: landscape, fog: false, toneMapped: false }));
  backdrop.position.set(center, 2.30, end - 10.3);
  scene.add(backdrop);

  box(halfWidth * 2, .18, depth + .08, center, -.09, mid, pavers);
  box(33, .20, 11, center, -.28, end - 5.48, pavers);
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
    box(2.0, 4.30, .31, center + side * 3.60, 2.15, threshold + .025, masonry, scene, .012);
    box(.32, 3.89, .33, x - side * .23, 1.94, threshold - 2.44, steel, scene, .025);
  }
  box(9.4, .27, 2.75, center, 4.04, threshold - 1.24, steel, scene, .04);
  box(5.05, .86, .24, center, 3.77, threshold - .078, steel);
  for (const x of [center - 2.97, center + 2.97]) {
    box(1.12, .024, .09, x, 3.89, threshold - 1.53, opal, scene, .009);
    lamp(0xffd5a0, 35, x, 3.74, threshold - 1.85, 7.25);
  }
  lamp(0x9ebce0, 34, center, 4.2, end + 1.18, 9.0);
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
