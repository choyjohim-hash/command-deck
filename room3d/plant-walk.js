import { Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight } from "three";

export const plantWalk = {
  threshold: 1.05, center: 13.8, doorHalfWidth: 1.04,
  entry: { x: 13.8, y: 1.72, z: -.98, yaw: 0 },
};

const landing = { left: 13.05, right: 14.55, north: -5.74, south: plantWalk.threshold };
const crossover = { left: 7.97, right: landing.left, north: landing.north, south: -4.16 };
const columnWalk = { left: crossover.left, right: 9.49, north: -13.18, south: crossover.north };
const walkSections = [landing, crossover, columnWalk];

export function isPlantWalkable(x, z) {
  if (z >= plantWalk.threshold - .32) {
    return Math.abs(x - plantWalk.center) <= .46 && z <= plantWalk.threshold + .36;
  }
  const onDeck = (px, pz) => walkSections.some(({ left, right, north, south }) =>
    px >= left && px <= right && pz >= north && pz <= south);
  return [[0, 0], [-.28, 0], [.28, 0], [0, -.28], [0, .28]]
    .every(([dx, dz]) => onDeck(x + dx, z + dz));
}

export function buildPlantWalk({ plant, box, texture, steel }) {
  const walkway = steel.clone();
  walkway.color.setHex(0x7c8790);
  walkway.roughness = .76;
  const rail = new MeshStandardMaterial({ color: 0xac7b35, metalness: .38, roughness: .51 });
  const marking = new MeshBasicMaterial({ color: 0xd4ac55, toneMapped: false });
  const frame = new MeshStandardMaterial({ color: 0x364049, metalness: .42, roughness: .58 });
  const place = (w, h, d, x, y, z, surface) =>
    box(w, h, d, x, y, z - plant.position.z, surface, plant);

  // Raised inspection decks meet the gallery floor at the same level.
  for (const { left, right, north, south } of walkSections) {
    const x = (left + right) / 2;
    const z = (north + south) / 2;
    const w = right - left;
    const d = south - north;
    place(w, .16, d, x, -.083, z, walkway).receiveShadow = true;
    const vertical = d > w;
    const span = vertical ? d : w;
    for (let offset = .45; offset < span - .25; offset += .75) {
      const lineX = vertical ? x : left + offset;
      const lineZ = vertical ? north + offset : z;
      place(vertical ? .13 : .29, .004, vertical ? .29 : .13, lineX, .001, lineZ, marking);
    }
    for (let offset = .62; offset < span; offset += 2.35) {
      const supportX = vertical ? x : left + offset;
      const supportZ = vertical ? north + offset : z;
      place(.22, 1.66, .22, supportX, -.99, supportZ, frame);
      place(.48, .13, .48, supportX, -1.775, supportZ, steel);
    }
  }

  const outline = [
    [landing.left, landing.south], [landing.right, landing.south], [landing.right, landing.north],
    [columnWalk.right, columnWalk.south], [columnWalk.right, columnWalk.north],
    [columnWalk.left, columnWalk.north], [crossover.left, crossover.south], [landing.left, crossover.south],
  ];
  for (let index = 1; index <= outline.length; index++) {
    // The gallery threshold is the only open edge.
    if (index === 1) continue;
    const [ax, az] = outline[index - 1];
    const [bx, bz] = outline[index % outline.length];
    const length = Math.hypot(bx - ax, bz - az);
    const alongX = ax !== bx;
    for (const y of [.52, 1.04]) {
      place(alongX ? length : .045, .049, alongX ? .045 : length, (ax + bx) / 2, y, (az + bz) / 2, rail);
    }
    const intervals = Math.ceil(length / 1.32);
    for (let post = 0; post < intervals; post++) {
      const t = post / intervals;
      place(.055, 1.06, .055, ax + (bx - ax) * t, .53, az + (bz - az) * t, rail);
    }
  }
  place(.055, 1.06, .055, landing.left, .53, landing.south, rail);

  const markers = [
    { x: 13.13, z: -1.96, angle: Math.PI / 2, title: "01  SURGE VESSEL", subtitle: "T-101  /  LEVEL GAUGE" },
    { x: 11.1, z: -5.65, angle: 0, title: "02  PIPE RACK", subtitle: "PIPEWORK & SUPPORTS" },
    { x: 8.73, z: columnWalk.north - .08, angle: 0, title: "03  COLUMN BAY", subtitle: "LOOK RIGHT TO INSPECT", height: 1.68 },
  ];
  for (const { x, z, angle, title, subtitle, height = 1.42 } of markers) {
    place(.055, height - .96, .055, x, (height + .96) / 2, z, steel);
    if (z < columnWalk.north) place(.055, .06, .13, x, 1.05, z + .04, steel);
    const map = texture(480, 174, (ctx, w, h) => {
      ctx.fillStyle = "#18272c";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#f2d08a";
      ctx.fillRect(0, 0, 8, h);
      ctx.font = "bold 37px monospace";
      ctx.fillText(title, 26, 71, w - 48);
      ctx.font = "24px monospace";
      ctx.fillText(subtitle, 26, 127, w - 48);
    });
    const sign = new Mesh(new PlaneGeometry(.65, .237), new MeshBasicMaterial({ map, toneMapped: false }));
    sign.rotation.y = angle;
    sign.position.set(x + Math.sin(angle) * .04, height, z + Math.cos(angle) * .04 - plant.position.z);
    plant.add(sign);
    const light = new PointLight(0xffd6a0, 12, 3.2, 2);
    light.position.set(x, 1.90, z - plant.position.z);
    light.userData.plantWalkLight = true;
    plant.add(light);
  }
}
