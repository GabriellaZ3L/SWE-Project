// "Student progress" page for Teachers: how each student is doing in each class.
import { useState } from "react";
import StatCard from "../components/StatCard.jsx";
import CreatureArt from "../components/CreatureArt.jsx";
import { findCreature, getStageIndex } from "../data/creatures.js";
import "./staff.css";

export default function Roster({ classes, roster, stages }) {
  const [course, setCourse] = useState(classes[0]?.course ?? "");

  const students = roster.filter((s) => s.course === course);

  // Class averages for the stat boxes (0 if the class has no students yet)
  const avgPoints = students.length
    ? Math.round(students.reduce((sum, s) => sum + s.points, 0) / students.length)
    : 0;
  const avgOnTime = students.length
    ? Math.round((students.reduce((sum, s) => sum + s.onTime / s.total, 0) / students.length) * 100)
    : 0;

  return (
    <div className="page">
      <header className="page-header">
        <span className="view-label">Teacher view</span>
        <h1>Student progress</h1>
        <p className="subtitle">See points, on-time work, and creature growth for each class.</p>
      </header>

      <div className="filters">
        {classes.map((c) => (
          <button key={c.course} className={course === c.course ? "chip active" : "chip"} onClick={() => setCourse(c.course)}>
            {c.course}
          </button>
        ))}
      </div>

      <section className="stats-row">
        <StatCard label="Students" value={students.length} note="in this class" />
        <StatCard label="Average points" value={avgPoints} note="per student" />
        <StatCard label="On-time rate" value={`${avgOnTime}%`} note="class average" />
      </section>

      <section className="card">
        <div className="table-wrap">
          <table className="roster-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Creature</th>
                <th className="num">Points</th>
                <th className="num">On time</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const stage = stages[getStageIndex(s.points, stages)];
                const creature = findCreature(s.creature);
                return (
                  <tr key={s.id}>
                    <td className="roster-name">{s.name}</td>
                    <td>
                      <span className="roster-creature">
                        <CreatureArt creatureId={s.creature} stage={getStageIndex(s.points, stages)} size={36} />
                        <span>
                          {creature ? creature.name : "Not chosen"}
                          {creature && <span className="roster-stage">{stage.name}</span>}
                        </span>
                      </span>
                    </td>
                    <td className="num">{s.points}</td>
                    <td className="num">{s.onTime}/{s.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {students.length === 0 && <p className="empty">No students in this class yet.</p>}
        </div>
      </section>
    </div>
  );
}
