// The navigation menu. On phones the CSS turns it into a bar along the top.
// Each role (student, teacher, TA) gets its own set of links.
import "./sidebar.css";

const linksByView = {
  student: [
    { id: "dashboard", label: "Dashboard", icon: "▦" },
    { id: "announcements", label: "Announcements", icon: "✉" },
    { id: "profile", label: "Profile", icon: "◉" },
  ],
  teacher: [
    { id: "dashboard", label: "Dashboard", icon: "▦" },
    { id: "announcements", label: "Announcements", icon: "✉" },
    { id: "students", label: "Student progress", icon: "☰" },
    { id: "profile", label: "Profile", icon: "◉" },
  ],
  ta: [
    { id: "dashboard", label: "Dashboard", icon: "▦" },
    { id: "announcements", label: "Announcements", icon: "✉" },
    { id: "profile", label: "Profile", icon: "◉" },
  ],
};

const viewLabels = { student: "Student", teacher: "Teacher", ta: "TA" };

export default function Sidebar({ page, onNavigate, unreadCount, username, onLogout, view = "student", onTestView, dark, onToggleDark }) {
  const links = linksByView[view];

  return (
    <nav className="sidebar">
      <div className="brand">TimeQuest</div>

      <ul className="nav-list">
        {links.map((link) => (
          <li key={link.id}>
            <button
              className={page === link.id ? "nav-link active" : "nav-link"}
              onClick={() => onNavigate(link.id)}
            >
              <span className="nav-icon" aria-hidden="true">{link.icon}</span>
              {link.label}
              {link.id === "announcements" && view === "student" && unreadCount > 0 && (
                <span className="badge">{unreadCount}</span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <div className="sidebar-user">
        <span className="sidebar-who">
          <span className="sidebar-username">{username}</span>
          <span className="role-pill">{viewLabels[view]}</span>
        </span>
        <span className="sidebar-actions">
          <button
            className="mode-button"
            onClick={onToggleDark}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Light mode" : "Dark mode"}
          >
            {dark ? "☀" : "☾"}
          </button>
          <button className="btn-link" onClick={onLogout}>Log out</button>
        </span>
      </div>

      {/* FOR TESTING ONLY: switch views without changing your role in Supabase.
          It only shows while running "npm run dev", never on the real website. */}
      {import.meta.env.DEV && onTestView && (
        <label className="test-view">
          <span>View as (testing)</span>
          <select value={view} onChange={(e) => onTestView(e.target.value)}>
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            <option value="ta">TA</option>
          </select>
        </label>
      )}
    </nav>
  );
}
