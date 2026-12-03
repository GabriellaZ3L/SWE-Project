// The Profile page: who the user is, their stats, badges, classes, and settings.
// Teachers and TAs see a shorter version (no points, badges, or creatures).
import { useState } from "react";
import StatCard from "../components/StatCard.jsx";
import ClassCreatures from "../components/ClassCreatures.jsx";
import "./profile.css"; // styles that only this page uses
import { THEMES } from "../theme.js";

const DEFAULT_NOTIFICATION_SETTINGS = {
  reminders: true,
  announcements: true,
  weeklySummary: false,
};

// Keep notification choices in this browser, separated by signed-in user.
function loadNotificationSettings(userId) {
  try {
    const saved = localStorage.getItem(`timequest:notifications:${userId}`);
    if (!saved) {
      return { settings: { ...DEFAULT_NOTIFICATION_SETTINGS }, error: "" };
    }

    const settings = JSON.parse(saved);
    if (
      typeof settings.reminders !== "boolean"
      || typeof settings.announcements !== "boolean"
      || typeof settings.weeklySummary !== "boolean"
    ) {
      throw new Error("Saved notification settings are incomplete");
    }

    return { settings, error: "" };
  } catch (error) {
    return {
      settings: { ...DEFAULT_NOTIFICATION_SETTINGS },
      error: `Notification settings could not be loaded: ${error.message}`,
    };
  }
}

// Turns "Alex Morgan" into "AM" for the profile circle.
function getInitials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

// Show the account creation month and year instead of sample profile text.
function formatMemberSince(createdAt) {
  const date = new Date(createdAt);
  if (!createdAt || Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

// An on/off switch. It's really a checkbox styled to look like a switch (see profile.css).
function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="toggle-row">
      <span>
        <span className="toggle-label">{label}</span>
        <span className="toggle-description">{description}</span>
      </span>
      <input type="checkbox" className="toggle" checked={checked} onChange={onChange} />
    </label>
  );
}

export default function Profile({
  view = "student",
  student,
  profile,
  userId,
  onRename,
  points,
  stages,
  classes,
  classProgressAvailable,
  onChooseCreature,
  badges,
  theme,
  onChangeTheme,
}) {
  const isStudent = view === "student"; // Teachers and TAs see a shorter version of the page.

  const [notificationState, setNotificationState] = useState(() => loadNotificationSettings(userId));
  const settings = notificationState.settings;

  // Save a changed setting so it stays selected after leaving the page or reloading.
  function toggleSetting(name) {
    const nextSettings = { ...settings, [name]: !settings[name] };
    try {
      localStorage.setItem(`timequest:notifications:${userId}`, JSON.stringify(nextSettings));
      setNotificationState({ settings: nextSettings, error: "" });
    } catch (error) {
      setNotificationState({
        settings: nextSettings,
        error: `Setting changed for this visit, but could not be saved: ${error.message}`,
      });
    }
  }

  // Edit Username on Profile Page
  const [editing, setEditing] = useState(false); // Is the text box open?
  const [newName, setNewName] = useState(""); // What's typed in the box.
  const [saving, setSaving] = useState(false); // Waiting for Supabase to respond.
  const [nameError, setNameError] = useState(""); // Error message if the name is invalid.

  // Open the edit box, starting with the current name.
  function startEditing() {
    setNewName(profile.fullName);
    setNameError("");
    setEditing(true);
  }

  // Close the edit box without saving changes.
  function cancelEditing() {
    setEditing(false);
    setNameError("");
  }

  // Runs when "Save" is clicked (or Enter is pressed).
  async function saveName(event) {
    event.preventDefault(); // Stops the browser from reloading the page when the form is submitted.
    const trimmed = newName.trim();

    // Same rule as the signup page.
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(trimmed)) {
      setNameError("Use 3–20 letters, numbers, or underscores.");
      return;
    }

    // If nothing is changed, close the box.
    if (trimmed === profile.fullName) {
      setEditing(false);
      return;
    }

    setSaving(true);
    const error = await onRename(trimmed); // Calls the function passed in from App.jsx.
    setSaving(false);

    if (error) {
      setNameError(error); // Show the error message from Supabase.
      return;
    }

    setEditing(false); // Close the box if the name was saved successfully.
  }

  // Sum class totals first so the rate is weighted by assignments, not by class size.
  // Sample fallback classes may have numbers, but those numbers are not the signed-in user's progress
  const hasClassProgress = classProgressAvailable
    && classes.length > 0
    && classes.every((classInfo) =>
      Number.isFinite(classInfo.onTime) && Number.isFinite(classInfo.total)
    );
  const classTotals = classes.reduce(
    (totals, classInfo) => ({
      onTime: totals.onTime + (Number.isFinite(classInfo.onTime) ? classInfo.onTime : 0),
      total: totals.total + (Number.isFinite(classInfo.total) ? classInfo.total : 0),
    }),
    { onTime: 0, total: 0 }
  );
  const onTimeRate = hasClassProgress && classTotals.total > 0
    ? Math.round((classTotals.onTime / classTotals.total) * 100)
    : null;
  const earnedCount = badges.filter((b) => b.earned).length;
  const roleNames = {
    student: "Student",
    professor: "Professor",
    ta: "Teaching assistant",
  };

  return (
    <div className="page">
      {/* Top Section (Contains name and other info) */}
      <section className="card profile-hero">
        <div className="avatar" aria-hidden="true">{getInitials(profile.fullName)}</div>
        <div className="profile-info">
          {editing ? (
            <form className="name-form" onSubmit={saveName} noValidate>
              <label htmlFor="new-name" className="name-label">Username</label>
              <div className="name-row">
                <input
                  id="new-name"
                  className={nameError ? "input has-error" : "input"}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={20}
                  autoFocus
                />
                <button type="submit" className="btn" disabled={saving}>
                  {saving ? "Saving..." : "Save"}
                </button>
                <button type="button" className="btn-secondary" onClick={cancelEditing} disabled={saving}>
                  Cancel
                </button>
              </div>
              {nameError && <p className="field-error">{nameError}</p>}
            </form>
          ) : (
            <div className="name-row">
              <h1>{profile.fullName}</h1>
              <button type="button" className="btn-link" onClick={startEditing}>
                Edit
              </button>
            </div>
          )}
          <p className="subtitle">{roleNames[profile.role] || "TimeQuest member"}</p>
          <p className="profile-meta">
            {profile.email} · Member since {formatMemberSince(profile.memberSince)}
          </p>
        </div>
      </section>

      {/* Stats (students only)*/}
      {isStudent && (
      <section className="stats-row profile-stats">
        <StatCard label="Points" value={points} note="Redeemable" />
        <StatCard label="Current streak" value={student.streak} note="on-time assignments in a row" />
        <StatCard
          label="On-time rate"
          value={onTimeRate === null ? "—" : `${onTimeRate}%`}
          note={hasClassProgress ? (classTotals.total > 0 ? "all classes" : "no assignments yet") : "class data unavailable"}
        />
        <StatCard label="Completed" value={profile.completed} note="assignments" />
      </section>
      )}

      {/* Creatures, one per class (students only) */}
      {isStudent && (
        <div className="section-gap">
          <ClassCreatures classes={classes} stages={stages} onChoose={onChooseCreature} />
        </div>
      )}

      <div className="dashboard-grid">
        {isStudent && (
        <div className="side-column">
          {/* Badges */}
          <section className="card">
            <div className="card-header">
              <h2>Badges</h2>
              <span className="count-text">{earnedCount} of {badges.length} earned</span>
            </div>
            <ul className="badge-grid">
              {badges.map((badge) => (
                <li key={badge.id} className={badge.earned ? "badge-item" : "badge-item locked"}>
                  <span className="badge-icon" aria-hidden="true">{badge.icon}</span>
                  <span className="badge-name">{badge.name}</span>
                  <span className="badge-description">{badge.description}</span>
                  {!badge.earned && <span className="locked-text">Locked</span>}
                </li>
              ))}
            </ul>
          </section>

          {/* Classes */}
          <section className="card">
            <div className="card-header">
              <h2>My classes</h2>
            </div>
            <ul className="class-list">
              {classes.map((c) => {
                const hasProgress = classProgressAvailable
                  && Number.isFinite(c.onTime)
                  && Number.isFinite(c.total);
                const percent = hasProgress && c.total > 0
                  ? Math.round((c.onTime / c.total) * 100)
                  : 0;
                const progressLabel = !classProgressAvailable
                  ? "Sample data"
                  : !hasProgress
                    ? "Progress unavailable"
                    : c.total === 0
                      ? "No assignments yet"
                      : `${c.onTime}/${c.total} on time`;
                return (
                  <li key={c.id} className="class-item">
                    <div className="class-top">
                      <span>
                        <span className="class-name">{c.name}</span>
                        <span className="class-meta">{c.course}</span>
                      </span>
                      <span className="class-score">{progressLabel}</span>
                    </div>
                    <div className="progress small">
                      <div className="progress-fill" style={{ width: `${percent}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
        )}

        <div className="side-column">

          {/* Appearance */}
          <section className="card">
            <div className="card-header">
              <h2>Appearance</h2>
            </div>
            <div className="theme-picker">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={theme.color === t.id ? "theme-swatch active" : "theme-swatch"}
                  onClick={() => onChangeTheme({ color: t.id })}
                  aria-pressed={theme.color === t.id}
                >
                  <span className="theme-dot" style={{ background: t.color }} aria-hidden="true" />
                  {t.label}
                </button>
              ))}
            </div>
            <div className="toggle-list">
              <Toggle
                label="Dark mode"
                description="Darker colors that are easier on the eyes at night"
                checked={theme.dark}
                onChange={() => onChangeTheme({ dark: !theme.dark })}
              />
            </div>
          </section>

          {/* Settings */}
          <section className="card">
            <div className="card-header">
              <h2>Notifications</h2>
            </div>
            <div className="toggle-list">
              <Toggle
                label="Assignment reminders"
                description="Reminders from class owners before work is due"
                checked={settings.reminders}
                onChange={() => toggleSetting("reminders")}
              />
              <Toggle
                label="New announcements"
                description="When a class posts an announcement"
                checked={settings.announcements}
                onChange={() => toggleSetting("announcements")}
              />
              <Toggle
                label="Weekly summary"
                description="Your points and progress every Sunday"
                checked={settings.weeklySummary}
                onChange={() => toggleSetting("weeklySummary")}
              />
            </div>
            {notificationState.error && (
              <p className="field-error" role="alert">{notificationState.error}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
