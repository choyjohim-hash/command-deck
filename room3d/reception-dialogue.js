import { MathUtils } from "three";

export const greeting = "Welcome to Command Deck.";

// Cue boundaries measured on the bundled greeting recording.
const cues = [
  [0, "X"], [.03, "F"], [.16, "C"], [.37, "A"], [.45, "F"], [.61, "C"],
  [.75, "A"], [.83, "D"], [1.01, "B"], [1.15, "C"], [1.36, "B"], [1.57, "X"],
];
const shapes = {
  X: {},
  A: { mouthClose: .30, mouthPucker: .16 },
  B: { jawOpen: .15, mouthStretchLeft: .10, mouthStretchRight: .10 },
  C: { jawOpen: .32, mouthStretchLeft: .33, mouthStretchRight: .33 },
  D: { jawOpen: .67, mouthUpperUpLeft: .12, mouthUpperUpRight: .12 },
  F: { jawOpen: .18, mouthFunnel: .45, mouthPucker: .38 },
};
export const speechTargets = [...new Set(Object.values(shapes).flatMap(Object.keys))];

export function greetingPose(time) {
  let index = 0;
  while (index + 1 < cues.length && cues[index + 1][0] <= time) index++;
  const [start, current] = cues[index];
  const previous = cues[Math.max(0, index - 1)][1];
  const blend = MathUtils.smoothstep(time, start, start + .044);
  return speechTargets.map((name) => MathUtils.lerp(shapes[previous][name] ?? 0, shapes[current][name] ?? 0, blend));
}
