import { DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";

const radius = 9;
const tilePitch = 1.47;
const screenHeight = .88;

function curvedPlane(width, height, segments) {
  const geometry = new PlaneGeometry(width, height, segments, 1);
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const angle = positions.getX(i) / radius;
    positions.setX(i, Math.sin(angle) * radius);
    positions.setZ(i, (1 - Math.cos(angle)) * radius);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function buildCurvedDisplay({ scene, box, black, rib, stations, screenTexture }) {
  const bank = new Group();
  bank.position.set(6.08, 1.62, -4.54);
  bank.rotation.set(-.13, -Math.PI / 2, 0, "YXZ");
  scene.add(bank);

  const width = tilePitch * stations.length;
  const lip = new MeshBasicMaterial({ color: 0x39474b });
  const shell = black.clone();
  shell.side = DoubleSide;
  for (const [extraWidth, height, setback, material] of [
    [.12, 1.07, -.064, shell],
    [.025, 1.00, -.029, rib],
    [0, .95, -.018, lip],
  ]) {
    const bezel = new Mesh(curvedPlane(width + extraWidth, height, 48), material);
    bezel.position.z = setback;
    bank.add(bezel);
  }
  for (const z of [-7.18, -4.54, -1.9]) {
    box(.29, .04, .42, 6.06, 1.093, z, black, scene, .02);
    box(.14, .34, .16, 6.11, 1.25, z, rib, scene, .014);
  }
  const displayGeometry = curvedPlane(tilePitch - .025, screenHeight, 12);
  return stations.map((station, i) => {
    const angle = (i - (stations.length - 1) / 2) * tilePitch / radius;
    const tile = new Group();
    tile.position.set(radius * Math.sin(angle), 0, radius * (1 - Math.cos(angle)));
    tile.rotation.y = -angle;
    bank.add(tile);

    const frame = new MeshBasicMaterial({ color: 0x29423f });
    const border = new Mesh(curvedPlane(tilePitch - .009, .925, 12), frame);
    border.position.z = -.005;
    tile.add(border);
    const display = new Mesh(displayGeometry, new MeshBasicMaterial({
      map: screenTexture(station), toneMapped: false,
    }));
    display.userData.station = { ...station, w: tilePitch - .026, h: screenHeight, hologram: true };
    display.userData.frame = frame;
    tile.add(display);
    return display;
  });
}
