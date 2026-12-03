const captions = [
  [0, "Hi! Welcome to Command Deck."],
  [2.539, "This is Joel Choy’s interactive portfolio."],
  [5.739, "Head through the doors to explore his projects, or pick a room from the menu."],
  [9.785, ""],
];

// Vowel timings from the same synthesis pass as reception-intro-heart.mp3.
// Leave the mouth closed through pauses and consonants such as M, B and P.
const openMouth = [
  [.294, .519], [.889, .939], [1.089, 1.139], [1.264, 1.289], [1.389, 1.439],
  [1.589, 1.639], [1.889, 1.989], [2.589, 2.664], [2.764, 2.839], [3.089, 3.239],
  [3.514, 3.689], [3.864, 3.889], [3.989, 4.039], [4.164, 4.214], [4.314, 4.364],
  [4.514, 4.564], [4.764, 4.889], [4.964, 5.589], [5.789, 5.839], [6.039, 6.089],
  [6.164, 6.189], [6.289, 6.389], [6.614, 6.664], [6.714, 6.764], [7.039, 7.089],
  [7.164, 7.214], [7.464, 7.514], [7.614, 7.689], [8.114, 8.189], [8.389, 8.489],
  [8.639, 8.714], [8.839, 8.914], [9.064, 9.114], [9.189, 9.214], [9.339, 9.389],
  [9.539, 9.685],
];

export function greetingCaption(time) {
  return captions.findLast(([start]) => time >= start)?.[1] ?? "";
}

export function greetingMouth(time) {
  return openMouth.some(([start, end]) => time >= start && time < end);
}
