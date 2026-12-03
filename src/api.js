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

