// The home page for Teachers and TAs.
// Teachers can create assignments. TAs can see them but not create them.
import { useState } from "react";
import StatCard from "../components/StatCard.jsx";
import AnnouncementCard from "../components/AnnouncementCard.jsx";
import AssignmentForm from "../components/AssignmentForm.jsx";
import "./staff.css";

// Turns a number of days into friendly text.
function dueLabel(days) {
  if (days < 0) return "Past due";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

export default function StaffDashboard({ name, view, classes, assignments, announcements, onCreateAssignment, onNavigate }) {
  const [showForm, setShowForm] = useState(false); // is the "New assignment" form open?

  const isTeacher = view === "teacher";
  const totalStudents = classes.reduce((sum, c) => sum + c.students, 0);
  const dueThisWeek = assignments.filter((a) => a.dueInDays >= 0 && a.dueInDays <= 7).length;
  const latest = announcements.slice(0, 3); // only show the 3 newest
  const sortedAssignments = [...assignments].sort((a, b) => a.dueInDays - b.dueInDays); // soonest first

  async function handleCreate(newAssignment) {
    const error = await onCreateAssignment(newAssignment);
    if (!error) setShowForm(false);
  }

  return (
    <div className="page">
      <header className="page-header">
        <span className="view-label">{isTeacher ? "Teacher view" : "TA view"}</span>
        <h1>Welcome back, {name}</h1>
        <p className="subtitle">
          {isTeacher
            ? "Create assignments, post updates, and see how your students are doing."
            : "Post updates for the classes you help with."}
        </p>
      </header>

      <section className="stats-row">
        <StatCard label="Classes" value={classes.length} note={isTeacher ? "you teach" : "you help with"} />
        <StatCard label="Students" value={totalStudents} note="across your classes" />
        <StatCard label="Due this week" value={dueThisWeek} note="assignments" />
      </section>

      <div className="dashboard-grid">
        {/* Assignments */}
        <section className="card">
          <div className="card-header">
            <h2>Assignments</h2>
            {isTeacher && !showForm && (
              <button className="btn small" onClick={() => setShowForm(true)}>+ New assignment</button>
            )}
          </div>

          {showForm && (
            <AssignmentForm classes={classes} onCreate={handleCreate} onCancel={() => setShowForm(false)} />
          )}

          <ul className="staff-list">
            {sortedAssignments.map((a) => (
              <li key={a.id} className="staff-row">
                <span className="staff-row-info">
                  <span className="staff-row-title">{a.title}</span>
                  <span className="staff-row-meta">
                    {a.course} · <span className={a.dueInDays === 0 ? "due urgent" : "due"}>{dueLabel(a.dueInDays)}</span>
                  </span>
                </span>
                <span className="points-pill">{a.points} pts</span>
              </li>
            ))}
            {assignments.length === 0 && <p className="empty">No assignments yet.</p>}
          </ul>
        </section>

        <div className="side-column">
          {/* Classes */}
          <section className="card">
            <div className="card-header">
              <h2>My classes</h2>
              {isTeacher && (
                <button className="btn-link" onClick={() => onNavigate("students")}>Student progress</button>
              )}
            </div>
            <ul className="staff-list">
              {classes.map((c) => (
                <li key={c.id} className="staff-row">
                  <span className="staff-row-info">
                    <span className="staff-row-title">{c.name}</span>
                    <span className="staff-row-meta">{c.course}</span>
                  </span>
                  <span className="staff-row-meta">{c.students} students</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Announcements */}
          <section className="card">
            <div className="card-header">
              <h2>Announcements</h2>
              <button className="btn-link" onClick={() => onNavigate("announcements")}>Post or view all</button>
            </div>
            <div className="announcement-stack">
              {latest.map((item) => (
                <AnnouncementCard key={item.id} item={item} compact />
              ))}
              {latest.length === 0 && <p className="empty">Nothing posted yet.</p>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
