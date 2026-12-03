export const greeting = "Welcome to Command Deck.";

// Open-mouth windows measured on the bundled greeting recording.
const openMouth = [[.03, .34], [.45, .72], [.83, 1.0], [1.15, 1.35]];

export function greetingMouth(time) {
  return openMouth.some(([start, end]) => time >= start && time < end);
}
