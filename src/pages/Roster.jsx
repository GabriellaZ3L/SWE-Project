// "Student progress" page for Teachers: how each student is doing in each class.
import { useState } from "react";
import StatCard from "../components/StatCard.jsx";
import CreatureArt from "../components/CreatureArt.jsx";
import { findCreature, getStageIndex } from "../data/creatures.js";
import "./staff.css";

export default function Roster({ classes, roster, stages }) {
  const [selectedClassId, setSelectedClassId] = useState("");
  const classId = classes.some((classInfo) => classInfo.id === selectedClassId)
    ? selectedClassId
    : classes[0]?.id ?? "";

  const students = roster.filter((student) => student.classId === classId);

  // Only calculate averages when progress data is available
  const hasPoints = students.length > 0 && students.every((student) => Number.isFinite(student.points));
  const hasOnTimeData = students.length > 0 && students.every(
    (student) => Number.isFinite(student.onTime) && Number.isFinite(student.total) && student.total > 0
  );
  const avgPoints = hasPoints
    ? Math.round(students.reduce((sum, s) => sum + s.points, 0) / students.length)
    : "—";
  const avgOnTime = hasOnTimeData
    ? Math.round((students.reduce((sum, s) => sum + s.onTime / s.total, 0) / students.length) * 100)
    : "—";

  return (
    <div className="page">
      <header className="page-header">
        <span className="view-label">Teacher view</span>
        <h1>Student progress</h1>
        <p className="subtitle">See points, on-time work, and creature growth for each class.</p>
      </header>

      <div className="filters">
        {classes.map((c) => (
          <button key={c.id} className={classId === c.id ? "chip active" : "chip"} onClick={() => setSelectedClassId(c.id)}>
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
                const hasCreature = Boolean(s.creature);
                const points = Number.isFinite(s.points) ? s.points : 0;
                const stage = hasCreature ? stages[getStageIndex(points, stages)] : null;
                const creature = hasCreature ? findCreature(s.creature) : null;
                return (
                  <tr key={`${s.classId}-${s.id}`}>
                    <td className="roster-name">{s.name}</td>
                    <td>
                      {creature && stage ? (
                        <span className="roster-creature">
                          <CreatureArt creatureId={s.creature} stage={getStageIndex(points, stages)} size={36} />
                          <span>
                            {creature.name}
                            <span className="roster-stage">{stage.name}</span>
                          </span>
                        </span>
                      ) : "Not connected yet"}
                    </td>
                    <td className="num">{Number.isFinite(s.points) ? s.points : "—"}</td>
                    <td className="num">
                      {Number.isFinite(s.onTime) && Number.isFinite(s.total) ? `${s.onTime}/${s.total}` : "—"}
                    </td>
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
