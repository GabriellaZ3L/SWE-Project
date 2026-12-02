// THE CREATURES
// A student picks one of these for each of their classes.
//
// "images" = one picture per growth stage, in order (stage 1, stage 2, stage 3).
// Leave "images" empty [] until the art is ready. A placeholder shows instead.
import cat1 from "../assets/creature stage 1.png";
import cat2 from "../assets/creature stage 2.png";
import cat3 from "../assets/creature stage 3.png";

export const creatures = [
  { id: "cat", name: "Cat", images: [cat1, cat2, cat3] },
  { id: "creature2", name: "Creature 2", images: [] }, // TODO: add art and a real name
  { id: "creature3", name: "Creature 3", images: [] }, // TODO: add art and a real name
];

// Look up a creature by its id, e.g. findCreature("cat").
export function findCreature(id) {
  return creatures.find((c) => c.id === id);
}

// Find which stage a creature is on, based on points.
// Returns a number: 0 = first stage, 1 = second stage, and so on.
export function getStageIndex(points, stages) {
  let index = 0;
  stages.forEach((stage, i) => {
    if (points >= stage.minPoints) index = i;
  });
  return index;
}
