// Draws one creature at one stage.
// If a creature doesn't have art yet, shows a "?" placeholder instead.
import { findCreature } from "../data/creatures.js";
import "./creatures.css";

export default function CreatureArt({ creatureId, stage = 0, size = 96 }) {
  const creature = findCreature(creatureId);
  const hasArt = creature && creature.images.length > 0;

  if (!hasArt) {
    return (
      <div
        className="creature-placeholder"
        style={{ width: size, height: size }}
        role="img"
        aria-label={creature ? `${creature.name} (art coming soon)` : "No creature"}
      >
        <span className="placeholder-mark" style={{ fontSize: size * 0.35 }}>?</span>
        {size >= 80 && <span className="placeholder-text">Art coming soon</span>}
      </div>
    );
  }

  // If there are more stages than pictures, keep showing the last picture.
  const src = creature.images[Math.min(stage, creature.images.length - 1)];

  return (
    <img
      src={src}
      alt={`${creature.name} at stage ${stage + 1}`}
      className="creature-art"
      style={{ width: size, height: size }}
    />
  );
}
