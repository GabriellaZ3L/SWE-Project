import { useState, useEffect } from "react";
import { supabase } from "./SupabaseClient.js";
import {
  logout,
  getProgress,
  updateName,
  getAchievements,
  ensureProfile,
  getAssignments,
  getStaffClasses,
  getStudentClasses,
  getClassRoster,
  setAssignmentComplete,
  createAssignment as saveAssignment,
  getAnnouncements,
  createAnnouncement as saveAnnouncement,
  markAnnouncementRead,
  markAnnouncementsRead,
  setClassCreature,
} from "./api.js";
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

export default function App() {
  const [user, setUser] = useState(null); // null = not logged in
  const [name, setName] = useState(""); // User's display name from Supabase.
  const [role, setRole] = useState(""); // "student", "professor", or "ta"
  const [page, setPage] = useState("dashboard");
  const [points, setPoints] = useState(0); // Real points from Supabase. Default to 0. Loads after login.
  const [assignments, setAssignments] = useState([]);
  const [staffClasses, setStaffClasses] = useState([]);
  const [roster, setRoster] = useState([]);
  const [rosterError, setRosterError] = useState("");
  const [classError, setClassError] = useState("");
  const [creatureError, setCreatureError] = useState("");
  const [sampleClassesActive, setSampleClassesActive] = useState(true);
  const [assignmentError, setAssignmentError] = useState("");
  const [announcements, setAnnouncements] = useState([]);
  const [announcementError, setAnnouncementError] = useState("");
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
        setAssignments([]);
        setStaffClasses([]);
        setRoster([]);
        setRosterError("");
        setMyClasses(sample.classes);
        setClassError("");
        setCreatureError("");
        setSampleClassesActive(true);
        setAssignmentError("");
        setAnnouncements([]);
        setAnnouncementError("");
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
        setAssignments([]);
        setStaffClasses([]);
        setRoster([]);
        setRosterError("");
        setMyClasses(sample.classes);
        setClassError("");
        setCreatureError("");
        setSampleClassesActive(true);
        setAssignmentError("");
        setAnnouncements([]);
        setAnnouncementError("");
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
      // Keep the sample classes available while the real class list loads
      setMyClasses(sample.classes);
      setSampleClassesActive(true);
      setClassError("");
      setCreatureError("");
      setRoster([]);
      setRosterError("");

      // The progress view requires a profile row, so make sure one exists first.
      const profileError = await ensureProfile(user.id, user.email);
      if (profileError) {
        // Do not query progress if profile setup failed.
        console.error(profileError);
        return;
      }

      try {
        setAssignments(await getAssignments(user.id));
        setAssignmentError("");
      } catch (error) {
        console.error(error);
        setAssignments([]);
        setAssignmentError(`Assignments could not be loaded: ${error.message}`);
      }

      try {
        setAnnouncements(await getAnnouncements(user.id));
        setAnnouncementError("");
      } catch (error) {
        console.error(error);
        setAnnouncements([]);
        setAnnouncementError(`Announcements could not be loaded: ${error.message}`);
      }

      // Load the profile and progress values after profile setup succeeds.
      const progress = await getProgress();
      if (!progress) return; // couldn't load (check the browser console)
      setName(progress.name);
      setPoints(progress.points);
      // These values come from the user's completed tasks in Supabase.
      setStreak(progress.streak);
      setCompleted(progress.completed);
      setAchievements(await getAchievements());

      if (progress.role === "student") {
        setStaffClasses([]);
        setRoster([]);
        try {
          setMyClasses(await getStudentClasses());
          setSampleClassesActive(false);
        } catch (error) {
          console.error(error);
          setMyClasses(sample.classes);
          setSampleClassesActive(true);
          setClassError(`Live classes could not be loaded, showing sample classes: ${error.message}`);
        }
      } else {
        setMyClasses([]);
        setSampleClassesActive(false);
        setClassError("");
        try {
          const classes = await getStaffClasses(user.id);
          setStaffClasses(classes);

          if (progress.role === "professor") {
            try {
              setRoster(await getClassRoster(classes));
            } catch (error) {
              console.error(error);
              const sampleRoster = sample.roster
                .map((student) => {
                  const classInfo = classes.find((item) => item.course === student.course);
                  return classInfo ? { ...student, classId: classInfo.id } : null;
                })
                .filter(Boolean);
              setRoster(sampleRoster);
              setRosterError(`Live roster could not be loaded, showing sample roster: ${error.message}`);
            }
          }
        } catch (error) {
          console.error(error);
          setStaffClasses([]);
          setRoster([]);
          setAssignmentError(`Classes could not be loaded: ${error.message}`);
        }
      }
      setRole(progress.role);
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
  // Save a checkbox change, then reload assignments and progress from Supabase.
  async function toggleAssignment(id, event) {
    const item = assignments.find((a) => a.id === id);
    if (!item) return;

    const done = !item.done;
    setAssignmentError("");
    try {
      await setAssignmentComplete(id, done);
    } catch (error) {
      console.error(error);
      setAssignmentError(`Assignment could not be updated: ${error.message}`);
      return;
    }

    setAssignments((current) =>
      current.map((assignment) => (assignment.id === id ? { ...assignment, done } : assignment))
    );

    if (done && event) {
      celebrate(event.target, item.dueInDays >= 0 ? "full" : "small");
    }

    try {
      const [updatedAssignments, progress] = await Promise.all([
        getAssignments(user.id),
        getProgress(),
      ]);
      setAssignments(updatedAssignments);
      if (!progress) {
        setAssignmentError("Assignment saved, but progress could not be refreshed. Reload the page.");
        return;
      }
      setPoints(progress.points);
      setStreak(progress.streak);
      setCompleted(progress.completed);
      if (role === "student") {
        try {
          setMyClasses(await getStudentClasses());
          setClassError("");
        } catch (error) {
          console.error(error);
          setClassError(`Assignment saved, but per-class progress could not be refreshed: ${error.message}`);
        }
      }
    } catch (error) {
      console.error(error);
      setAssignmentError(`Assignment saved, but the latest data could not be loaded: ${error.message}`);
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

  async function markRead(id) {
    setAnnouncementError("");
    try {
      await markAnnouncementRead(id, user.id);
      setAnnouncements(await getAnnouncements(user.id));
    } catch (error) {
      console.error(error);
      setAnnouncementError(`Announcement could not be marked as read: ${error.message}`);
    }
  }

  async function markAllRead() {
    setAnnouncementError("");
    try {
      const unreadIds = announcements
        .filter((announcement) => !announcement.read)
        .map((announcement) => announcement.id);
      await markAnnouncementsRead(unreadIds, user.id);
      setAnnouncements(await getAnnouncements(user.id));
    } catch (error) {
      console.error(error);
      setAnnouncementError(`Announcements could not be marked as read: ${error.message}`);
    }
  }

  // Student picks (or changes) the creature for one class.
  async function chooseCreature(classId, creatureId) {
    const previousCreature = myClasses.find((classInfo) => classInfo.id === classId)?.creature ?? null;
    setCreatureError("");
    setMyClasses((current) =>
      current.map((classInfo) =>
        classInfo.id === classId ? { ...classInfo, creature: creatureId } : classInfo
      )
    );

    if (sampleClassesActive) {
      return;
    }

    try {
      await setClassCreature(user.id, classId, creatureId);
    } catch (error) {
      console.error(error);
      setMyClasses((current) =>
        current.map((classInfo) =>
          classInfo.id === classId && classInfo.creature === creatureId
            ? { ...classInfo, creature: previousCreature }
            : classInfo
        )
      );
      setCreatureError(`Creature choice could not be saved: ${error.message}`);
    }
  }

  // Save a new announcement, then reload the list from Supabase.
  async function createAnnouncement(announcement) {
    setAnnouncementError("");
    try {
      await saveAnnouncement(user.id, announcement);
    } catch (error) {
      console.error(error);
      setAnnouncementError(`Announcement could not be posted: ${error.message}`);
      return error.message;
    }

    try {
      setAnnouncements(await getAnnouncements(user.id));
      return null;
    } catch (error) {
      console.error(error);
      setAnnouncementError(`Announcement was posted, but the list could not be refreshed: ${error.message}`);
      return null;
    }
  }

  // Save a new assignment, then reload the list from Supabase.
  async function createAssignment(assignment) {
    setAssignmentError("");
    try {
      await saveAssignment(assignment.classId, assignment);
    } catch (error) {
      console.error(error);
      setAssignmentError(`Assignment could not be created: ${error.message}`);
      return error.message;
    }

    try {
      setAssignments(await getAssignments(user.id));
      return null;
    } catch (error) {
      console.error(error);
      setAssignmentError(`Assignment was created, but the list could not be refreshed: ${error.message}`);
      return null;
    }
  }

  // Which view to show, based on the role from Supabase. Supabase calls Teachers "professor".
  const view = role === "professor" ? "teacher" : role === "ta" ? "ta" : "student";
  const isStaff = view !== "student";

  // FOR TESTING ONLY: lets the "View as" box in the Sidebar switch views.
  function testView(newView) {
    setRole(newView === "teacher" ? "professor" : newView);
    if (newView === "student" && role !== "student") {
      setMyClasses(sample.classes);
      setSampleClassesActive(true);
      setClassError("");
    }
    if (newView === "teacher") {
      const sampleStaffClasses = sample.staffClasses.map((classInfo) => ({
        ...classInfo,
        id: classInfo.course,
      }));
      setStaffClasses(sampleStaffClasses);
      setRoster(sample.roster.map((student) => ({ ...student, classId: student.course })));
      setRosterError("");
    }
    setPage("dashboard");
  }

  // Assignment and announcement queries already limit data to accessible classes.
  const visibleAssignments = assignments;
  const visibleAnnouncements = announcements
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
        {classError && <p className="field-error" role="alert">{classError}</p>}
        {creatureError && <p className="field-error" role="alert">{creatureError}</p>}
        {rosterError && <p className="field-error" role="alert">{rosterError}</p>}
        {assignmentError && <p className="field-error" role="alert">{assignmentError}</p>}
        {announcementError && <p className="field-error" role="alert">{announcementError}</p>}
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
            classes={staffClasses}
            assignments={visibleAssignments}
            announcements={visibleAnnouncements}
            onCreateAssignment={createAssignment}
            onNavigate={setPage}
          />
        )}

        {page === "students" && view === "teacher" && (
          <Roster classes={staffClasses} roster={roster} stages={sample.creatureStages} />
        )}

        {page === "announcements" && (
          <Announcements
            announcements={visibleAnnouncements}
            onMarkRead={markRead}
            onMarkAllRead={markAllRead}
            canPost={isStaff}
            classes={staffClasses}
            onPost={createAnnouncement}
          />
        )}

        {/* Pass live account values; flag fallback classes so sample progress is not shown as real */}
        {page === "profile" && (
          <Profile
            view={view}
            student={{ streak }}
            profile={{
              fullName: name || user.email,
              email: user.email,
              role,
              memberSince: user.created_at,
              completed,
            }}
            userId={user.id}
            onRename={rename}
            points={points}
            stages={sample.creatureStages}
            classes={myClasses}
            classProgressAvailable={!sampleClassesActive}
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
