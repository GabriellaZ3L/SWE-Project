// "Your creatures": one card per class.
// Each class has its own creature, and it only grows from points earned in that class.
import { useState } from "react";
import CreatureArt from "./CreatureArt.jsx";
import { creatures, findCreature, getStageIndex } from "../data/creatures.js";
import "./creatures.css";

// One class's card.
function ClassCreatureCard({ classInfo, stages, onChoose }) {
  const [choosing, setChoosing] = useState(false); // is the picker open?

  const { course, name, creature, points } = classInfo;

  // Picker: choose one of the three creatures for this class.
  if (choosing || !creature) {
    return (
      <li className="class-creature choosing">
        <div className="cc-top">
          <span className="course-tag">{course}</span>
        </div>
        <span className="cc-class-name">{name}</span>
        <p className="cc-pick-title">{creature ? "Change your creature" : "Choose your creature"}</p>

        <div className="cc-options">
          {creatures.map((option) => (
            <button
              key={option.id}
              type="button"
              className={option.id === creature ? "cc-option selected" : "cc-option"}
              onClick={() => {
                onChoose(classInfo.id, option.id);
                setChoosing(false);
              }}
            >
              <CreatureArt creatureId={option.id} stage={0} size={48} />
              <span className="cc-option-name">{option.name}</span>
            </button>
          ))}
        </div>

        {creature && (
          <button type="button" className="btn-link cc-cancel" onClick={() => setChoosing(false)}>
            Cancel
          </button>
        )}
      </li>
    );
  }

  // Normal card: show the creature and how close it is to growing.
  const index = getStageIndex(points, stages);
  const current = stages[index];
  const next = stages[index + 1]; // undefined if already at the last stage
  const percent = next
    ? Math.round(((points - current.minPoints) / (next.minPoints - current.minPoints)) * 100)
    : 100;

  return (
    <li className="class-creature">
      <div className="cc-top">
        <span className="course-tag">{course}</span>
        <button type="button" className="btn-link" onClick={() => setChoosing(true)}>
          Change
        </button>
      </div>
      <span className="cc-class-name">{name}</span>

      <div className="cc-art">
        <CreatureArt creatureId={creature} stage={index} size={96} />
      </div>

      <div className="cc-stage-row">
        <span className="cc-creature-name">{findCreature(creature).name}</span>
        <span className="stage-tag">{current.name}</span>
      </div>

      <div className="progress small" role="progressbar" aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
      <p className="cc-points">
        {points} pts{next ? ` · ${next.minPoints - points} to ${next.name}` : " · Fully grown!"}
      </p>
    </li>
  );
}

export default function ClassCreatures({ classes, stages, onChoose }) {
  return (
    <section className="card">
      <div className="card-header">
        <h2>Your creatures</h2>
        <span className="count-text">One per class</span>
      </div>
      <ul className="creature-grid">
        {classes.map((c) => (
          <ClassCreatureCard key={c.id} classInfo={c} stages={stages} onChoose={onChoose} />
        ))}
      </ul>
    </section>
  );
}
