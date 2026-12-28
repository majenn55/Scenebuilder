import { useState, useMemo, useEffect, useRef, createContext, useContext, Fragment } from "react";

// ==========================================
// PERSISTED STATE HOOK
// ==========================================
// Persisted state utility — available for future use
// Uses localStorage to persist state across sessions

// ==========================================
// RESPONSIVE HOOK
// ==========================================
function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" && window.innerWidth < breakpoint);
  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const handler = (e) => setIsMobile(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [breakpoint]);
  return isMobile;
}

// ==========================================
// THEME
// ==========================================
const themes = {
  light: {
    bg: "#FFF8F0", bgAlt: "#FFFDF7", bgCard: "#FFFFFF", bgInput: "#F8F3EC", bgHover: "#F0E8DC",
    border: "#E8D8C4", borderLight: "#F0E8DC", borderAccent: "#C4A77D",
    text: "#2C1810", textSecondary: "#5C4033", textMuted: "#8B7355", textFaint: "#B8A88A",
    primary: "#D35400", primaryLight: "#E67E22", primaryHover: "#E8650A", primaryText: "#FFFFFF",
    accent: "#2980B9", accentBg: "rgba(41,128,185,0.08)",
    success: "#27AE60", successBg: "rgba(39,174,96,0.1)", successText: "#1E8449",
    warning: "#F39C12", warningBg: "rgba(243,156,18,0.1)",
    danger: "#C0392B", dangerBg: "rgba(192,57,43,0.08)",
    gold: "#D4A017", goldBg: "rgba(212,160,23,0.12)",
    shadow: "0 2px 8px rgba(44,24,16,0.06)", shadowLg: "0 8px 32px rgba(44,24,16,0.1)",
    canvasBg: "#FFF9F0",
  },
};

const ThemeContext = createContext();
const useTheme = () => useContext(ThemeContext);

// ==========================================
// SCENE DATA — 10 LAUNCH SCENES (PRD 5.1)
// ==========================================
const SCENES = [
  {
    id: "boston-tea-party",
    title: "The Boston Tea Party",
    period: "December 16, 1773",
    location: "Boston Harbor, Massachusetts",
    gradeBand: "5th",
    setter: "It is midnight in Boston Harbor. The moonlight catches the silhouettes of colonists disguised as Mohawk warriors, creeping aboard three British merchant ships loaded with tea.",
    prompt: "Draw what you see as a time-traveling reporter at the Boston Tea Party.",
    stamps: ["colonist", "ship", "tea_crate", "moon", "harbor", "torch", "flag", "barrel"],
    accuracyCriteria: [
      "Ships in Boston Harbor (3 ships: Dartmouth, Eleanor, Beaver)",
      "Colonists disguised as Mohawk — feathers, face paint",
      "Tea chests being thrown overboard",
      "Nighttime setting — moon and torches",
      "British flags or insignia on the ships",
    ],
    color: "#1B4D6E",
  },
  {
    id: "underground-railroad",
    title: "Underground Railroad Safe House",
    period: "1850s",
    location: "A farmhouse in Ohio",
    gradeBand: "5th",
    setter: "A lantern flickers in the window of a farmhouse on the outskirts of town — the secret signal that this stop on the Underground Railroad is safe tonight.",
    prompt: "Draw the scene inside or outside an Underground Railroad safe house.",
    stamps: ["lantern", "farmhouse", "quilt", "star", "person", "wagon", "tree", "candle"],
    accuracyCriteria: [
      "A safe house — could be farmhouse, barn, or church",
      "Lantern or candle in window as a signal",
      "Hidden space — false floor, cellar, or secret room",
      "Quilt with coded patterns (optional but historically debated)",
      "Night setting — secrecy was critical",
    ],
    color: "#2C3E50",
  },
  {
    id: "lewis-clark",
    title: "Lewis & Clark Expedition Camp",
    period: "1804–1806",
    location: "Along the Missouri River",
    gradeBand: "5th",
    setter: "Captain Lewis sketches a strange new plant in his journal while the Corps of Discovery sets up camp on the banks of the wide Missouri, surrounded by a landscape no European-American has mapped before.",
    prompt: "Draw the Lewis & Clark expedition camp along the Missouri River.",
    stamps: ["tent", "canoe", "river", "journal", "compass", "campfire", "eagle", "bison"],
    accuracyCriteria: [
      "Camp along a river (Missouri)",
      "Tents or shelters for the Corps of Discovery",
      "Canoes or boats (keelboat or pirogues)",
      "Journals, maps, or scientific instruments",
      "Wildlife — bison, eagles, prairie dogs",
    ],
    color: "#27AE60",
  },
  {
    id: "moon-landing",
    title: "Moon Landing",
    period: "July 20, 1969",
    location: "Sea of Tranquility, The Moon",
    gradeBand: "6th–8th",
    setter: "\"That's one small step for man, one giant leap for mankind.\" Commander Neil Armstrong's boot touches the powdery gray surface of the Moon as 600 million people watch on television back on Earth.",
    prompt: "Draw what the Moon Landing looked like on July 20, 1969.",
    stamps: ["astronaut", "lunar_module", "flag_us", "earth", "footprint", "moon_surface", "helmet", "antenna"],
    accuracyCriteria: [
      "Lunar Module (Eagle) on the Moon's surface",
      "Astronaut in spacesuit (Neil Armstrong or Buzz Aldrin)",
      "American flag planted on the surface",
      "Gray, cratered Moon surface",
      "Earth visible in the black sky",
    ],
    color: "#2C3E50",
  },
  {
    id: "ellis-island",
    title: "Ellis Island Arrival",
    period: "Early 1900s",
    location: "Ellis Island, New York Harbor",
    gradeBand: "5th",
    setter: "After weeks at sea in a cramped ship, you finally see her through the fog — the Statue of Liberty. Thousands of immigrants clutch their bags and papers, hoping to start a new life in America.",
    prompt: "Draw the scene as immigrants arrive at Ellis Island in the early 1900s.",
    stamps: ["statue_liberty", "steamship", "suitcase", "family", "building", "flag_us", "bridge", "doctor"],
    accuracyCriteria: [
      "Statue of Liberty visible from the harbor",
      "Large steamship carrying immigrants",
      "Diverse group of immigrants with luggage and belongings",
      "Ellis Island main building (large red-brick structure)",
      "Long inspection lines or medical checks",
    ],
    color: "#8E6B3E",
  },
  {
    id: "civil-war-camp",
    title: "Civil War Battlefield Camp",
    period: "1861–1865",
    location: "A Union or Confederate camp",
    gradeBand: "6th–8th",
    setter: "The campfire crackles as soldiers write letters home by candlelight. Tomorrow they march again. A drum and fife sit silent beside a row of white tents stretching to the treeline.",
    prompt: "Draw a Civil War camp the night before a battle.",
    stamps: ["tent", "soldier", "campfire", "cannon", "flag_us", "flag_conf", "drum", "horse"],
    accuracyCriteria: [
      "Military tents (white canvas A-frame tents)",
      "Soldiers in Union blue or Confederate gray uniforms",
      "Campfire for warmth and cooking",
      "Military equipment — cannons, muskets, drums",
      "Flags (Union stars-and-stripes or Confederate)",
    ],
    color: "#5D6D7E",
  },
  {
    id: "columbian-exchange",
    title: "The Columbian Exchange",
    period: "Late 1400s–1500s",
    location: "A New World trading post",
    gradeBand: "6th–8th",
    setter: "A bustling market where two worlds meet for the first time. European traders spread out bolts of cloth and metal tools while Indigenous people display corn, tomatoes, and cacao — goods that will reshape the entire planet.",
    prompt: "Draw a market scene showing the Columbian Exchange — goods moving between the Old World and New World.",
    stamps: ["corn", "tomato", "horse", "ship", "trader", "cloth", "gold", "cacao"],
    accuracyCriteria: [
      "Market or trading post setting",
      "New World goods — corn, potatoes, tomatoes, cacao, tobacco",
      "Old World goods — horses, wheat, cattle, metal tools, cloth",
      "European and Indigenous people interacting",
      "Ships in the background (connection between continents)",
    ],
    color: "#D4A017",
  },
  {
    id: "ancient-rome",
    title: "Ancient Rome — A Day in the Forum",
    period: "100 CE",
    location: "The Roman Forum, Rome",
    gradeBand: "6th–8th",
    setter: "The Forum buzzes with life. Senators debate under marble columns, merchants hawk spices from distant provinces, and a street performer juggles near a towering statue of Emperor Trajan.",
    prompt: "Draw a busy day in the Roman Forum around 100 CE.",
    stamps: ["column", "senator", "merchant", "fountain", "arch", "statue", "chariot", "toga_person"],
    accuracyCriteria: [
      "Roman Forum — open public space with buildings",
      "Marble columns and arches (triumphal arch)",
      "Citizens in togas",
      "Market stalls or merchants",
      "Temples, statues, or government buildings",
    ],
    color: "#922B21",
  },
  {
    id: "silk-road",
    title: "The Silk Road — A Trading Post",
    period: "200 BCE – 1400 CE",
    location: "A caravanserai in Central Asia",
    gradeBand: "6th–8th",
    setter: "Camels groan under loads of silk, spices, and jade as a dusty caravan arrives at a walled trading post where merchants from China, Persia, India, and Rome haggle over treasures from across the known world.",
    prompt: "Draw a trading post along the Silk Road.",
    stamps: ["camel", "merchant", "silk", "spice", "wall", "tent", "map", "pottery"],
    accuracyCriteria: [
      "Caravanserai or walled trading post",
      "Camels (primary transport animal)",
      "Silk, spices, and luxury trade goods",
      "Diverse merchants from different cultures",
      "Desert or arid Central Asian landscape",
    ],
    color: "#B7950B",
  },
  {
    id: "wwii-homefront",
    title: "WWII Homefront",
    period: "1941–1945",
    location: "An American city or town",
    gradeBand: "5th",
    setter: "With the men overseas, women tie back their hair and step up to the factory floor. \"We Can Do It!\" posters line the walls as rivets fly and victory gardens grow in every backyard.",
    prompt: "Draw a scene from the American WWII homefront — a factory, victory garden, or neighborhood.",
    stamps: ["rosie", "factory", "garden", "poster", "flag_us", "radio", "ration_book", "airplane"],
    accuracyCriteria: [
      "Factory with women workers (Rosie the Riveter inspiration)",
      "Victory garden — vegetable garden at home",
      "Propaganda posters or war bonds",
      "Ration books or signs about rationing",
      "American flags showing patriotism",
    ],
    color: "#1A5276",
  },
];

// ==========================================
// STAMP CATALOG (PRD 5.2)
// ==========================================
const STAMP_CATALOG = {
  // People
  colonist: { icon: "\u{1F9D1}", label: "Colonist", category: "people" },
  person: { icon: "\u{1F9D1}", label: "Person", category: "people" },
  soldier: { icon: "\uD83D\uDC82", label: "Soldier", category: "people" },
  astronaut: { icon: "\u{1F9D1}\u200D\uD83D\uDE80", label: "Astronaut", category: "people" },
  merchant: { icon: "\u{1F9D1}\u200D\uD83D\uDCBC", label: "Merchant", category: "people" },
  senator: { icon: "\uD83D\uDC64", label: "Senator", category: "people" },
  family: { icon: "\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC67\u200D\uD83D\uDC66", label: "Family", category: "people" },
  trader: { icon: "\uD83E\uDD1D", label: "Trader", category: "people" },
  rosie: { icon: "\uD83D\uDCAA", label: "Rosie Worker", category: "people" },
  doctor: { icon: "\u{1FA7A}", label: "Doctor", category: "people" },
  toga_person: { icon: "\uD83C\uDFDB", label: "Roman Citizen", category: "people" },
  // Structures
  ship: { icon: "\u26F5", label: "Ship", category: "structures" },
  steamship: { icon: "\uD83D\uDEA2", label: "Steamship", category: "structures" },
  farmhouse: { icon: "\uD83C\uDFE0", label: "Farmhouse", category: "structures" },
  tent: { icon: "\u26FA", label: "Tent", category: "structures" },
  building: { icon: "\uD83C\uDFE2", label: "Building", category: "structures" },
  factory: { icon: "\uD83C\uDFED", label: "Factory", category: "structures" },
  arch: { icon: "\uD83C\uDFDB", label: "Arch", category: "structures" },
  column: { icon: "\uD83C\uDFDB", label: "Column", category: "structures" },
  wall: { icon: "\u{1F9F1}", label: "Wall", category: "structures" },
  lunar_module: { icon: "\uD83D\uDEF8", label: "Lunar Module", category: "structures" },
  bridge: { icon: "\uD83C\uDF09", label: "Bridge", category: "structures" },
  fountain: { icon: "\u26F2", label: "Fountain", category: "structures" },
  // Vehicles & Animals
  canoe: { icon: "\uD83D\uDEF6", label: "Canoe", category: "vehicles" },
  horse: { icon: "\uD83D\uDC34", label: "Horse", category: "vehicles" },
  chariot: { icon: "\uD83C\uDFC7", label: "Chariot", category: "vehicles" },
  camel: { icon: "\uD83D\uDC2A", label: "Camel", category: "vehicles" },
  wagon: { icon: "\uD83D\uDED2", label: "Wagon", category: "vehicles" },
  eagle: { icon: "\u{1F985}", label: "Eagle", category: "vehicles" },
  bison: { icon: "\u{1F9AC}", label: "Bison", category: "vehicles" },
  airplane: { icon: "\u2708\uFE0F", label: "Airplane", category: "vehicles" },
  // Objects
  tea_crate: { icon: "\uD83D\uDCE6", label: "Tea Crate", category: "objects" },
  lantern: { icon: "\uD83C\uDFEE", label: "Lantern", category: "objects" },
  candle: { icon: "\uD83D\uDD6F", label: "Candle", category: "objects" },
  torch: { icon: "\uD83D\uDD25", label: "Torch", category: "objects" },
  journal: { icon: "\uD83D\uDCD3", label: "Journal", category: "objects" },
  compass: { icon: "\u{1F9ED}", label: "Compass", category: "objects" },
  suitcase: { icon: "\u{1F9F3}", label: "Suitcase", category: "objects" },
  cannon: { icon: "\uD83D\uDCA3", label: "Cannon", category: "objects" },
  drum: { icon: "\u{1F941}", label: "Drum", category: "objects" },
  flag_us: { icon: "\uD83C\uDDFA\uD83C\uDDF8", label: "US Flag", category: "objects" },
  flag_conf: { icon: "\uD83C\uDFF4", label: "Flag", category: "objects" },
  corn: { icon: "\uD83C\uDF3D", label: "Corn", category: "objects" },
  tomato: { icon: "\uD83C\uDF45", label: "Tomato", category: "objects" },
  gold: { icon: "\u{1FA99}", label: "Gold", category: "objects" },
  cacao: { icon: "\u{1FAD8}", label: "Cacao", category: "objects" },
  cloth: { icon: "\u{1F9F5}", label: "Cloth", category: "objects" },
  silk: { icon: "\uD83C\uDF80", label: "Silk", category: "objects" },
  spice: { icon: "\u{1FAD9}", label: "Spices", category: "objects" },
  pottery: { icon: "\uD83C\uDFFA", label: "Pottery", category: "objects" },
  map: { icon: "\uD83D\uDDFA", label: "Map", category: "objects" },
  poster: { icon: "\uD83D\uDCCB", label: "Poster", category: "objects" },
  radio: { icon: "\uD83D\uDCFB", label: "Radio", category: "objects" },
  ration_book: { icon: "\uD83D\uDCD2", label: "Ration Book", category: "objects" },
  helmet: { icon: "\u26D1", label: "Helmet", category: "objects" },
  antenna: { icon: "\uD83D\uDCE1", label: "Antenna", category: "objects" },
  quilt: { icon: "\u{1F9F6}", label: "Quilt", category: "objects" },
  barrel: { icon: "\uD83D\uDEE2", label: "Barrel", category: "objects" },
  statue: { icon: "\uD83D\uDDFD", label: "Statue", category: "objects" },
  // Nature
  moon: { icon: "\uD83C\uDF19", label: "Moon", category: "nature" },
  star: { icon: "\u2B50", label: "Star", category: "nature" },
  tree: { icon: "\uD83C\uDF33", label: "Tree", category: "nature" },
  river: { icon: "\uD83C\uDF0A", label: "River", category: "nature" },
  campfire: { icon: "\uD83D\uDD25", label: "Campfire", category: "nature" },
  harbor: { icon: "\uD83C\uDF05", label: "Harbor", category: "nature" },
  moon_surface: { icon: "\uD83C\uDF11", label: "Moon Surface", category: "nature" },
  earth: { icon: "\uD83C\uDF0D", label: "Earth", category: "nature" },
  footprint: { icon: "\uD83D\uDC63", label: "Footprint", category: "nature" },
  garden: { icon: "\uD83C\uDF3B", label: "Garden", category: "nature" },
  statue_liberty: { icon: "\uD83D\uDDFD", label: "Statue of Liberty", category: "nature" },
};

// ==========================================
// LOGIN BACKGROUNDS — HISTORICAL EVENTS
// ==========================================
const LOGIN_BACKGROUNDS = [
  {
    title: "The Signing of the Declaration of Independence",
    year: "1776",
    figures: "John Hancock \u00b7 Benjamin Franklin \u00b7 Thomas Jefferson",
    gradient: "linear-gradient(135deg, #1A0F05 0%, #5C3317 40%, #8B6914 80%, #2C1810 100%)",
    illustration: "\u270D\uFE0F",
  },
  {
    title: "Cleopatra Meets Julius Caesar",
    year: "48 BCE",
    figures: "Cleopatra VII \u00b7 Julius Caesar",
    gradient: "linear-gradient(135deg, #0D0D2B 0%, #DAA520 50%, #1A0F00 100%)",
    illustration: "\uD83D\uDC51",
  },
  {
    title: "The Wright Brothers' First Flight",
    year: "1903",
    figures: "Orville Wright \u00b7 Wilbur Wright",
    gradient: "linear-gradient(135deg, #87CEEB 0%, #4682B4 40%, #1B3A5C 100%)",
    illustration: "\u2708\uFE0F",
  },
  {
    title: "Martin Luther King Jr. at the March on Washington",
    year: "1963",
    figures: "Martin Luther King Jr. \u00b7 250,000 marchers",
    gradient: "linear-gradient(135deg, #1A1A2E 0%, #16213E 40%, #0F3460 100%)",
    illustration: "\u270A",
  },
  {
    title: "Harriet Tubman on the Underground Railroad",
    year: "1850s",
    figures: "Harriet Tubman \u00b7 The North Star",
    gradient: "linear-gradient(135deg, #0A0A1A 0%, #1A1A3E 50%, #2C3E50 100%)",
    illustration: "\u2B50",
  },
  {
    title: "Neil Armstrong Steps onto the Moon",
    year: "1969",
    figures: "Neil Armstrong \u00b7 Buzz Aldrin \u00b7 Michael Collins",
    gradient: "linear-gradient(135deg, #0A0A0A 0%, #1A1A2E 40%, #2C3E50 80%, #1A1A2E 100%)",
    illustration: "\uD83D\uDE80",
  },
];

// ==========================================
// USER DATABASE HELPERS
// ==========================================
function getUserDB() {
  try { return JSON.parse(localStorage.getItem("dth_users") || "[]"); } catch { return []; }
}
function saveUserDB(users) { localStorage.setItem("dth_users", JSON.stringify(users)); }
function getUserData(userId) {
  try { return JSON.parse(localStorage.getItem(`dth_data_${userId}`) || '{"scenes":[],"passport":[],"museum":[]}'); }
  catch { return { scenes: [], passport: [], museum: [] }; }
}
function saveUserData(userId, data) { localStorage.setItem(`dth_data_${userId}`, JSON.stringify(data)); }

// ==========================================
// LOGIN SCREEN (PRD: historical background, multi-user, iPad icon)
// ==========================================
function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState("select");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [users] = useState(getUserDB);
  const isMobile = useIsMobile();
  const [bg] = useState(() => LOGIN_BACKGROUNDS[Math.floor(Math.random() * LOGIN_BACKGROUNDS.length)]);

  const handleCreate = () => {
    setError("");
    if (!displayName.trim() || !username.trim() || !password.trim()) { setError("All fields are required"); return; }
    if (username.trim().length < 3) { setError("Username must be at least 3 characters"); return; }
    const db = getUserDB();
    if (db.find(u => u.username === username.trim().toLowerCase())) { setError("Username already taken \u2014 try another"); return; }
    const user = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      username: username.trim().toLowerCase(),
      displayName: displayName.trim(),
      password,
      role: "student",
      createdAt: new Date().toISOString(),
    };
    saveUserDB([...db, user]);
    saveUserData(user.id, { scenes: [], passport: [], museum: [] });
    onLogin(user);
  };

  const handleSignIn = () => {
    setError("");
    const db = getUserDB();
    const user = db.find(u => u.username === username.trim().toLowerCase());
    if (!user) { setError("User not found"); return; }
    if (user.password !== password) { setError("Incorrect password"); return; }
    onLogin(user);
  };

  const s = {
    page: {
      minHeight: "100vh", background: bg.gradient, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", fontFamily: "'Georgia', serif",
      padding: isMobile ? 16 : 40, position: "relative", overflow: "hidden",
    },
    overlay: {
      position: "absolute", inset: 0,
      background: "radial-gradient(ellipse at 30% 70%, transparent 0%, rgba(0,0,0,0.5) 100%)",
      pointerEvents: "none",
    },
    card: {
      background: "rgba(255,253,247,0.96)", borderRadius: 20,
      padding: isMobile ? 24 : 36, width: isMobile ? "100%" : 400, maxWidth: "100%",
      boxShadow: "0 24px 80px rgba(0,0,0,0.35)", position: "relative", zIndex: 1,
      border: "1px solid rgba(212,165,116,0.25)",
    },
    input: {
      width: "100%", padding: "12px 16px", border: "1px solid #D4C5A9", borderRadius: 10,
      fontSize: 16, fontFamily: "'Georgia', serif", background: "#FFFDF7", color: "#2C1810",
      outline: "none", boxSizing: "border-box", marginBottom: 12,
    },
    btnPrimary: {
      width: "100%", padding: 14, background: "linear-gradient(135deg, #D35400, #E67E22)",
      color: "#FFF", border: "none", borderRadius: 10, fontSize: 16, fontFamily: "'Georgia', serif",
      fontWeight: "bold", cursor: "pointer", marginTop: 8, letterSpacing: 0.5,
    },
    btnSecondary: {
      width: "100%", padding: 12, background: "transparent", color: "#8B4513",
      border: "1px solid #D4C5A9", borderRadius: 10, fontSize: 14, fontFamily: "'Georgia', serif",
      cursor: "pointer", marginTop: 8,
    },
  };

  return (
    <div style={s.page}>
      <div style={s.overlay} />

      {/* Historical event header */}
      <div style={{ position: "relative", zIndex: 1, textAlign: "center", marginBottom: 28, color: "#F0E6D2" }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>{bg.illustration}</div>
        <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 4, opacity: 0.6, marginBottom: 6 }}>Drawn to History</div>
        <div style={{ fontSize: isMobile ? 18 : 22, fontWeight: "bold" }}>{bg.title}</div>
        <div style={{ fontSize: 13, opacity: 0.6, marginTop: 4 }}>{bg.year} &mdash; {bg.figures}</div>
      </div>

      <div style={s.card}>
        {mode === "select" && (
          <Fragment>
            <div style={{ fontSize: 26, fontWeight: "bold", color: "#2C1810", textAlign: "center", marginBottom: 4 }}>
              Welcome, Historian!
            </div>
            <div style={{ fontSize: 14, color: "#8B7355", textAlign: "center", marginBottom: 24, fontStyle: "italic" }}>
              Draw your way through history
            </div>

            {users.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: "#8B7355", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Returning Historians</div>
                {users.map((u, idx) => (
                  <div
                    key={u.id}
                    onClick={() => { setUsername(u.username); setMode("signin"); }}
                    style={{
                      display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                      border: "1px solid #D4C5A9", borderRadius: 12, cursor: "pointer",
                      background: "#FFFDF7", marginBottom: 8, transition: "all 0.15s",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = "#D35400"; e.currentTarget.style.background = "#FFF5EB"; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "#D4C5A9"; e.currentTarget.style.background = "#FFFDF7"; }}
                  >
                    <div style={{
                      width: 42, height: 42, borderRadius: "50%",
                      background: `hsl(${(idx * 55 + 15) % 360}, 50%, 40%)`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: "#FFF", fontSize: 18, fontWeight: "bold", flexShrink: 0,
                    }}>
                      {u.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 15, fontWeight: "bold", color: "#2C1810" }}>{u.displayName}</div>
                      <div style={{ fontSize: 12, color: "#8B7355" }}>@{u.username}</div>
                    </div>
                    <div style={{ fontSize: 20, color: "#B8A88A" }}>&#8250;</div>
                  </div>
                ))}
              </div>
            )}

            <button style={s.btnPrimary} onClick={() => setMode("create")}>Create New Account</button>
            {users.length > 0 && <button style={s.btnSecondary} onClick={() => { setUsername(""); setMode("signin"); }}>Sign In</button>}
          </Fragment>
        )}

        {mode === "signin" && (
          <Fragment>
            <div style={{ fontSize: 24, fontWeight: "bold", color: "#2C1810", textAlign: "center", marginBottom: 20 }}>Welcome Back</div>
            <input style={s.input} placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} autoFocus />
            <input style={s.input} placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSignIn()} />
            {error && <div style={{ color: "#C0392B", fontSize: 13, textAlign: "center", marginBottom: 8 }}>{error}</div>}
            <button style={s.btnPrimary} onClick={handleSignIn}>Sign In</button>
            <button style={s.btnSecondary} onClick={() => { setMode("select"); setError(""); }}>Back</button>
          </Fragment>
        )}

        {mode === "create" && (
          <Fragment>
            <div style={{ fontSize: 24, fontWeight: "bold", color: "#2C1810", textAlign: "center", marginBottom: 4 }}>New Historian</div>
            <div style={{ fontSize: 13, color: "#8B7355", textAlign: "center", marginBottom: 20, fontStyle: "italic" }}>Begin your journey through time</div>
            <input style={s.input} placeholder="Your Name" value={displayName} onChange={e => setDisplayName(e.target.value)} autoFocus />
            <input style={s.input} placeholder="Choose a Username" value={username} onChange={e => setUsername(e.target.value)} />
            <input style={s.input} placeholder="Create a Password" type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleCreate()} />
            {error && <div style={{ color: "#C0392B", fontSize: 13, textAlign: "center", marginBottom: 8 }}>{error}</div>}
            <button style={s.btnPrimary} onClick={handleCreate}>Start Exploring</button>
            <button style={s.btnSecondary} onClick={() => { setMode("select"); setError(""); }}>Back</button>
          </Fragment>
        )}
      </div>

      <div style={{ position: "relative", zIndex: 1, marginTop: 20, fontSize: 11, color: "rgba(240,230,210,0.35)" }}>
        Drawn to History v1.0 &mdash; Historical Scene Builder
      </div>
    </div>
  );
}

// ==========================================
// DRAWING CANVAS (PRD 5.2)
// ==========================================
function DrawingCanvas({ scene, onSubmit }) {
  const { t } = useTheme();
  const canvasRef = useRef(null);
  const [tool, setTool] = useState("pencil"); // pencil | brush | eraser
  const [color, setColor] = useState("#2C1810");
  const [brushSize, setBrushSize] = useState(3);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [placedStamps, setPlacedStamps] = useState([]);
  const [showHint, setShowHint] = useState(false);
  const [stampMode, setStampMode] = useState(null);
  const isMobile = useIsMobile();

  const COLORS = [
    "#2C1810", "#5C4033", "#8B4513", "#D35400", "#E67E22", "#F39C12",
    "#27AE60", "#2ECC71", "#2980B9", "#3498DB", "#8E44AD", "#C0392B",
    "#ECF0F1", "#BDC3C7", "#7F8C8D", "#1A1A1A",
  ];

  const cW = isMobile ? window.innerWidth - 32 : 700;
  const cH = isMobile ? 350 : 450;

  const saveToHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const data = canvas.toDataURL();
    setHistory(prev => {
      const newHist = [...prev];
      newHist.push(data);
      if (newHist.length > 20) newHist.shift();
      return newHist;
    });
    setHistoryIdx(prev => Math.min(prev + 1, 19));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = cW;
    canvas.height = cH;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFF9F0";
    ctx.fillRect(0, 0, cW, cH);
    saveToHistory();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const undo = () => {
    if (historyIdx <= 0) return;
    const newIdx = historyIdx - 1;
    setHistoryIdx(newIdx);
    const img = new Image();
    img.onload = () => {
      const ctx = canvasRef.current.getContext("2d");
      ctx.clearRect(0, 0, cW, cH);
      ctx.drawImage(img, 0, 0);
    };
    img.src = history[newIdx];
  };

  const redo = () => {
    if (historyIdx >= history.length - 1) return;
    const newIdx = historyIdx + 1;
    setHistoryIdx(newIdx);
    const img = new Image();
    img.onload = () => {
      const ctx = canvasRef.current.getContext("2d");
      ctx.clearRect(0, 0, cW, cH);
      ctx.drawImage(img, 0, 0);
    };
    img.src = history[newIdx];
  };

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDraw = (e) => {
    e.preventDefault();
    if (stampMode) {
      const pos = getPos(e);
      setPlacedStamps(prev => [...prev, { ...STAMP_CATALOG[stampMode], x: pos.x, y: pos.y, stampId: stampMode }]);
      setStampMode(null);
      return;
    }
    setIsDrawing(true);
    const ctx = canvasRef.current.getContext("2d");
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e) => {
    e.preventDefault();
    if (!isDrawing) return;
    const ctx = canvasRef.current.getContext("2d");
    const pos = getPos(e);
    ctx.lineWidth = tool === "brush" ? brushSize * 3 : tool === "eraser" ? 20 : brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = tool === "eraser" ? "#FFF9F0" : color;
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (isDrawing) { setIsDrawing(false); saveToHistory(); }
  };

  const handleSubmit = () => {
    const canvas = canvasRef.current;
    const dataURL = canvas.toDataURL("image/png");
    onSubmit({ image: dataURL, stamps: placedStamps, sceneId: scene.id });
  };

  const toolBtn = (id) => ({
    padding: "8px 12px", borderRadius: 8, cursor: "pointer", fontSize: 13,
    fontFamily: "'Georgia', serif", border: `1px solid ${tool === id ? t.primary : t.border}`,
    background: tool === id ? t.primaryLight || "#E67E22" : t.bgCard,
    color: tool === id ? "#FFF" : t.text, fontWeight: tool === id ? "bold" : "normal",
  });

  const sceneStamps = scene.stamps.map(id => ({ id, ...STAMP_CATALOG[id] })).filter(s => s.icon);

  return (
    <div>
      {/* Scene setter */}
      <div style={{
        background: `linear-gradient(135deg, ${scene.color}15, ${scene.color}08)`,
        border: `1px solid ${scene.color}30`, borderRadius: 12, padding: 16, marginBottom: 16,
      }}>
        <div style={{ fontSize: 13, color: scene.color, fontWeight: "bold", marginBottom: 4 }}>
          {scene.title} &mdash; {scene.period}
        </div>
        <div style={{ fontSize: 14, color: t.text, fontStyle: "italic", lineHeight: 1.5 }}>
          {scene.setter}
        </div>
        <div style={{ fontSize: 13, color: t.primary, marginTop: 8, fontWeight: "bold" }}>
          &ldquo;{scene.prompt}&rdquo;
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10, alignItems: "center" }}>
        <button style={toolBtn("pencil")} onClick={() => { setTool("pencil"); setStampMode(null); }}>Pencil</button>
        <button style={toolBtn("brush")} onClick={() => { setTool("brush"); setStampMode(null); }}>Brush</button>
        <button style={toolBtn("eraser")} onClick={() => { setTool("eraser"); setStampMode(null); }}>Eraser</button>
        <div style={{ width: 1, height: 28, background: t.border, margin: "0 4px" }} />
        <button onClick={undo} style={{ ...toolBtn("_undo"), border: `1px solid ${t.border}`, background: t.bgCard, color: t.text }} disabled={historyIdx <= 0}>Undo</button>
        <button onClick={redo} style={{ ...toolBtn("_redo"), border: `1px solid ${t.border}`, background: t.bgCard, color: t.text }} disabled={historyIdx >= history.length - 1}>Redo</button>
        <div style={{ width: 1, height: 28, background: t.border, margin: "0 4px" }} />
        <label style={{ fontSize: 12, color: t.textMuted, display: "flex", alignItems: "center", gap: 4 }}>
          Size:
          <input type="range" min={1} max={10} value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} style={{ width: 60 }} />
        </label>
      </div>

      {/* Color palette */}
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 }}>
        {COLORS.map(c => (
          <div
            key={c}
            onClick={() => { setColor(c); if (tool === "eraser") setTool("pencil"); setStampMode(null); }}
            style={{
              width: 24, height: 24, borderRadius: 6, background: c, cursor: "pointer",
              border: color === c ? "3px solid #D35400" : "2px solid #E8D8C4",
              boxSizing: "border-box",
            }}
          />
        ))}
      </div>

      {/* Canvas */}
      <div style={{ position: "relative", display: "inline-block", borderRadius: 8, overflow: "hidden", border: `2px solid ${t.border}` }}>
        <canvas
          ref={canvasRef}
          style={{ display: "block", cursor: stampMode ? "crosshair" : (tool === "eraser" ? "cell" : "crosshair"), touchAction: "none" }}
          onMouseDown={startDraw} onMouseMove={draw} onMouseUp={endDraw} onMouseLeave={endDraw}
          onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={endDraw}
        />
        {/* Placed stamps overlay */}
        {placedStamps.map((st, i) => (
          <div key={i} style={{ position: "absolute", left: st.x - 16, top: st.y - 16, fontSize: 28, pointerEvents: "none", userSelect: "none" }}>
            {st.icon}
          </div>
        ))}
        {stampMode && (
          <div style={{
            position: "absolute", top: 8, left: "50%", transform: "translateX(-50%)",
            background: "rgba(211,84,0,0.9)", color: "#FFF", padding: "4px 14px", borderRadius: 20,
            fontSize: 12, fontFamily: "'Georgia', serif",
          }}>
            Click canvas to place {STAMP_CATALOG[stampMode]?.label} stamp
          </div>
        )}
      </div>

      {/* Stamp library */}
      <div style={{ marginTop: 12 }}>
        <div style={{ fontSize: 13, fontWeight: "bold", color: t.text, marginBottom: 8 }}>
          Stamp Library &mdash; click a stamp, then click the canvas to place it
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {sceneStamps.map(st => (
            <button
              key={st.id}
              onClick={() => setStampMode(stampMode === st.id ? null : st.id)}
              style={{
                padding: "6px 10px", borderRadius: 8, cursor: "pointer",
                border: `1px solid ${stampMode === st.id ? t.primary : t.border}`,
                background: stampMode === st.id ? t.goldBg || "#FFF5EB" : t.bgCard,
                fontSize: 13, fontFamily: "'Georgia', serif",
                display: "flex", alignItems: "center", gap: 4,
              }}
            >
              <span style={{ fontSize: 18 }}>{st.icon}</span>
              <span style={{ fontSize: 11, color: t.textSecondary }}>{st.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Hint toggle */}
      <div style={{ marginTop: 12, display: "flex", gap: 12, alignItems: "center" }}>
        <button
          onClick={() => setShowHint(!showHint)}
          style={{
            padding: "8px 16px", borderRadius: 8, cursor: "pointer",
            border: `1px solid ${t.accent}`, background: showHint ? t.accentBg : "transparent",
            color: t.accent, fontSize: 13, fontFamily: "'Georgia', serif",
          }}
        >
          {showHint ? "Hide Hint" : "Show Hint"}
        </button>

        <button
          onClick={handleSubmit}
          style={{
            padding: "10px 24px", borderRadius: 10, cursor: "pointer", border: "none",
            background: "linear-gradient(135deg, #D35400, #E67E22)", color: "#FFF",
            fontSize: 15, fontFamily: "'Georgia', serif", fontWeight: "bold", letterSpacing: 0.5,
          }}
        >
          Show My Scene to the Historian
        </button>
      </div>

      {showHint && (
        <div style={{
          marginTop: 12, padding: 16, background: t.accentBg, border: `1px solid ${t.accent}30`,
          borderRadius: 10, fontSize: 13, color: t.textSecondary, lineHeight: 1.6,
        }}>
          <strong>Historical hints for your drawing:</strong>
          <ul style={{ margin: "8px 0 0 16px", padding: 0 }}>
            {scene.accuracyCriteria.map((c, i) => <li key={i} style={{ marginBottom: 4 }}>{c}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

// ==========================================
// AI COMPANION — "THE HISTORIAN" (PRD 5.3)
// ==========================================
function HistorianCompanion({ scene, drawingData, onContinue }) {
  const { t } = useTheme();
  const [followUp, setFollowUp] = useState("");
  const [followUpResponse, setFollowUpResponse] = useState("");
  const [askedFollowUp, setAskedFollowUp] = useState(false);

  const stampNames = drawingData.stamps.map(s => s.label);

  const generateResponse = useMemo(() => {
    const observations = [
      `I can see you've placed some interesting elements in your scene! ${stampNames.length > 0 ? `I notice you included ${stampNames.slice(0, 3).join(", ")} \u2014 nice choices for ${scene.title}.` : "Your freehand drawing shows real creativity!"}`,
    ];
    const facts = {
      "boston-tea-party": "Here's something cool: the colonists dumped 342 chests of tea that night \u2014 worth about $1.7 million in today's money! And they actually swept the ships' decks clean afterward, replacing a broken padlock. They only wanted to destroy the tea, nothing else.",
      "underground-railroad": "Did you know? Harriet Tubman made 13 trips back to the South and rescued about 70 enslaved people. She never lost a single passenger on the Underground Railroad and later said, \"I never ran my train off the track and I never lost a passenger.\"",
      "lewis-clark": "Here's a surprising fact: the expedition brought 30 gallons of whiskey, 193 pounds of soup mix, and one air rifle! They also met Sacagawea, a Lemhi Shoshone woman who became essential to the journey's success \u2014 she's now on the U.S. dollar coin.",
      "moon-landing": "Something amazing: Neil Armstrong's first step was actually off a ladder onto a footpad, then onto the Moon. The astronauts left behind a plaque that reads: \"We came in peace for all mankind.\" Their footprints are still there today because the Moon has no wind!",
      "ellis-island": "Here's something you might not know: doctors at Ellis Island could spot health issues in just 6 seconds per person! They used chalk marks on clothing \u2014 an \"H\" for heart problems, \"E\" for eyes, \"X\" for mental disability. About 2% of arrivals were turned away.",
      "civil-war-camp": "A surprising fact: soldiers spent only a small portion of their time fighting. Most of camp life was drilling, cooking, writing letters, and playing cards. Coffee was so important to Union soldiers that some historians say it helped win the war!",
      "columbian-exchange": "Did you know the Columbian Exchange changed dinner tables forever? Before Columbus, there were no tomatoes in Italy, no potatoes in Ireland, no chili peppers in India, and no oranges in Florida. The exchange reshaped world cuisine!",
      "ancient-rome": "Here's something cool: the Roman Forum was so crowded that Julius Caesar actually banned wheeled vehicles during daytime hours \u2014 ancient traffic laws! The Forum also had a sewage system called the Cloaca Maxima that still functions today, over 2,500 years later.",
      "silk-road": "A fascinating fact: silk was so valuable that Roman senators tried to ban it because too much gold was flowing to China! Merchants on the Silk Road didn't usually travel the whole route \u2014 goods changed hands many times, with each trader covering just one section.",
      "wwii-homefront": "Something amazing: during WWII, Americans planted over 20 million victory gardens that produced up to 40% of all vegetables consumed in the U.S.! And \"Rosie the Riveter\" wasn't one real person \u2014 she represented the 6 million women who entered the workforce.",
    };
    const missingHints = {
      "boston-tea-party": "I wonder... what did Boston Harbor look like that night? Were there ships? What about the tea chests \u2014 where did they end up?",
      "underground-railroad": "Tell me more... what signals might people have used to know a house was safe? Was there something in the window, perhaps?",
      "lewis-clark": "What about their journey on the water? The Corps traveled mostly by boat \u2014 I wonder what kind of vessels they used on the Missouri River...",
      "moon-landing": "I'm curious \u2014 what did the lunar module look like when it landed? And what might you see if you looked up from the Moon's surface?",
      "ellis-island": "What about the journey itself? How did millions of immigrants cross the ocean to reach Ellis Island?",
      "civil-war-camp": "I'm thinking about the sounds of camp... were there any instruments? Music was a huge part of soldier life!",
      "columbian-exchange": "How did these goods travel between the continents? What connected the Old World to the New?",
      "ancient-rome": "What kinds of buildings surrounded the Forum? The Romans were incredible architects...",
      "silk-road": "What animals carried all those heavy goods across the desert? The Silk Road had some amazing pack animals!",
      "wwii-homefront": "Where did people get their news about the war? There was something in every living room that kept families connected to events overseas...",
    };
    return {
      observation: observations[0],
      fact: facts[scene.id] || "Every historical moment has layers of fascinating details waiting to be discovered!",
      hint: missingHints[scene.id] || "What else might you add to bring this moment in history to life?",
    };
  }, [scene, stampNames]);

  const handleFollowUp = () => {
    if (!followUp.trim() || askedFollowUp) return;
    setAskedFollowUp(true);
    setFollowUpResponse(`Great question! "${followUp.trim()}" \u2014 That's exactly the kind of thinking a real historian does. During ${scene.title} (${scene.period}), people experienced events very differently than we imagine today. Keep exploring and drawing \u2014 every detail you add teaches you something new about this moment in time.`);
  };

  return (
    <div style={{
      background: `linear-gradient(135deg, ${t.goldBg || "rgba(212,160,23,0.08)"}, ${t.bgCard})`,
      border: `1px solid ${t.gold || "#D4A017"}30`,
      borderRadius: 16, padding: 20, marginTop: 20,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div style={{
          width: 48, height: 48, borderRadius: "50%",
          background: "linear-gradient(135deg, #D4A017, #F39C12)", display: "flex",
          alignItems: "center", justifyContent: "center", fontSize: 24,
        }}>
          {"\uD83C\uDF93"}
        </div>
        <div>
          <div style={{ fontSize: 18, fontWeight: "bold", color: t.text }}>The Historian</div>
          <div style={{ fontSize: 12, color: t.textMuted, fontStyle: "italic" }}>Your AI companion</div>
        </div>
      </div>

      <div style={{ fontSize: 14, color: t.text, lineHeight: 1.7, marginBottom: 12 }}>
        {generateResponse.observation}
      </div>
      <div style={{ fontSize: 14, color: t.text, lineHeight: 1.7, marginBottom: 12 }}>
        {generateResponse.fact}
      </div>
      <div style={{ fontSize: 14, color: t.accent, lineHeight: 1.7, fontStyle: "italic" }}>
        {generateResponse.hint}
      </div>

      {/* Follow-up question */}
      {!askedFollowUp && (
        <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
          <input
            value={followUp}
            onChange={e => setFollowUp(e.target.value)}
            placeholder="Ask the Historian a question..."
            onKeyDown={e => e.key === "Enter" && handleFollowUp()}
            style={{
              flex: 1, padding: "10px 14px", border: `1px solid ${t.border}`, borderRadius: 10,
              fontSize: 14, fontFamily: "'Georgia', serif", background: t.bgCard, color: t.text,
              outline: "none",
            }}
          />
          <button onClick={handleFollowUp} style={{
            padding: "10px 16px", background: t.gold || "#D4A017", color: "#FFF", border: "none",
            borderRadius: 10, fontSize: 13, fontFamily: "'Georgia', serif", cursor: "pointer", fontWeight: "bold",
          }}>Ask</button>
        </div>
      )}
      {followUpResponse && (
        <div style={{ marginTop: 12, padding: 14, background: t.bgCard, borderRadius: 10, border: `1px solid ${t.border}`, fontSize: 14, color: t.text, lineHeight: 1.6 }}>
          {followUpResponse}
        </div>
      )}

      <div style={{ marginTop: 16, display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button
          onClick={onContinue}
          style={{
            padding: "10px 20px", background: "linear-gradient(135deg, #D35400, #E67E22)",
            color: "#FFF", border: "none", borderRadius: 10, fontSize: 14,
            fontFamily: "'Georgia', serif", cursor: "pointer", fontWeight: "bold",
          }}
        >
          Save to My Museum &rarr;
        </button>
      </div>
    </div>
  );
}

// ==========================================
// SCENE LIBRARY — HOME VIEW (PRD 5.1)
// ==========================================
function SceneLibrary({ onSelectScene, completedScenes }) {
  const { t } = useTheme();
  const isMobile = useIsMobile();
  const [filter, setFilter] = useState("all");

  const filtered = filter === "all" ? SCENES : SCENES.filter(s => s.gradeBand === filter);

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 24, fontWeight: "bold", color: t.text, marginBottom: 4 }}>Scene Library</div>
        <div style={{ fontSize: 14, color: t.textMuted }}>Pick a scene and draw your way through history</div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {["all", "5th", "6th\u20138th"].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: "6px 16px", borderRadius: 20, fontSize: 13, cursor: "pointer",
              fontFamily: "'Georgia', serif", textTransform: f === "all" ? "capitalize" : "none",
              border: `1px solid ${filter === f ? t.primary : t.border}`,
              background: filter === f ? `${t.primary}15` : "transparent",
              color: filter === f ? t.primary : t.textMuted,
            }}
          >
            {f === "all" ? "All Scenes" : `Grade ${f}`}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
        {filtered.map(scene => {
          const completed = completedScenes.includes(scene.id);
          return (
            <div
              key={scene.id}
              onClick={() => onSelectScene(scene)}
              style={{
                background: t.bgCard, borderRadius: 14, overflow: "hidden", cursor: "pointer",
                border: `1px solid ${t.border}`, boxShadow: t.shadow, transition: "transform 0.15s, box-shadow 0.15s",
                position: "relative",
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = t.shadowLg; }}
              onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = t.shadow; }}
            >
              {/* Color banner */}
              <div style={{ height: 8, background: `linear-gradient(90deg, ${scene.color}, ${scene.color}99)` }} />

              {completed && (
                <div style={{
                  position: "absolute", top: 16, right: 12, background: t.successBg, color: t.successText || t.success,
                  padding: "3px 10px", borderRadius: 12, fontSize: 11, fontWeight: "bold",
                }}>
                  Completed
                </div>
              )}

              <div style={{ padding: 18 }}>
                <div style={{ fontSize: 17, fontWeight: "bold", color: t.text, marginBottom: 4 }}>{scene.title}</div>
                <div style={{ fontSize: 12, color: scene.color, marginBottom: 8 }}>
                  {scene.period} &middot; {scene.location}
                </div>
                <div style={{ fontSize: 13, color: t.textSecondary, lineHeight: 1.5, marginBottom: 12 }}>
                  {scene.setter.slice(0, 120)}...
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{
                    fontSize: 11, padding: "3px 10px", borderRadius: 10,
                    background: t.accentBg, color: t.accent, fontWeight: "600",
                  }}>
                    Grade {scene.gradeBand}
                  </span>
                  <span style={{ fontSize: 11, color: t.textFaint }}>
                    {scene.stamps.length} stamps available
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==========================================
// HISTORY MUSEUM — PORTFOLIO (PRD 5.5)
// ==========================================
function HistoryMuseum({ museum, onEditCaption }) {
  const { t } = useTheme();
  const isMobile = useIsMobile();
  const [editingId, setEditingId] = useState(null);
  const [captionText, setCaptionText] = useState("");

  if (museum.length === 0) {
    return (
      <div>
        <div style={{ fontSize: 24, fontWeight: "bold", color: t.text, marginBottom: 20 }}>My History Museum</div>
        <div style={{
          textAlign: "center", padding: 60, color: t.textFaint, fontStyle: "italic",
          background: t.bgCard, borderRadius: 14, border: `1px solid ${t.border}`,
        }}>
          Your museum is empty! Complete scenes to add drawings here.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: "bold", color: t.text, marginBottom: 4 }}>My History Museum</div>
      <div style={{ fontSize: 14, color: t.textMuted, marginBottom: 20 }}>Your personal gallery of historical drawings</div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
        {museum.map(entry => {
          const scene = SCENES.find(s => s.id === entry.sceneId);
          return (
            <div key={entry.id} style={{
              background: t.bgCard, borderRadius: 14, overflow: "hidden",
              border: `1px solid ${t.border}`, boxShadow: t.shadow,
            }}>
              <div style={{
                height: 200, background: t.canvasBg, display: "flex", alignItems: "center",
                justifyContent: "center", borderBottom: `1px solid ${t.border}`, position: "relative", overflow: "hidden",
              }}>
                {entry.image ? (
                  <img src={entry.image} alt={entry.sceneName} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                ) : (
                  <span style={{ color: t.textFaint, fontStyle: "italic" }}>Drawing</span>
                )}
                {/* Stamp overlay */}
                {entry.stamps && entry.stamps.map((st, i) => (
                  <span key={i} style={{ position: "absolute", left: `${20 + (i * 12) % 80}%`, top: `${20 + (i * 17) % 60}%`, fontSize: 22 }}>
                    {st.icon}
                  </span>
                ))}
              </div>
              <div style={{ padding: 16 }}>
                <div style={{ fontSize: 16, fontWeight: "bold", color: t.text }}>{entry.sceneName}</div>
                <div style={{ fontSize: 12, color: scene ? scene.color : t.textMuted, marginBottom: 8 }}>
                  {entry.period} &middot; {new Date(entry.date).toLocaleDateString()}
                </div>

                {editingId === entry.id ? (
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      value={captionText}
                      onChange={e => setCaptionText(e.target.value)}
                      autoFocus
                      style={{
                        flex: 1, padding: "6px 10px", border: `1px solid ${t.border}`,
                        borderRadius: 8, fontSize: 13, fontFamily: "'Georgia', serif",
                        background: t.bgInput, color: t.text, outline: "none",
                      }}
                    />
                    <button
                      onClick={() => { onEditCaption(entry.id, captionText); setEditingId(null); }}
                      style={{
                        padding: "6px 12px", background: t.primary, color: "#FFF", border: "none",
                        borderRadius: 8, fontSize: 12, cursor: "pointer", fontFamily: "'Georgia', serif",
                      }}
                    >Save</button>
                  </div>
                ) : (
                  <div
                    onClick={() => { setEditingId(entry.id); setCaptionText(entry.caption || ""); }}
                    style={{
                      fontSize: 13, color: entry.caption ? t.textSecondary : t.textFaint,
                      fontStyle: entry.caption ? "normal" : "italic", cursor: "pointer",
                      padding: "4px 0",
                    }}
                  >
                    {entry.caption || "Click to add a caption..."}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==========================================
// HISTORY PASSPORT (PRD 5.5)
// ==========================================
function HistoryPassport({ completedScenes }) {
  const { t } = useTheme();
  const isMobile = useIsMobile();

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: "bold", color: t.text, marginBottom: 4 }}>History Passport</div>
      <div style={{ fontSize: 14, color: t.textMuted, marginBottom: 20 }}>
        Complete scenes to collect stamps from across history &mdash; {completedScenes.length}/{SCENES.length} collected
      </div>

      <div style={{
        background: `linear-gradient(135deg, #2C1810, #5C3317)`, borderRadius: 16, padding: isMobile ? 20 : 28,
        boxShadow: "0 8px 32px rgba(44,24,16,0.3)", color: "#F0E6D2",
      }}>
        <div style={{ textAlign: "center", fontSize: 14, textTransform: "uppercase", letterSpacing: 3, opacity: 0.6, marginBottom: 4 }}>
          Official
        </div>
        <div style={{ textAlign: "center", fontSize: 22, fontWeight: "bold", marginBottom: 20, letterSpacing: 1 }}>
          History Passport
        </div>

        <div style={{
          display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(5, 1fr)",
          gap: 12,
        }}>
          {SCENES.map(scene => {
            const completed = completedScenes.includes(scene.id);
            return (
              <div key={scene.id} style={{
                background: completed ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.04)",
                borderRadius: 12, padding: 14, textAlign: "center",
                border: completed ? `2px solid ${scene.color}` : "2px solid rgba(255,255,255,0.08)",
                opacity: completed ? 1 : 0.5,
              }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>
                  {completed ? "\u2705" : "\uD83D\uDD12"}
                </div>
                <div style={{ fontSize: 11, fontWeight: "bold", lineHeight: 1.3 }}>
                  {scene.title}
                </div>
                <div style={{ fontSize: 10, opacity: 0.6, marginTop: 2 }}>
                  {scene.period.split(",")[0]}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// MAIN APP
// ==========================================
export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try { const s = localStorage.getItem("dth_current_user"); return s ? JSON.parse(s) : null; }
    catch { return null; }
  });
  const [view, setView] = useState("scenes"); // scenes | drawing | museum | passport
  const [activeScene, setActiveScene] = useState(null);
  const [drawingData, setDrawingData] = useState(null);
  const [userData, setUserData] = useState(() => {
    try { const s = localStorage.getItem("dth_current_user"); const u = s ? JSON.parse(s) : null; return u ? getUserData(u.id) : { scenes: [], passport: [], museum: [] }; }
    catch { return { scenes: [], passport: [], museum: [] }; }
  });
  const isMobile = useIsMobile();

  const t = themes.light;
  const themeValue = useMemo(() => ({ t, d: { gap: 16, pad: 16, radius: 10, fontSize: 14, headerSize: 24 } }), [t]);

  const persistData = (data) => {
    setUserData(data);
    if (currentUser) saveUserData(currentUser.id, data);
  };

  const handleLogin = (user) => {
    setCurrentUser(user);
    localStorage.setItem("dth_current_user", JSON.stringify(user));
    setUserData(getUserData(user.id));
    setView("scenes");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("dth_current_user");
    setView("scenes");
    setActiveScene(null);
    setDrawingData(null);
  };

  const selectScene = (scene) => {
    setActiveScene(scene);
    setDrawingData(null);
    setView("drawing");
  };

  const handleDrawingSubmit = (data) => {
    setDrawingData(data);
  };

  const handleSaveToMuseum = () => {
    if (!activeScene || !drawingData) return;
    const entry = {
      id: Date.now().toString(36),
      sceneId: activeScene.id,
      sceneName: activeScene.title,
      period: activeScene.period,
      image: drawingData.image,
      stamps: drawingData.stamps,
      caption: "",
      date: new Date().toISOString(),
    };
    const newPassport = userData.passport.includes(activeScene.id)
      ? userData.passport
      : [...userData.passport, activeScene.id];
    persistData({
      ...userData,
      museum: [entry, ...userData.museum],
      passport: newPassport,
    });
    setActiveScene(null);
    setDrawingData(null);
    setView("museum");
  };

  const handleEditCaption = (entryId, caption) => {
    persistData({
      ...userData,
      museum: userData.museum.map(m => m.id === entryId ? { ...m, caption } : m),
    });
  };

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const navItems = [
    { id: "scenes", label: "Scenes", icon: "\uD83C\uDFAD" },
    { id: "museum", label: "Museum", icon: "\uD83C\uDFDB" },
    { id: "passport", label: "Passport", icon: "\uD83D\uDCD8" },
  ];

  return (
    <ThemeContext.Provider value={themeValue}>
      <div style={{ minHeight: "100vh", background: t.bg, fontFamily: "'Georgia', 'Times New Roman', serif" }}>
        {/* Header */}
        <div style={{
          display: "flex", alignItems: "center", gap: 12,
          padding: "12px 20px", background: "linear-gradient(135deg, #2C1810 0%, #5C3317 100%)",
          color: "#F0E6D2", position: "sticky", top: 0, zIndex: 100,
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: isMobile ? 16 : 20, fontWeight: "bold", letterSpacing: 0.5 }}>Drawn to History</div>
            {!isMobile && <div style={{ fontSize: 11, opacity: 0.6 }}>Historical Scene Builder</div>}
          </div>

          <div style={{ display: "flex", gap: isMobile ? 2 : 6 }}>
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => { setView(item.id); if (item.id !== "drawing") { setActiveScene(null); setDrawingData(null); } }}
                style={{
                  padding: isMobile ? "6px 10px" : "7px 16px", borderRadius: 8, fontSize: isMobile ? 12 : 13,
                  background: view === item.id ? "rgba(255,255,255,0.18)" : "transparent",
                  color: "#F0E6D2", border: "1px solid rgba(255,255,255,0.12)",
                  cursor: "pointer", fontFamily: "'Georgia', serif",
                  fontWeight: view === item.id ? "bold" : "normal",
                  display: "flex", alignItems: "center", gap: 4,
                }}
              >
                <span>{item.icon}</span>
                {!isMobile && item.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 34, height: 34, borderRadius: "50%",
              background: "rgba(255,255,255,0.15)", display: "flex",
              alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: "bold",
            }}>
              {currentUser.displayName.charAt(0).toUpperCase()}
            </div>
            {!isMobile && <span style={{ fontSize: 13 }}>{currentUser.displayName}</span>}
            <button
              onClick={handleLogout}
              style={{
                background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
                borderRadius: 6, padding: "4px 10px", color: "#F0E6D2", fontSize: 11,
                cursor: "pointer", fontFamily: "'Georgia', serif",
              }}
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: isMobile ? 16 : 28 }}>
          {view === "scenes" && (
            <SceneLibrary onSelectScene={selectScene} completedScenes={userData.passport} />
          )}

          {view === "drawing" && activeScene && (
            <div>
              <button
                onClick={() => { setView("scenes"); setActiveScene(null); setDrawingData(null); }}
                style={{
                  background: "none", border: `1px solid ${t.border}`, borderRadius: 8,
                  padding: "6px 14px", cursor: "pointer", color: t.textSecondary,
                  fontFamily: "'Georgia', serif", marginBottom: 16, fontSize: 13,
                }}
              >
                &larr; Back to Scenes
              </button>

              {!drawingData ? (
                <DrawingCanvas
                  scene={activeScene}
                  stamps={activeScene.stamps}
                  onSubmit={handleDrawingSubmit}
                />
              ) : (
                <HistorianCompanion
                  scene={activeScene}
                  drawingData={drawingData}
                  onContinue={handleSaveToMuseum}
                />
              )}
            </div>
          )}

          {view === "museum" && (
            <HistoryMuseum museum={userData.museum} onEditCaption={handleEditCaption} />
          )}

          {view === "passport" && (
            <HistoryPassport completedScenes={userData.passport} />
          )}
        </div>
      </div>
    </ThemeContext.Provider>
  );
}
