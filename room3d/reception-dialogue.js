const captions = [
  [0, "Hi! Welcome to Command Deck."],
  [2.45, "This is Joel Choy’s interactive portfolio."],
  [5.64, "Head through the doors to explore his projects,"],
  [8, "or pick a room from the menu."],
  [9.785, ""],
];

// Hand aligned to reception-intro-heart.mp3. Jaw opening, rounding, lip spread.
// M/P closures and pauses deliberately reach the original resting portrait.
const shapes = {
  rest:[0,0,0], M:[0,0,0], A:[1,0,.12], E:[.66,0,.65], I:[.39,0,1],
  O:[.82,.72,0], U:[.43,1,0], F:[.18,0,.4], S:[.22,0,.58],
  T:[.31,0,.13], CH:[.34,.5,0], R:[.45,.47,0], uh:[.53,.1,0]
};
const cues = [
  [0,'rest'],[.05,'T'],[.18,'A'],[.36,'I'],[.48,'rest'],
  [.68,'rest'],[.74,'U'],[.85,'E'],[.95,'T'],[1.05,'uh'],[1.15,'M'],
  [1.22,'U'],[1.35,'uh'],[1.43,'M'],[1.54,'A'],[1.68,'T'],[1.83,'E'],[1.97,'T'],[2.06,'rest'],
  [2.43,'rest'],[2.48,'T'],[2.58,'I'],[2.67,'S'],[2.75,'I'],[2.85,'S'],
  [2.95,'CH'],[3.11,'O'],[3.24,'T'],[3.32,'CH'],[3.45,'O'],[3.58,'I'],[3.7,'S'],
  [3.8,'I'],[3.94,'T'],[4.04,'R'],[4.12,'A'],[4.2,'T'],[4.29,'I'],[4.36,'F'],
  [4.43,'M'],[4.54,'O'],[4.65,'T'],[4.72,'F'],[4.81,'O'],[4.92,'T'],[5,'I'],[5.12,'O'],[5.26,'rest'],
  [5.63,'rest'],[5.74,'E'],[5.86,'T'],[6,'U'],[6.13,'uh'],[6.21,'T'],[6.32,'O'],[6.45,'S'],
  [6.55,'U'],[6.71,'I'],[6.83,'S'],[6.91,'M'],[6.99,'T'],[7.11,'O'],[7.21,'R'],
  [7.3,'I'],[7.39,'S'],[7.46,'M'],[7.55,'A'],[7.64,'CH'],[7.73,'E'],[7.84,'S'],[7.94,'rest'],
  [8.08,'O'],[8.2,'R'],[8.28,'M'],[8.37,'I'],[8.46,'uh'],[8.55,'R'],[8.65,'U'],[8.73,'M'],
  [8.79,'F'],[8.88,'uh'],[8.96,'M'],[9.04,'T'],[9.13,'M'],[9.23,'E'],[9.34,'T'],[9.49,'U'],[9.65,'rest']
];

export function greetingCaption(time) {
  return captions.findLast(([start]) => time >= start)?.[1] ?? "";
}

export function greetingMouth(time) {
  const i = cues.findIndex(([t]) => t > time);
  if (i <= 0) return shapes.rest;
  const [start,a] = cues[i-1], [end,b] = cues[i];
  const t = (time-start)/(end-start);
  const blend = t*t*(3-2*t);
  return shapes[a].map((v,k) => v + (shapes[b][k]-v)*blend);
}
