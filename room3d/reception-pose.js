import { Quaternion, Vector3 } from "three";

export function findScanBones(asset) {
  const bones = new Map();
  asset.traverse((object) => {
    if (object.isBone) bones.set(object.name.replace(/^rig:?/, "").toLowerCase(), object);
  });
  return bones;
}

export function poseAtCounter(bones) {
  const origin = new Vector3();
  const restDirection = new Vector3();
  const direction = new Vector3();
  const parentRotation = new Quaternion();
  const boneRotation = new Quaternion();
  const turn = new Quaternion();
  function aim(name, next, target) {
    const bone = bones.get(name);
    const end = bones.get(next);
    if (!bone || !end) return;
    bone.getWorldPosition(origin);
    end.getWorldPosition(restDirection).sub(origin).normalize();
    direction.set(...target).normalize();
    turn.setFromUnitVectors(restDirection, direction);
    bone.getWorldQuaternion(boneRotation);
    bone.parent.getWorldQuaternion(parentRotation).invert();
    bone.quaternion.copy(parentRotation).multiply(turn).multiply(boneRotation);
    bone.updateWorldMatrix(false, true);
  }

  // Lower the shoulders and bring the forearms towards the counter.
  for (const [side, sign, depth] of [["left", 1, .62], ["right", -1, .68]]) {
    aim(side + "arm", side + "forearm", [sign * .12, -.97, .19]);
    aim(side + "forearm", side + "hand", [-sign * .52, -.54, depth]);
    aim(side + "hand", side + "handmiddle1", [-sign * .69, -.47, .44]);
    for (const finger of ["index", "middle", "ring", "pinky"]) {
      aim(side + "hand" + finger + "1", side + "hand" + finger + "2", [-sign * .65, -.60, .25]);
    }
  }
}
