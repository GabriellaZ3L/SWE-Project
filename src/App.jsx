import { useState, useEffect } from "react";
import { supabase } from "./SupabaseClient.js";
import { logout, getProgress, updateName, getAchievements, ensureProfile } from "./api.js";
import Sidebar from "./components/Sidebar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Announcements from "./pages/Announcements.jsx";
import Profile from "./pages/Profile.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import Confetti from "./components/Confetti.jsx";
import { makeBurst } from "./components/confettiBurst.js";
import * as sample from "./data/sampleData.js";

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
      setPoints(item.done ? points - item.points : points + item.points);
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

  const unreadCount = announcements.filter((n) => !n.read).length;

// Nobody logged in? Show the login page instead of the app.
if (!user) {
  return <AuthPage />;
}

  return (
    <div className="app">
      <Sidebar page={page} onNavigate={setPage} unreadCount={unreadCount} username={name || user.email} role={role} onLogout={logout} />

      <main className="main">
        {page === "dashboard" && (
          <Dashboard
            student={{...sample.student, name: name || user.email, streak}}
            points={points}
            stages={sample.creatureStages}
            assignments={assignments}
            announcements={announcements}
            onToggle={toggleAssignment}
            onNavigate={setPage}
          />
        )}

        {page === "announcements" && (
          <Announcements
            announcements={announcements}
            onMarkRead={markRead}
            onMarkAllRead={markAllRead}
          />
        )}

        {page === "profile" && (
          <Profile
            student={sample.student}
            profile={{ ...sample.profile, fullName: name || user.email, email: user.email, completed }}
            onRename={rename}
            points={points}
            stages={sample.creatureStages}
            classes={sample.classes}
            badges={achievements}
          />
        )}
      </main>

      {bursts.map((b) => (
        <Confetti key={b.id} burst={b} />
      ))}
    </div>
  );
}
