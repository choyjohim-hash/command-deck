const captions = [
  [0, "Hi, welcome to Command Deck."],
  [2.157, "This is Joel Choy’s interactive portfolio."],
  [4.956, "Head through the doors to explore his projects, or pick a room from the menu."],
  [9.121, ""],
];

// Open-mouth windows measured on the bundled introduction recording.
const openMouth = [
  [.03, .26], [.44, .72], [.80, .97], [1.12, 1.21], [1.35, 1.56],
  [2.61, 2.82], [3.03, 3.10], [3.38, 3.52], [3.81, 3.94], [4.36, 4.57],
  [4.98, 5.42], [5.49, 5.91], [6.13, 6.30], [6.62, 6.66], [6.80, 6.94],
  [7.38, 7.46], [7.64, 7.99], [8.37, 8.71],
];

export function greetingCaption(time) {
  return captions.findLast(([start]) => time >= start)?.[1] ?? "";
}

export function greetingMouth(time) {
  return openMouth.some(([start, end]) => time >= start && time < end);
}
