// Full list of announcements, with a filter by class.
// Teachers and TAs (canPost = true) also get a "New announcement" button.
import { useState } from "react";
import AnnouncementCard from "../components/AnnouncementCard.jsx";
import AnnouncementForm from "../components/AnnouncementForm.jsx";

export default function Announcements({ announcements, onMarkRead, onMarkAllRead, canPost = false, classes = [], onPost }) {
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false); // is the "New announcement" form open?

  // Build the list of filter buttons from the courses in the data.
  const courses = ["All", ...new Set(announcements.map((n) => n.course))];

  const visible = filter === "All" ? announcements : announcements.filter((n) => n.course === filter);

  // Pinned announcements go first.
  const sorted = [...visible].sort((a, b) => b.pinned - a.pinned);

  const unread = announcements.filter((n) => !n.read).length;

  async function handlePost(newAnnouncement) {
    const error = await onPost(newAnnouncement);
    if (error) return;
    setShowForm(false);
    setFilter("All"); // make sure the new post is visible
  }

  return (
    <div className="page">
      <header className="page-header row">
        <div>
          <h1>Announcements</h1>
          <p className="subtitle">
            {canPost
              ? "Post updates for your classes."
              : unread > 0
                ? `${unread} unread from your classes`
                : "You're all caught up."}
          </p>
        </div>
        {canPost && !showForm && (
          <button className="btn" onClick={() => setShowForm(true)}>
            + New announcement
          </button>
        )}
        {!canPost && unread > 0 && (
          <button className="btn" onClick={onMarkAllRead}>
            Mark all as read
          </button>
        )}
      </header>

      {showForm && (
        <AnnouncementForm classes={classes} onPost={handlePost} onCancel={() => setShowForm(false)} />
      )}

      <div className="filters">
        {courses.map((c) => (
          <button key={c} className={filter === c ? "chip active" : "chip"} onClick={() => setFilter(c)}>
            {c}
          </button>
        ))}
      </div>

      <div className="announcement-list">
        {sorted.map((item) => (
          <AnnouncementCard key={item.id} item={item} onMarkRead={onMarkRead} />
        ))}
        {sorted.length === 0 && <p className="empty">No announcements for this class yet.</p>}
      </div>
    </div>
  );
}
