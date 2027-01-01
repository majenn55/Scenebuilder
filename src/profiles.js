// Profiles and saved work, kept in this browser's localStorage. A profile never has a password.
const PROFILES_KEY = "dth_users";
const CURRENT_KEY = "dth_current_user";
const dataKey = (profileId) => `dth_data_${profileId}`;
const emptyData = () => ({ scenes: [], passport: [], museum: [] });

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function writeJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();

export function getProfiles() {
  const profiles = readJSON(PROFILES_KEY);
  return Array.isArray(profiles) ? profiles : [];
}
export function getCurrentProfile() { return readJSON(CURRENT_KEY); }
export function setCurrentProfile(profile) { writeJSON(CURRENT_KEY, profile); }
export function clearCurrentProfile() { localStorage.removeItem(CURRENT_KEY); }

export function getProfileData(profileId) { return readJSON(dataKey(profileId)) || emptyData(); }
export function saveProfileData(profileId, data) { writeJSON(dataKey(profileId), data); }

// Returns { profile } when it works, or { error } with words to show the person.
export function createProfile(name) {
  const displayName = name.trim();
  if (!displayName) return { error: "Type a name to get started." };
  const profiles = getProfiles();
  if (profiles.some(p => sameName(p.displayName, displayName))) {
    return { error: `There's already a ${displayName} here. Try adding a letter, like ${displayName} B.` };
  }
  const profile = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    displayName,
    role: "student",
    createdAt: new Date().toISOString(),
  };
  writeJSON(PROFILES_KEY, [...profiles, profile]);
  saveProfileData(profile.id, emptyData());
  return { profile };
}

// Earlier versions saved each account with a username and a plain-text password, in both keys above.
// This turns those accounts into profiles. It keeps each id, because the id is what links a person
// to their drawings, and it never touches the drawings themselves. Safe to run on every start.
export function removeSavedPasswords() {
  const accounts = getProfiles().filter(a => a && a.id);
  const current = getCurrentProfile();
  if (current?.id && !accounts.some(a => a.id === current.id)) accounts.push(current);

  const nameOf = (a) => String(a.displayName || a.username || "Historian");
  const profiles = accounts.map(a => {
    const name = nameOf(a);
    const shared = accounts.some(other => other !== a && sameName(nameOf(other), name));
    // Two people could share a name when usernames told them apart, so keep the username there.
    const profile = { ...a, displayName: shared && a.username ? `${name} (${a.username})` : name };
    delete profile.username;
    delete profile.password;
    return profile;
  });

  if (localStorage.getItem(PROFILES_KEY) !== null || profiles.length > 0) writeJSON(PROFILES_KEY, profiles);
  if (localStorage.getItem(CURRENT_KEY) !== null) {
    const open = profiles.find(p => p.id === current?.id);
    if (open) setCurrentProfile(open);
    else clearCurrentProfile();
  }
}
