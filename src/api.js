import {supabase} from "./SupabaseClient.js";

// Sign-Up, adds email + password to Supabase table
export async function signUp(email, password, name){
  // Supabase answers with data and an error (null if there isn't any)
  const {data, error}= await supabase.auth.signUp({email, password});
  // If Supabase returns an error, return it to user
  if (error){
    return error.message;
  }
  // Inserts row with info into profiles table
  const result= await supabase.from("profiles").insert({id: data.user.id, display_name: name});
  if (result.error){
    return result.error.message;
  }
  return null;
}

// Login, checks for email and password
export async function login(email, password){
  // Supabase answers with error or null
  const {error}= await supabase.auth.signInWithPassword({email, password});
  // If Supabase returns an error, return it to user
  if (error){
    return error.message;
  }
  return null;
}

// Create the profile row after login if signup or confirmation did not create it.
export async function ensureProfile(userId, email) {
  // Look for a profile that belongs to the user who just logged in.
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  // Stop if the profile lookup failed so we do not try to insert blindly.
  if (error) {
    console.error(error);
    return error.message;
  }

  // A profile already exists, so there is nothing else to create.
  if (data) {
    return null;
  }

  // Use the email name as a starter display name, capped at the database's 25-character limit.
  const emailName = email ? email.split("@")[0].slice(0, 25) : "";
  const displayName = emailName || "New Student";

  // Create the missing profile using the authenticated user's ID.
  const result = await supabase
    .from("profiles")
    .insert({
      id: userId,
      display_name: displayName,
    });

  // Return the database error so the caller can stop loading progress.
  if (result.error) {
    console.error(result.error);
    return result.error.message;
  }

  // Return null to signal that the profile check and creation succeeded.
  return null;
}

// Logout function, removes login
export async function logout(){
  await supabase.auth.signOut();
}

// Get the logged-in user's profile and progress values from the user_progress view.
export async function getProgress() {
  const { data, error } = await supabase
    .from("user_progress")
    .select("display_name, points, role, current_streak, tasks_done")
    .single();

  if (error) {
    console.error(error);
    return null;
  }

  // Convert the database column names into the shorter names used by React.
  return {
    name: data.display_name,
    points: data.points ?? 0,
    role: data.role,
    streak: data.current_streak ?? 0,
    completed: data.tasks_done ?? 0,
  };
}

// Update user's display name in profiles table when changed
export async function updateName(userId, newName){
  const {error}= await supabase.from("profiles").update({display_name: newName}).eq("id", userId);
  if(error){
    return error.message;
  }
  return null;
}

// Achievements. Check if logged in user has earned them.
export async function getAchievements(){
  const {data, error}= await supabase.from("user_achievements").select("*").order("level_up");
  if(error){
    console.error(error);
    return [];
  }
  return data.map(function (a) {
    return {
      id: a.name,
      icon: "★",
      name: a.name,
      description: a.description,
      earned: a.earned === true,
    };
  });
}

// Load assignments from classes the signed-in user is allowed to see
export async function getAssignments(userId) {
  // Supabase only returns classes user is allowed to access
  const { data: classes, error: classesError } = await supabase
    .from("classes")
    .select("id, course_code");

  // Error message
  if (classesError) {
    throw new Error(classesError.message);
  }

  // Do not load assignments if the user is not enrolled in any classes
  if (classes.length === 0) {
    return [];
  }

  // Keep the class IDs for the task query and the course codes for display
  const classIds = classes.map((classInfo) => classInfo.id);
  const courseByClassId = new Map(
    classes.map((classInfo) => [classInfo.id, classInfo.course_code])
  );

  // Get the assignments for those classes, with the soonest due date first
  const { data: tasks, error: tasksError } = await supabase
    .from("tasks")
    .select("id, class_id, title, points, due_at")
    .in("class_id", classIds)
    .order("due_at");

  // Error message if Supabase fails
  if (tasksError) {
    throw new Error(tasksError.message);
  }

  // No completion lookup for no assignments, return empty
  if (tasks.length === 0) {
    return [];
  }

  // Load this user's completed task IDs so each assignment can show its status
  const { data: completions, error: completionsError } = await supabase
    .from("completion")
    .select("task_id")
    .eq("user_id", userId)
    .in("task_id", tasks.map((task) => task.id));

  if (completionsError) {
    throw new Error(completionsError.message);
  }

  // Check if each task was completed
  const completedTaskIds = new Set(completions.map((completion) => completion.task_id));

  // Compare dates at midnight so dueInDays counts calendar days, not hours
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Match assignment list with frontend
  return tasks.map((task) => {
    const dueDate = new Date(task.due_at);
    dueDate.setHours(0, 0, 0, 0);

    return {
      id: task.id,
      title: task.title,
      course: courseByClassId.get(task.class_id),
      points: task.points,
      dueInDays: Math.round((dueDate - today) / millisecondsPerDay),
      done: completedTaskIds.has(task.id),
    };
  });
}

// Load classes the user teaches or helps with
export async function getStaffClasses(userId) {
  // Supabase only returns classes this user can access
  // The member roles show which classes they help with as a TA
  const { data, error } = await supabase
    .from("classes")
    .select("id, course_code, name, instructor_id, class_members(role)")
    .order("course_code");

  if (error) {
    throw new Error(error.message);
  }

  // Keep classes they teach or help with, and count the students in each one
  return data
    .filter((classInfo) =>
      classInfo.instructor_id === userId
      || (classInfo.class_members ?? []).some((member) => member.role === "ta")
    )
    .map((classInfo) => ({
      id: classInfo.id,
      course: classInfo.course_code,
      name: classInfo.name,
      students: (classInfo.class_members ?? []).filter((member) => member.role === "student").length,
    }));
}

// Load the classes this student belongs to
export async function getStudentClasses() {
  const { data, error } = await supabase
    .from("classes")
    .select("id, course_code, name, class_members(creature)")
    .order("course_code");

  if (error) {
    throw new Error(error.message);
  }

  const { data: progress, error: progressError } = await supabase.rpc(
    "get_student_class_progress"
  );
  if (progressError) {
    throw new Error(progressError.message);
  }

  const progressByClassId = new Map(
    progress.map((classProgress) => [classProgress.class_id, classProgress])
  );

  // Match the class shape used by the student pages
  return data.map((classInfo) => {
    const classProgress = progressByClassId.get(classInfo.id);
    if (!classProgress) {
      throw new Error(`Progress could not be loaded for ${classInfo.course_code}`);
    }

    return {
      id: classInfo.id,
      course: classInfo.course_code,
      name: classInfo.name,
      onTime: classProgress.on_time,
      total: classProgress.total,
      creature: classInfo.class_members?.[0]?.creature ?? null,
      points: classProgress.points,
    };
  });
}

// Save this student's creature choice for one class
export async function setClassCreature(userId, classId, creatureId) {
  const { data, error } = await supabase
    .from("class_members")
    .update({ creature: creatureId })
    .eq("class_id", classId)
    .eq("user_id", userId)
    .select("class_id");

  if (error) {
    throw new Error(error.message);
  }
  if (data.length === 0) {
    throw new Error("The creature choice could not be saved for this class");
  }
}

// Load student names for the classes this staff member can see
export async function getClassRoster(classes) {
  const classIds = classes.map((classInfo) => classInfo.id);
  if (classIds.length === 0) {
    return [];
  }

  // Get student memberships from the selected classes
  const { data: memberships, error: membershipsError } = await supabase
    .from("class_members")
    .select("class_id, user_id, creature")
    .in("class_id", classIds)
    .eq("role", "student");

  if (membershipsError) {
    throw new Error(membershipsError.message);
  }
  if (memberships.length === 0) {
    return [];
  }

  // Get the display names for those students
  const studentIds = [...new Set(memberships.map((member) => member.user_id))];
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", studentIds);

  if (profilesError) {
    throw new Error(profilesError.message);
  }
  if (profiles.length !== studentIds.length) {
    throw new Error("Some student profiles could not be loaded for this roster");
  }

  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const courseByClassId = new Map(classes.map((classInfo) => [classInfo.id, classInfo.course]));

  // Get progress totals for each class through the staff-checked database function
  const classProgressLists = await Promise.all(
    classes.map(async (classInfo) => {
      const { data, error } = await supabase.rpc("get_class_student_progress", {
        target_class_id: classInfo.id,
      });

      if (error) {
        throw new Error(error.message);
      }

      return data.map((progress) => ({
        ...progress,
        classId: classInfo.id,
      }));
    })
  );

  const progressByClassAndStudent = new Map();
  classProgressLists.forEach((progressList) => {
    progressList.forEach((progress) => {
      progressByClassAndStudent.set(
        `${progress.classId}:${progress.student_id}`,
        progress
      );
    });
  });

  // Combine each student's name with their progress for that class
  return memberships.map((member) => {
    const progress = progressByClassAndStudent.get(`${member.class_id}:${member.user_id}`);
    if (!progress) {
      throw new Error("Student progress could not be loaded for this class");
    }

    return {
      id: member.user_id,
      classId: member.class_id,
      course: courseByClassId.get(member.class_id),
      name: profileById.get(member.user_id).display_name,
      creature: member.creature,
      points: progress.points,
      onTime: progress.on_time,
      total: progress.total,
    };
  });
}

// Save or undo a student's completion using the database functions.
export async function setAssignmentComplete(taskId, isDone) {
  let result;
  if (isDone) {
    result = await supabase.rpc("complete_task", { task_complete_id: taskId });
  } else {
    result = await supabase.rpc("uncomplete_task", { task_uncomplete_id: taskId });
  }

  const { data, error } = result;

  if (error) {
    throw new Error(error.message);
  }
  if (data === null || data === false) {
    throw new Error("The assignment could not be updated for this class.");
  }
}

// Save the assignment using the class ID selected in the form.
export async function createAssignment(classId, { title, dueDate, points }) {
  const dueAt = new Date(`${dueDate}T23:59:59`).toISOString();
  const { error } = await supabase.from("tasks").insert({
    class_id: classId,
    title,
    points,
    due_at: dueAt,
  });

  if (error) {
    throw new Error(error.message);
  }
}

// Load announcements for this user's classes and add their read status
export async function getAnnouncements(userId) {
  // Get the course codes for classes this user can access
  // Supabase only returns classes allowed by the class access rules
  const { data: classes, error: classesError } = await supabase
    .from("classes")
    .select("course_code");

  // Error, not loading list
  if (classesError) {
    throw new Error(classesError.message);
  }

  // No classes, no announcements, return an empty list
  if (classes.length === 0) {
    return [];
  }

  // Remove repeated course codes so each course is only searched once
  const courses = [...new Set(classes.map((classInfo) => classInfo.course_code))];

  // Get announcements for those courses, with pinned posts and newer posts first
  const { data: posts, error: postsError } = await supabase
    .from("announcements")
    .select("id, course, title, body, author_id, created_at, pinned")
    .in("course", courses)
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false });

  // Stop here if the announcements could not be loaded
  if (postsError) {
    throw new Error(postsError.message);
  }

  // Skip the read-status lookup when there are no announcements to show
  if (posts.length === 0) {
    return [];
  }

  // Get this user's read records for the announcements we just loaded
  const { data: reads, error: readsError } = await supabase
    .from("announcement_reads")
    .select("announcement_id")
    .eq("user_id", userId)
    .in("announcement_id", posts.map((post) => post.id));

  // Stop here if the read records could not be loaded
  if (readsError) {
    throw new Error(readsError.message);
  }

  // Store read announcement IDs in a Set so each post can be checked quickly
  const readIds = new Set(reads.map((read) => read.announcement_id));

  // Convert database fields into the names and values used by the app
  return posts.map((post) => ({
    id: post.id,
    course: post.course,
    title: post.title,
    body: post.body,
    author: post.author_id === userId ? "You" : "Class staff",
    postedAgo: timeSince(post.created_at),
    pinned: post.pinned,
    read: readIds.has(post.id),
  }));
}

// Turn an announcement date into a short label for the page
function timeSince(createdAt) {
  // Work out how many minutes have passed since the post was created
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));

  // Show minutes for recent posts
  if (minutes < 60) return `${minutes}m ago`;

  // Show hours once an hour or more has passed
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  // Show days for older posts, using a word for exactly one day
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

// Save an announcement and record the signed-in user as its author
export async function createAnnouncement(userId, { course, title, body, pinned }) {
  // Insert the form values and the user's ID into the announcements table
  const { error } = await supabase.from("announcements").insert({
    course,
    title,
    body,
    pinned,
    author_id: userId,
  });

  // Error, Supabase could not save
  if (error) {
    throw new Error(error.message);
  }
}

// Save that this user has read one announcement
export async function markAnnouncementRead(announcementId, userId) {
  // Store the announcement and user together as one read record
  const { error } = await supabase
    .from("announcement_reads")
    .upsert(
      { announcement_id: announcementId, user_id: userId },
      // Reuse the same record if this user already marked the post as read
      { onConflict: "announcement_id,user_id" }
    );

  // Error, Supbase could not read statue
  if (error) {
    throw new Error(error.message);
  }
}

// Save read status for all unread announcements at once
export async function markAnnouncementsRead(announcementIds, userId) {
  // Nothing needs to be saved when there are no unread announcements
  if (announcementIds.length === 0) {
    return;
  }

  // Make one read record for each announcement and save them together
  const { error } = await supabase
    .from("announcement_reads")
    .upsert(
      announcementIds.map((announcementId) => ({
        announcement_id: announcementId,
        user_id: userId,
      })),
      // Reuse existing records instead of creating duplicates
      { onConflict: "announcement_id,user_id" }
    );

  // Let the page know if Supabase could not save the read statuses
  if (error) {
    throw new Error(error.message);
  }
}

