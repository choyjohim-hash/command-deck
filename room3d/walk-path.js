import { CurvePath, LineCurve3, QuadraticBezierCurve3, Vector3 } from "three";

export function findWalkPath(start, finish, walkable) {
  const clear = (from, to) => {
    const steps = Math.ceil(from.distanceTo(to) / 0.12);
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      if (!walkable(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t)) return false;
    }
    return true;
  };

  if (clear(start, finish)) {
    const path = new CurvePath();
    path.add(new LineCurve3(start, finish));
    return path;
  }

  const cell = 0.32;
  const visited = new Set(["0,0"]);
  const queue = [{ i: 0, j: 0, position: start, parent: null }];
  let last;
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const node = queue[cursor];
    if (node.position.distanceToSquared(finish) < 0.34 && clear(node.position, finish)) {
      last = node;
      break;
    }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = node.i + di;
      const j = node.j + dj;
      const key = `${i},${j}`;
      if (visited.has(key)) continue;
      const position = new Vector3(start.x + i * cell, start.y, start.z + j * cell);
      if (!clear(node.position, position)) continue;
      visited.add(key);
      queue.push({ i, j, position, parent: node });
    }
  }
  if (!last) return null;

  const points = [finish];
  for (let node = last; node; node = node.parent) points.push(node.position);
  points.reverse();
  const waypoints = [start];
  for (let i = 0; i < points.length - 1;) {
    let next = points.length - 1;
    while (next > i + 1 && !clear(points[i], points[next])) next -= 1;
    waypoints.push(points[next]);
    i = next;
  }

  const path = new CurvePath();
  let previous = start;
  for (let i = 1; i < waypoints.length - 1; i += 1) {
    const corner = waypoints[i];
    const next = waypoints[i + 1];
    const before = corner.distanceTo(previous);
    const after = corner.distanceTo(next);
    const radius = Math.min(0.8, before * 0.4, after * 0.4);
    if (radius > 0.02) {
      const entry = corner.clone().lerp(previous, radius / before);
      const exit = corner.clone().lerp(next, radius / after);
      const turn = new QuadraticBezierCurve3(entry, corner, exit);
      if (turn.getPoints(18).every((point) => walkable(point.x, point.z))) {
        path.add(new LineCurve3(previous, entry));
        path.add(turn);
        previous = exit;
        continue;
      }
    }
    path.add(new LineCurve3(previous, corner));
    previous = corner;
  }
  path.add(new LineCurve3(previous, finish));
  return path;
}
