// Form for Teachers to create a new assignment.
import { useState } from "react";
import "./forms.css";

export default function AssignmentForm({ classes, onCreate, onCancel }) {
  const [course, setCourse] = useState(classes[0]?.course ?? "");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(""); // looks like "2026-11-20"
  const [points, setPoints] = useState("20");
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page

    // Check the inputs
    const found = {};
    const pointsNumber = Number(points);
    if (title.trim() === "") found.title = "Please add a title.";
    if (dueDate === "") found.dueDate = "Please pick a due date.";
    if (!Number.isInteger(pointsNumber) || pointsNumber < 0 || pointsNumber > 100) {
      found.points = "Use a whole number from 0 to 100.";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return; // stop if there are errors

    onCreate({ course, title: title.trim(), dueDate, points: pointsNumber });
  }

  return (
    <form className="staff-form inline" onSubmit={handleSubmit} noValidate>
      <h3>New assignment</h3>

      <div className="field">
        <label htmlFor="asg-title">Title</label>
        <input
          id="asg-title"
          className={errors.title ? "input has-error" : "input"}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
        />
        {errors.title && <p className="field-error">{errors.title}</p>}
      </div>

      <div className="form-grid three">
        <div className="field">
          <label htmlFor="asg-course">Class</label>
          <select id="asg-course" className="input" value={course} onChange={(e) => setCourse(e.target.value)}>
            {classes.map((c) => (
              <option key={c.course} value={c.course}>{c.course}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="asg-due">Due date</label>
          <input
            id="asg-due"
            type="date"
            className={errors.dueDate ? "input has-error" : "input"}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          {errors.dueDate && <p className="field-error">{errors.dueDate}</p>}
        </div>

        <div className="field">
          <label htmlFor="asg-points">Points</label>
          <input
            id="asg-points"
            type="number"
            min="0"
            max="100"
            className={errors.points ? "input has-error" : "input"}
            value={points}
            onChange={(e) => setPoints(e.target.value)}
          />
          {errors.points && <p className="field-error">{errors.points}</p>}
        </div>
      </div>

      <div className="form-actions">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn">Create assignment</button>
      </div>
    </form>
  );
}
