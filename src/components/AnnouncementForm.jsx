// Form for Teachers and TAs to post a new announcement.
import { useState } from "react";
import "./forms.css";

export default function AnnouncementForm({ classes, onPost, onCancel }) {
  const [course, setCourse] = useState(classes[0]?.course ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page

    // Check the inputs
    const found = {};
    if (title.trim() === "") found.title = "Please add a title.";
    if (body.trim() === "") found.body = "Please write a message.";
    setErrors(found);
    if (Object.keys(found).length > 0) return; // stop if there are errors

    onPost({ course, title: title.trim(), body: body.trim(), pinned });
  }

  return (
    <form className="card staff-form" onSubmit={handleSubmit} noValidate>
      <h2>New announcement</h2>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="ann-course">Class</label>
          <select id="ann-course" className="input" value={course} onChange={(e) => setCourse(e.target.value)}>
            {classes.map((c) => (
              <option key={c.course} value={c.course}>
                {c.course} · {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="ann-title">Title</label>
          <input
            id="ann-title"
            className={errors.title ? "input has-error" : "input"}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={80}
          />
          {errors.title && <p className="field-error">{errors.title}</p>}
        </div>
      </div>

      <div className="field">
        <label htmlFor="ann-body">Message</label>
        <textarea
          id="ann-body"
          rows={4}
          className={errors.body ? "input has-error" : "input"}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        {errors.body && <p className="field-error">{errors.body}</p>}
      </div>

      <label className="check-row">
        <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
        Pin to the top of the list
      </label>

      <div className="form-actions">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn">Post announcement</button>
      </div>
    </form>
  );
}
