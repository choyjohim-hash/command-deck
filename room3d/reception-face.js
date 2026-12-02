import { MathUtils } from "three";

// Landmarks are in the receptionist mesh's local rest pose, in metres.
const eyeCentres = [[-.004, 1.427], [.051, 1.421]];
const lipCentreX = .018;
const lipWidth = .028;
const lipLine = (x) => 1.3635 - .14 * (x - lipCentreX);

const falloff = (distance, inner, outer) =>
  1 - MathUtils.smoothstep(Math.abs(distance), inner, outer);

export function shapeFace(point, part) {
  if (part === "eyes") {
    point.z += .0010;
    return;
  }
  if (point.z < .082 || (part !== "skin" && part !== "eyelashes02")) return;
  const { x, y } = point;
  for (const [cx, cy] of eyeCentres) {
    const dx = x - cx;
    const dy = y - (cy - .08 * dx);
    const eyelid = falloff(dx, .009, .023) * falloff(dy, .004, .020);
    const side = MathUtils.clamp(dy / .0025, -1, 1);
    // Lift the upper lid more than the lower lid, tapering into the corners.
    point.y += side * eyelid * (side > 0 ? .0032 : .0014);
    point.x += dx * .075 * eyelid;
  }
  if (part !== "skin") return;
  const dx = x - lipCentreX;
  const dy = y - lipLine(x);
  const lip = falloff(dx, .021, .044) * falloff(dy, .004, .022)
    * MathUtils.smoothstep(point.z, .107, .126);
  // The reference has a wider, softly upturned lip line and a defined centre.
  point.x += dx * .115 * lip;
  point.y += lip * (.0026 * MathUtils.smoothstep(Math.abs(dx), .009, .027)
    + .0011 * Math.sign(dy) * falloff(dx, .006, .022));
  point.z += .0013 * lip * falloff(dx, .011, .025);
}

export function mouthWeights({ x, y, z }, part, u, v) {
  if ((part !== "skin" && part !== "teeth_base") || z < .080) return null;
  const dx = x - lipCentreX;
  const dy = y - lipLine(x);
  if (Math.abs(dx) > .047 || dy < -.046 || dy > .019) return null;
  const lip = falloff(dx, .014, lipWidth + .007) * falloff(dy, .006, .019)
    * MathUtils.smoothstep(z, .089, .117);
  const lowerFace = falloff(dx, .019, .047) * falloff(dy, .020, .046)
    * (1 - MathUtils.smoothstep(dy, -.011, -.002));
  // The closed upper and lower lips overlap in world Y. The face atlas
  // separates their two surfaces, so use its seam to identify each lip.
  const onFace = part === "skin" && v > .44 && v < .59;
  const cavity = part === "skin" && v > .91 && u > .75 ? lip : 0;
  const lowerLip = onFace
    ? MathUtils.smoothstep(u, .905, .911)
    : 1 - MathUtils.smoothstep(dy, -.00075, .00075);
  return {
    // Lower lip and chin do most of the opening while the upper lip lifts.
    open: lip * (.0021 - .0118 * lowerLip) - .003 * lowerFace,
    retract: -.0028 * lowerFace - .017 * cavity,
    spread: dx * .23 * lip,
    round: .0046 * lip,
    cavity,
  };
}

// Mouth opening and width for the syllables of “Welcome to Command Deck.”
// Negative width rounds the lips. The closed frames follow the M and D sounds.
const speechShapes = [
  [0, 0, 0], [.06, .24, -.78], [.17, .85, .68], [.29, .48, .30],
  [.39, .32, -.42], [.48, .02, -.05], [.56, .14, -.18], [.66, .46, -.95],
  [.79, .12, -.24], [.86, .42, -.58], [.99, .02, 0],
  [1.10, .98, .58], [1.22, .55, .29], [1.34, .09, .06],
  [1.47, .70, .78], [1.58, .29, .32], [1.72, 0, 0],
];

export function speechPose(seconds) {
  for (let i = 1; i < speechShapes.length; i++) {
    const [end, open, width] = speechShapes[i];
    if (seconds >= end) continue;
    const [start, previousOpen, previousWidth] = speechShapes[i - 1];
    const blend = MathUtils.smoothstep(seconds, start, end);
    return [MathUtils.lerp(previousOpen, open, blend), MathUtils.lerp(previousWidth, width, blend)];
  }
  return [0, 0];
}
