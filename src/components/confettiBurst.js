// Builds the random pieces for a confetti burst (drawn by Confetti.jsx).

const COLORS = ["var(--confetti-1)", "var(--confetti-2)", "var(--confetti-3)", "var(--confetti-4)"];

// "full" for on-time assignments, "small" for late ones.
const SIZES = {
  full: { count: 40, distance: 160 },
  small: { count: 12, distance: 70 },
};

let nextId = 1;

// Creates a burst of randomly scattered pieces at screen position (x, y).
export function makeBurst(x, y, size) {
  const { count, distance } = SIZES[size];
  const pieces = [];

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const reach = distance * (0.4 + Math.random() * 0.6);
    pieces.push({
      dx: Math.cos(angle) * reach,
      dy: Math.sin(angle) * reach - 40,
      spin: Math.random() * 720 - 360,
      color: COLORS[i % COLORS.length],
    });
  }

  return { id: nextId++, x, y, pieces };
}
