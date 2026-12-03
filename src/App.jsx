import { useState, useEffect } from "react";
import { supabase } from "./SupabaseClient.js";
import { logout, getProgress, updateName, getAchievements, ensureProfile } from "./api.js";
import Sidebar from "./components/Sidebar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Announcements from "./pages/Announcements.jsx";
import Profile from "./pages/Profile.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import StaffDashboard from "./pages/StaffDashboard.jsx";
import Roster from "./pages/Roster.jsx";
import Confetti from "./components/Confetti.jsx";
import { makeBurst } from "./components/confettiBurst.js";
import * as sample from "./data/sampleData.js";
import { loadTheme, saveTheme, applyTheme } from "./theme.js";

// Turns a due date like "2026-11-20" into "days from today" (0 = today, 1 = tomorrow).
function daysUntil(dateText) {
  const due = new Date(dateText + "T00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((due - today) / (1000 * 60 * 60 * 24));
}

export default function App() {
  const [user, setUser] = useState(null); // null = not logged in
  const [name, setName] = useState(""); // User's display name from Supabase.
  const [role, setRole] = useState(""); // "student", "professor", or "ta"
  const [page, setPage] = useState("dashboard");
  const [points, setPoints] = useState(0); // Real points from Supabase. Default to 0. Loads after login.
  const [assignments, setAssignments] = useState(sample.assignments);
  const [announcements, setAnnouncements] = useState(sample.announcements);
  const [achievements, setAchievements] = useState([]);
  const [streak, setStreak] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [bursts, setBursts] = useState([]); // Confetti bursts currently playing
  const [myClasses, setMyClasses] = useState(sample.classes); // Student's classes, each with its own creature + points
  const [theme, setTheme] = useState(loadTheme); // { color, dark }, shared by the sidebar and Profile

  // Updates the theme everywhere and remembers it for next time.
  function changeTheme(changes) {
    const next = { ...theme, ...changes };
    setTheme(next);
    saveTheme(next);
    applyTheme(next);
  }

  // Checks whos logged in
  useEffect(function() {
    // Checks if user is already logged in
    async function checkUser(){
      const {data}= await supabase.auth.getSession();
      // If there is a user, pull up saved session
      if (data.session) {
        setUser(data.session.user);
      }
      // Else, no one is logged in. Set to null.
      else {
        setUser(null);
        setName("");
        setPoints(0);
        setRole("");
        setStreak(0);
        setCompleted(0);
      }
    }
    checkUser();
    // Checks if someone is logging in or out
    function handleChange(event, session) {
      if (session) {
        setUser(session.user);
        }
      // Else, no one is logged in. Set to null.
      else {
        setUser(null);
        setName("");
        setPoints(0);
        setRole("");
        setStreak(0);
        setCompleted(0);
        }
      }
    const checkStop= supabase.auth.onAuthStateChange(handleChange);
    return function() {
      checkStop.data.subscription.unsubscribe();
    };
  }, []);

    // Whenever the logged-in user changes, load their name and points.
  useEffect(() => {
    if (!user) {
      return;
    }

    async function loadProgress() {
      // The progress view requires a profile row, so make sure one exists first.
      const profileError = await ensureProfile(user.id, user.email);
      if (profileError) {
        // Do not query progress if profile setup failed.
        console.error(profileError);
        return;
      }

      // Load the profile and progress values after profile setup succeeds.
      const progress = await getProgress();
      if (!progress) return; // couldn't load (check the browser console)
      setName(progress.name);
      setPoints(progress.points);
      setRole(progress.role);
      // These values come from the user's completed tasks in Supabase.
      setStreak(progress.streak);
      setCompleted(progress.completed);
      setAchievements(await getAchievements());
    }

    loadProgress();
  }, [user]); // run again whenever "user" changes

  async function rename(newName) {
    const isError= await updateName(user.id, newName.trim());
    if(isError) {
      return isError;
    }
    setName(newName.trim());
    return null;
  }
  // Check or uncheck an assignment.
  // Finishing on time earns points. Unchecking takes them back.
  function toggleAssignment(id, event) {
    const item = assignments.find((a) => a.id === id);
    const onTime = item.dueInDays >= 0;

    if (onTime) {
      const change = item.done ? -item.points : item.points;
      setPoints(points + change);
      // Points only go to the creature in THIS assignment's class
      setMyClasses(myClasses.map((c) => (c.course === item.course ? { ...c, points: c.points + change } : c)));
    }
    setAssignments(assignments.map((a) => (a.id === id ? { ...a, done: !a.done } : a)));

    if (!item.done && event) {
      celebrate(event.target, onTime ? "full" : "small");
    }
  }

  // Plays a confetti burst from the given element, then removes it once the animation ends.
  function celebrate(element, size) {
    const box = element.getBoundingClientRect();
    const burst = makeBurst(box.left + box.width / 2, box.top + box.height / 2, size);
    setBursts((current) => [...current, burst]);
    setTimeout(() => {
      setBursts((current) => current.filter((b) => b.id !== burst.id));
    }, 1300);
  }

  function markRead(id) {
    setAnnouncements(announcements.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  function markAllRead() {
    setAnnouncements(announcements.map((n) => ({ ...n, read: true })));
  }

  // Student picks (or changes) the creature for one class.
  // TODO (Supabase): save the choice so it's still there after logging out.
  function chooseCreature(course, creatureId) {
    setMyClasses(myClasses.map((c) => (c.course === course ? { ...c, creature: creatureId } : c)));
  }

  // Teacher or TA posts a new announcement.
  // TODO (Supabase): save it to an announcements table so students see it.
  function createAnnouncement({ course, title, body, pinned }) {
    const newItem = {
      id: Date.now(), // a simple unique id for now
      course,
      author: name || user.email,
      title,
      body,
      postedAgo: "Just now",
      pinned,
      read: false,
    };
    setAnnouncements([newItem, ...announcements]);
  }

  // Teacher creates a new assignment.
  // TODO (Supabase): save it to the tasks table.
  function createAssignment({ course, title, dueDate, points }) {
    const newItem = { id: Date.now(), title, course, dueInDays: daysUntil(dueDate), points, done: false };
    const updated = [...assignments, newItem].sort((a, b) => a.dueInDays - b.dueInDays); // soonest first
    setAssignments(updated);
  }

  // Which view to show, based on the role from Supabase. Supabase calls Teachers "professor".
  const view = role === "professor" ? "teacher" : role === "ta" ? "ta" : "student";
  const isStaff = view !== "student";

  // FOR TESTING ONLY: lets the "View as" box in the Sidebar switch views.
  function testView(newView) {
    setRole(newView === "teacher" ? "professor" : newView);
    setPage("dashboard");
  }

  // Only show assignments and announcements for this person's classes.
  const myCourses = (isStaff ? sample.staffClasses : myClasses).map((c) => c.course);
  const visibleAssignments = assignments.filter((a) => myCourses.includes(a.course));
  const visibleAnnouncements = announcements
    .filter((n) => myCourses.includes(n.course))
    .map((n) => (isStaff ? { ...n, read: true } : n)); // "unread" only matters for students

  const unreadCount = visibleAnnouncements.filter((n) => !n.read).length;

// Nobody logged in? Show the login page instead of the app.
if (!user) {
  return <AuthPage />;
}

  return (
    <div className="app">
      <Sidebar
        page={page}
        onNavigate={setPage}
        unreadCount={unreadCount}
        username={name || user.email}
        onLogout={logout}
        view={view}
        onTestView={testView}
        dark={theme.dark}
        onToggleDark={() => changeTheme({ dark: !theme.dark })}
      />

      <main className="main">
        {page === "dashboard" && !isStaff && (
          <Dashboard
            student={{...sample.student, name: name || user.email, streak}}
            points={points}
            stages={sample.creatureStages}
            classes={myClasses}
            onChooseCreature={chooseCreature}
            assignments={visibleAssignments}
            announcements={visibleAnnouncements}
            onToggle={toggleAssignment}
            onNavigate={setPage}
          />
        )}

        {page === "dashboard" && isStaff && (
          <StaffDashboard
            name={name || user.email}
            view={view}
            classes={sample.staffClasses}
            assignments={visibleAssignments}
            announcements={visibleAnnouncements}
            onCreateAssignment={createAssignment}
            onNavigate={setPage}
          />
        )}

        {page === "students" && view === "teacher" && (
          <Roster classes={sample.staffClasses} roster={sample.roster} stages={sample.creatureStages} />
        )}

        {page === "announcements" && (
          <Announcements
            announcements={visibleAnnouncements}
            onMarkRead={markRead}
            onMarkAllRead={markAllRead}
            canPost={isStaff}
            classes={sample.staffClasses}
            onPost={createAnnouncement}
          />
        )}

        {page === "profile" && (
          <Profile
            view={view}
            student={sample.student}
            profile={{ ...sample.profile, fullName: name || user.email, email: user.email, completed }}
            onRename={rename}
            points={points}
            stages={sample.creatureStages}
            classes={myClasses}
            onChooseCreature={chooseCreature}
            badges={achievements}
            theme={theme}
            onChangeTheme={changeTheme}
          />
        )}
      </main>

      {bursts.map((b) => (
        <Confetti key={b.id} burst={b} />
      ))}
    </div>
  );
}
