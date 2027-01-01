import { useState, useMemo, useEffect, useRef, useReducer, useCallback, createContext, useContext, memo, Fragment } from "react";
import {
  getProfiles, getCurrentProfile, setCurrentProfile, clearCurrentProfile,
  getProfileData, saveProfileData, createProfile, removeSavedPasswords,
} from "./profiles.js";
import { isUnsaved, loadDrawing, museumKey, newDrawing, saveDrawing, sceneKey } from "./drawings.js";
import { ARTIFACTS, ARTIFACT_CREDIT, ERAS } from "./artifacts.js";
import {
  addArtifact, addEraserStroke, addStroke, addText, artifactPieces, boxOf, createInkCache, groupBox,
  historyReducer, isBlankText, isPalm, itemAt, layerItems, lineColorFor, lineWidth, measureText, newSurface,
  paintDot, paintItems, paintPart, paintPicture, paintSegment, partAt, removeItems, scaleItems, setUpStroke, shiftItems, updateItems,
} from "./drawing.js";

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
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

const themes = {
  light: {
    bg: "#F2F2F2", bgAlt: "#FAFAFA", bgCard: "#FFFFFF", bgInput: "#FFFFFF", bgHover: "#E8F4FC",
    border: "#D0D3D9", borderLight: "#E6E8EB", borderAccent: "#0076BC",
    text: "#1F2430", textSecondary: "#424657", textMuted: "#565B6B", textFaint: "#656A79",
    primary: "#0076BC", primaryLight: "#A5DCFF", primaryHover: "#00639E", primaryDark: "#00558A", primaryText: "#FFFFFF",
    cta: "#C4202B", ctaText: "#FFFFFF",
    accent: "#0069A8", accentBg: "#E8F4FC",
    success: "#27AE60", successBg: "#E3F4EA", successText: "#17693A",
    warning: "#F39C12", warningBg: "rgba(243,156,18,0.1)",
    danger: "#B3261E", dangerBg: "rgba(179,38,30,0.08)",
    gold: "#D4A017", goldBg: "rgba(212,160,23,0.12)",
    shadow: "0 1px 3px rgba(31,36,48,0.12)", shadowLg: "0 4px 14px rgba(31,36,48,0.18)",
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
    era: "revolution",
    title: "The Boston Tea Party",
    period: "December 16, 1773",
    location: "Boston Harbor, Massachusetts",
    gradeBand: "5th",
    setter: "It is midnight in Boston Harbor. The moonlight catches the silhouettes of colonists disguised as Mohawk warriors, creeping aboard three British merchant ships loaded with tea.",
    prompt: "Draw what you see as a time-traveling reporter at the Boston Tea Party.",
    artifacts: ["tall_ship", "tea_crate", "dock", "tricorn", "torch", "lantern", "barrel", "moon", "person", "flag", "feather", "teapot"],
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
    era: "civilwar",
    title: "Underground Railroad Safe House",
    period: "1850s",
    location: "A farmhouse in Ohio",
    gradeBand: "5th",
    setter: "A lantern flickers in the window of a farmhouse on the outskirts of town — the secret signal that this stop on the Underground Railroad is safe tonight.",
    prompt: "Draw the scene inside or outside an Underground Railroad safe house.",
    artifacts: ["farmhouse", "barn", "oil_lantern", "candle", "north_star", "person", "walker", "group", "covered_wagon", "tree", "door", "moon"],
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
    era: "expansion",
    title: "Lewis & Clark Expedition Camp",
    period: "1804–1806",
    location: "Along the Missouri River",
    gradeBand: "5th",
    setter: "Captain Lewis sketches a strange new plant in his journal while the Corps of Discovery sets up camp on the banks of the wide Missouri, surrounded by a landscape no European-American has mapped before.",
    prompt: "Draw the Lewis & Clark expedition camp along the Missouri River.",
    artifacts: ["canoe", "camp_tent", "river", "journal", "compass", "campfire", "eagle", "bison", "explorer", "bear", "pine", "beaver"],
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
    era: "space",
    title: "Moon Landing",
    period: "July 20, 1969",
    location: "Sea of Tranquility, The Moon",
    gradeBand: "6th–8th",
    setter: "\"That's one small step for man, one giant leap for mankind.\" Commander Neil Armstrong's boot touches the powdery gray surface of the Moon as 600 million people watch on television back on Earth.",
    prompt: "Draw what the Moon Landing looked like on July 20, 1969.",
    artifacts: ["astronaut", "lunar_module", "us_flag", "earth", "footprint", "capsule", "space_helmet", "rocket", "radio_tower", "tv", "stars", "satellite"],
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
    era: "early1900s",
    title: "Ellis Island Arrival",
    period: "Early 1900s",
    location: "Ellis Island, New York Harbor",
    gradeBand: "5th",
    setter: "After weeks at sea in a cramped ship, you finally see her through the fog — the Statue of Liberty. Thousands of immigrants clutch their bags and papers, hoping to start a new life in America.",
    prompt: "Draw the scene as immigrants arrive at Ellis Island in the early 1900s.",
    artifacts: ["liberty", "steamship", "suitcase", "immigrants", "travel_bag", "papers", "ticket", "stethoscope", "city", "us_flag", "dress", "fedora"],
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
    era: "civilwar",
    title: "Civil War Battlefield Camp",
    period: "1861–1865",
    location: "A Union or Confederate camp",
    gradeBand: "6th–8th",
    setter: "The campfire crackles as soldiers write letters home by candlelight. Tomorrow they march again. A drum and fife sit silent beside a row of white tents stretching to the treeline.",
    prompt: "Draw a Civil War camp the night before a battle.",
    artifacts: ["camp_tent", "officer_tent", "campfire", "drum", "fife", "cannon", "letter", "candle", "horse", "us_flag", "flag", "cooking_pot"],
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
    era: "exploration",
    title: "The Columbian Exchange",
    period: "Late 1400s–1500s",
    location: "A New World trading post",
    gradeBand: "6th–8th",
    setter: "A bustling market where two worlds meet for the first time. European traders spread out bolts of cloth and metal tools while Indigenous people display corn, tomatoes, and cacao — goods that will reshape the entire planet.",
    prompt: "Draw a market scene showing the Columbian Exchange — goods moving between the Old World and New World.",
    artifacts: ["caravel", "corn", "tomato", "potato", "chili", "horse", "wheat", "cow", "trade", "silk", "coins", "basket"],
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
    era: "ancient",
    title: "Ancient Rome — A Day in the Forum",
    period: "100 CE",
    location: "The Roman Forum, Rome",
    gradeBand: "6th–8th",
    setter: "The Forum buzzes with life. Senators debate under marble columns, merchants hawk spices from distant provinces, and a street performer juggles near a towering statue of Emperor Trajan.",
    prompt: "Draw a busy day in the Roman Forum around 100 CE.",
    artifacts: ["column", "temple", "citizen", "emperor", "chariot", "bust", "roman_fountain", "colosseum", "laurel", "amphora", "spices", "speaker"],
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
    era: "silkroad",
    title: "The Silk Road — A Trading Post",
    period: "200 BCE – 1400 CE",
    location: "A caravanserai in Central Asia",
    gradeBand: "6th–8th",
    setter: "Camels groan under loads of silk, spices, and jade as a dusty caravan arrives at a walled trading post where merchants from China, Persia, India, and Rome haggle over treasures from across the known world.",
    prompt: "Draw a trading post along the Silk Road.",
    artifacts: ["camel", "desert_camp", "silk", "spices", "gate", "wall", "vase", "coins", "map", "donkey", "palm", "scroll"],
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
    era: "ww2",
    title: "WWII Homefront",
    period: "1941–1945",
    location: "An American city or town",
    gradeBand: "5th",
    setter: "With the men overseas, women tie back their hair and step up to the factory floor. \"We Can Do It!\" posters line the walls as rivets fly and victory gardens grow in every backyard.",
    prompt: "Draw a scene from the American WWII homefront — a factory, victory garden, or neighborhood.",
    artifacts: ["factory", "rosie", "arm", "worker", "wrench", "radio", "watering_can", "carrot", "us_flag", "ration_can", "newspaper", "airplane"],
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

const SCENES_BY_ERA = ERAS
  .map(era => ({ ...era, scenes: SCENES.filter(s => s.era === era.id) }))
  .filter(era => era.scenes.length > 0);

// ==========================================
// PROFILE BACKGROUNDS — HISTORICAL EVENTS
// ==========================================
const PROFILE_BACKGROUNDS = [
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
// PROFILE PICKER (PRD: historical background, multi-user, iPad icon)
// ==========================================
function ProfilePicker({ onOpen }) {
  const { t } = useTheme();
  const [mode, setMode] = useState("select");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [profiles] = useState(getProfiles);
  const isMobile = useIsMobile();
  const [bg] = useState(() => PROFILE_BACKGROUNDS[Math.floor(Math.random() * PROFILE_BACKGROUNDS.length)]);

  const handleCreate = () => {
    const { profile, error: problem } = createProfile(name);
    if (problem) { setError(problem); return; }
    onOpen(profile);
  };

  const s = {
    page: {
      minHeight: "100vh", background: bg.gradient, display: "flex", flexDirection: "column",
      fontFamily: FONT, position: "relative", overflow: "hidden",
    },
    overlay: {
      position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)", pointerEvents: "none",
    },
    masthead: {
      position: "relative", zIndex: 1, background: t.primary, color: t.primaryText,
      padding: "14px 20px", fontSize: isMobile ? 18 : 22, fontWeight: "bold", letterSpacing: 0.5,
    },
    body: {
      position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", padding: isMobile ? 16 : 40,
    },
    card: {
      background: t.bgCard, borderRadius: 6, borderTop: `6px solid ${t.primary}`,
      padding: isMobile ? 24 : 36, width: isMobile ? "100%" : 400, maxWidth: "100%",
      boxShadow: t.shadowLg,
    },
    input: {
      width: "100%", padding: "12px 16px", border: `1px solid ${t.textMuted}`, borderRadius: 4,
      fontSize: 16, fontFamily: FONT, background: t.bgInput, color: t.text,
      boxSizing: "border-box", marginBottom: 12,
    },
    btnPrimary: {
      width: "100%", minHeight: 60, padding: 14, background: t.cta,
      color: t.ctaText, border: "none", borderRadius: 30, fontSize: 18, fontFamily: FONT,
      fontWeight: "bold", cursor: "pointer", marginTop: 8,
    },
    btnSecondary: {
      width: "100%", minHeight: 44, padding: 12, background: "transparent", color: t.accent,
      border: `1px solid ${t.primary}`, borderRadius: 30, fontSize: 14, fontFamily: FONT,
      cursor: "pointer", marginTop: 8,
    },
  };

  return (
    <div style={s.page}>
      <div style={s.overlay} />
      <div style={s.masthead}>Drawn to History</div>

      <div style={s.body}>

      {/* Historical event header */}
      <div style={{ textAlign: "center", marginBottom: 28, color: t.primaryText }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>{bg.illustration}</div>
        <div style={{ fontSize: isMobile ? 18 : 22, fontWeight: "bold" }}>{bg.title}</div>
        <div style={{ fontSize: 14, marginTop: 4 }}>{bg.year} &mdash; {bg.figures}</div>
      </div>

      <div style={s.card}>
        {mode === "select" && (
          <Fragment>
            <div style={{ fontSize: 26, fontWeight: "bold", color: t.text, textAlign: "center", marginBottom: 4 }}>
              Welcome, Historian!
            </div>
            <div style={{ fontSize: 14, color: t.textMuted, textAlign: "center", marginBottom: 24 }}>
              Draw your way through history
            </div>

            {profiles.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 16, color: t.textSecondary, marginBottom: 8 }}>Who&apos;s drawing today?</div>
                {profiles.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Open ${p.displayName}`}
                    onClick={() => onOpen(p)}
                    style={{
                      width: "100%", minHeight: 68, textAlign: "left", fontFamily: FONT,
                      display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                      border: `1px solid ${t.border}`, borderRadius: 4, cursor: "pointer",
                      background: t.bgCard, marginBottom: 8, transition: "all 0.15s",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = t.primary; e.currentTarget.style.background = t.bgHover; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = t.border; e.currentTarget.style.background = t.bgCard; }}
                  >
                    <div style={{
                      width: 42, height: 42, borderRadius: "50%",
                      background: `hsl(${(idx * 55 + 15) % 360}, 50%, 40%)`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: "#FFF", fontSize: 18, fontWeight: "bold", flexShrink: 0,
                    }}>
                      {p.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontSize: 18, fontWeight: "bold", color: t.text }}>{p.displayName}</div>
                    <div style={{ fontSize: 20, color: t.primary }}>&#8250;</div>
                  </button>
                ))}
              </div>
            )}

            <button style={s.btnPrimary} onClick={() => setMode("create")}>New Profile</button>
          </Fragment>
        )}

        {mode === "create" && (
          <Fragment>
            <div style={{ fontSize: 24, fontWeight: "bold", color: t.text, textAlign: "center", marginBottom: 4 }}>New Profile</div>
            <label htmlFor="profile-name" style={{ display: "block", fontSize: 16, color: t.textSecondary, textAlign: "center", marginBottom: 16 }}>What should we call you?</label>
            <input id="profile-name" style={s.input} placeholder="First name or nickname" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && handleCreate()} autoComplete="off" autoFocus />
            {error && <div role="alert" style={{ color: t.danger, fontSize: 14, textAlign: "center", marginBottom: 8 }}>{error}</div>}
            <button style={s.btnPrimary} onClick={handleCreate}>Start Exploring</button>
            <button style={s.btnSecondary} onClick={() => { setMode("select"); setError(""); }}>Back</button>
          </Fragment>
        )}
      </div>

      <div style={{ marginTop: 20, fontSize: 12, color: t.primaryText }}>
        Drawn to History v1.0 &mdash; Historical Scene Builder
      </div>
      </div>
    </div>
  );
}

// ==========================================
// ARTIFACTS (PRD 5.2)
// ==========================================
function ArtifactIcon({ id, color, size }) {
  const { d, color: ownColor } = ARTIFACTS[id];
  const fill = color || ownColor;
  const line = lineColorFor(fill);
  return (
    <svg viewBox="-10 -10 532 532" width={size} height={size} aria-hidden="true">
      {artifactPieces(d).map((piece, i) => (
        <path key={i} d={piece} fill={line} stroke={line} strokeWidth={14} strokeLinejoin="round" />
      ))}
      <path d={d} fill={fill} />
    </svg>
  );
}

const ArtifactDrawer = memo(function ArtifactDrawer({ scene, onAdd }) {
  const { t } = useTheme();
  const [group, setGroup] = useState("scene");
  const groups = [{ id: "scene", label: "For this scene", artifacts: scene.artifacts }, ...ERAS];
  const open = groups.find(g => g.id === group);

  return (
    <div style={{ marginTop: 20, background: t.bgCard, border: `1px solid ${t.border}`, borderRadius: 4, padding: 16 }}>
      <div style={{ fontSize: 18, fontWeight: "bold", color: t.text }}>Artifacts</div>
      <div style={{ fontSize: 14, color: t.textMuted, marginBottom: 12 }}>Tap one to add it to your picture</div>
      <div role="group" aria-label="Time periods" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {groups.map(g => (
          <button
            key={g.id}
            onClick={() => setGroup(g.id)}
            aria-pressed={group === g.id}
            style={{
              minHeight: 44, padding: "6px 14px", borderRadius: 30, fontSize: 13, cursor: "pointer", fontFamily: FONT,
              border: `1px solid ${group === g.id ? t.primary : t.border}`,
              background: group === g.id ? t.primary : t.bgCard,
              color: group === g.id ? t.primaryText : t.textSecondary,
              fontWeight: group === g.id ? "bold" : "normal",
            }}
          >
            {g.label}
          </button>
        ))}
      </div>
      {open.years && <div style={{ fontSize: 13, color: t.textMuted, marginBottom: 8 }}>{open.years}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))", gap: 8 }}>
        {open.artifacts.map(id => (
          <button
            key={id}
            onClick={() => onAdd(id)}
            aria-label={`Add ${ARTIFACTS[id].label}`}
            style={{
              minHeight: 96, padding: 8, borderRadius: 4, cursor: "pointer", fontFamily: FONT,
              border: `1px solid ${t.border}`, background: t.bgAlt, color: t.textSecondary, fontSize: 12,
              display: "flex", flexDirection: "column", alignItems: "center", gap: 6, touchAction: "manipulation",
            }}
          >
            <ArtifactIcon id={id} size={52} />
            {ARTIFACTS[id].label}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 11, color: t.textMuted, marginTop: 14, overflowWrap: "anywhere" }}>{ARTIFACT_CREDIT}</div>
    </div>
  );
});

// ==========================================
// DRAWING CANVAS (PRD 5.2)
// ==========================================
const COLORS = [
  ["Dark brown", "#2C1810"], ["Brown", "#5C4033"], ["Light brown", "#8B4513"], ["Dark orange", "#D35400"],
  ["Orange", "#E67E22"], ["Yellow", "#F39C12"], ["Green", "#27AE60"], ["Light green", "#2ECC71"],
  ["Blue", "#2980B9"], ["Light blue", "#3498DB"], ["Purple", "#8E44AD"], ["Red", "#C0392B"],
  ["White", "#ECF0F1"], ["Light gray", "#BDC3C7"], ["Gray", "#7F8C8D"], ["Black", "#1A1A1A"],
];
const TOOLS = [
  { id: "move", label: "Move", icon: "\u270B" },
  { id: "pencil", label: "Pencil", icon: "\u270F\uFE0F" },
  { id: "brush", label: "Brush", icon: "\uD83D\uDD8C\uFE0F" },
  { id: "eraser", label: "Eraser", icon: "\uD83E\uDDFD" },
  { id: "paint", label: "Paint", icon: "\uD83C\uDFA8" },
];
// Fonts that come with iPad, iPhone and Mac, so nothing is downloaded. Each ends with a stand-in for other devices.
const TEXT_FONTS = [
  ["San Francisco", "-apple-system, system-ui, sans-serif"], ["SF Rounded", "ui-rounded, 'Arial Rounded MT Bold', sans-serif"],
  ["New York", "ui-serif, 'New York', serif"], ["Helvetica Neue", "'Helvetica Neue', Arial, sans-serif"],
  ["Avenir Next", "'Avenir Next', sans-serif"], ["Futura", "Futura, sans-serif"], ["Gill Sans", "'Gill Sans', sans-serif"],
  ["Optima", "Optima, sans-serif"], ["Georgia", "Georgia, serif"], ["Times New Roman", "'Times New Roman', serif"],
  ["Palatino", "Palatino, serif"], ["Baskerville", "Baskerville, serif"], ["Didot", "Didot, serif"],
  ["Hoefler Text", "'Hoefler Text', serif"], ["Rockwell", "Rockwell, serif"], ["Copperplate", "Copperplate, serif"],
  ["American Typewriter", "'American Typewriter', monospace"], ["Courier New", "'Courier New', monospace"],
  ["Marker Felt", "'Marker Felt', cursive"], ["Chalkboard", "'Chalkboard SE', cursive"], ["Chalkduster", "Chalkduster, fantasy"],
  ["Noteworthy", "Noteworthy, cursive"], ["Bradley Hand", "'Bradley Hand', cursive"], ["Snell Roundhand", "'Snell Roundhand', cursive"],
  ["Papyrus", "Papyrus, fantasy"], ["Zapfino", "Zapfino, cursive"],
];
const HANDLE = 44;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// The size of a new drawing. A saved one keeps the size it was made at, so nothing in it moves on another screen.
const pageSize = () => window.innerWidth < 768 ? { width: window.innerWidth - 36, height: 350 } : { width: 700, height: 450 };

// drawing is the saved drawing to start from. onChange gets the layers after every finished change.
function DrawingCanvas({ scene, drawing, saveState, onChange, onRetry, onSubmit }) {
  const { t } = useTheme();
  const canvasRef = useRef(null);
  const inkRef = useRef(null);
  const gestureRef = useRef(null);
  const pointersRef = useRef(new Map());
  const penRef = useRef({ down: false, last: -Infinity });
  const [tool, setTool] = useState("pencil"); // move | pencil | brush | eraser | paint
  const [color, setColor] = useState(COLORS[0][1]);
  const [brushSize, setBrushSize] = useState(3);
  const [history, dispatch] = useReducer(historyReducer, { steps: [drawing.layers], at: 0 });
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectMany, setSelectMany] = useState(false);
  const [paintWhole, setPaintWhole] = useState(false);
  const [newTextId, setNewTextId] = useState(null);
  const [draft, setDraft] = useState(null); // the layers as they look while items are being dragged or resized
  const [showHint, setShowHint] = useState(false);
  const [askStartOver, setAskStartOver] = useState(false);
  const { width, height } = drawing;
  const [scale] = useState(() => Math.min(window.devicePixelRatio || 1, 2));

  const layers = history.steps[history.at];
  const size = { width, height };
  const selected = (draft || layers).filter(l => selectedIds.includes(l.id));
  const ids = selected.map(l => l.id);
  const only = selected.length === 1 ? selected[0] : null;
  const box = selected.length > 0 ? groupBox(selected) : null;
  const change = (fn, merge) => dispatch({ type: "change", change: fn, merge });

  const select = (next) => {
    setSelectedIds(next);
    const blank = layers.filter(l => isBlankText(l) && !next.includes(l.id)).map(l => l.id);
    if (blank.length > 0) change(list => removeItems(list, blank));
  };

  const paint = (list, inkFor) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    paintPicture(ctx, list, { width, height, paper: t.canvasBg, inkFor: inkFor || inkRef.current.get });
  };

  useEffect(() => {
    if (!inkRef.current) inkRef.current = createInkCache(width, height, scale);
    inkRef.current.keepOnly(layers);
    paint(draft || layers);
  }, [layers, draft]); // eslint-disable-line react-hooks/exhaustive-deps

  const sentRef = useRef(drawing.layers);
  useEffect(() => {
    if (layers === sentRef.current) return;
    sentRef.current = layers;
    onChange(layers);
  }, [layers, onChange]);

  // Safari on iPad can treat Pencil strokes as handwriting or scrolling unless touches are stopped here.
  useEffect(() => {
    const canvas = canvasRef.current;
    const stop = (e) => e.preventDefault();
    canvas.addEventListener("touchstart", stop, { passive: false });
    canvas.addEventListener("touchmove", stop, { passive: false });
    return () => {
      canvas.removeEventListener("touchstart", stop);
      canvas.removeEventListener("touchmove", stop);
    };
  }, []);

  const startOver = () => {
    setAskStartOver(false);
    setSelectedIds([]);
    setDraft(null);
    change(() => []);
  };

  const pickTool = (id) => { setTool(id); select([]); setSelectMany(false); setDraft(null); };

  const placeArtifact = useCallback((artifact) => {
    const id = newId();
    const nudge = () => (Math.random() - 0.5) * 0.3;
    const spot = { x: nudge(), y: nudge() };
    dispatch({
      type: "change",
      change: (list) => addArtifact(list, {
        id, artifact, color: ARTIFACTS[artifact].color, size: Math.min(width, height) * 0.36,
        x: width * (0.5 + spot.x), y: height * (0.5 + spot.y),
      }),
    });
    setTool("move");
    setSelectedIds([id]);
    setSelectMany(false);
    setDraft(null);
    canvasRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [width, height]);

  const placeText = () => {
    const id = newId();
    const text = "Your words";
    const font = TEXT_FONTS[0][1];
    change(list => addText(list, {
      id, text, font, color, size: 40, x: width / 2, y: height * 0.25, ...measureText(text, font),
    }), `text-${id}`);
    setTool("move");
    setSelectedIds([id]);
    setSelectMany(false);
    setNewTextId(id);
    setDraft(null);
  };

  const editText = (edit) => {
    const { id, text, font } = { ...only, ...edit };
    change(list => updateItems(list, [id], { text, font, ...measureText(text, font) }), `text-${id}`);
  };

  const pickColor = (c) => {
    setColor(c);
    if (ids.length > 0) change(list => paintItems(list, ids, c));
    else if (tool === "eraser" || tool === "move") setTool("pencil");
  };

  // ---- Pointer input: Apple Pencil, finger and mouse ----
  const pointFrom = (e) => {
    const box = canvasRef.current.getBoundingClientRect();
    return { x: (e.clientX - box.left) * width / box.width, y: (e.clientY - box.top) * height / box.height };
  };
  const strokePoint = (e) => {
    const base = tool === "eraser" ? 20 : tool === "brush" ? brushSize * 3 : brushSize;
    return { ...pointFrom(e), w: tool === "eraser" ? base : lineWidth(base, e) };
  };

  const startStroke = (e) => {
    const stroke = { color, erase: tool === "eraser", points: [strokePoint(e)] };
    const g = { type: "stroke", pointer: e.pointerId, stroke, touch: e.pointerType === "touch" };
    if (stroke.erase) {
      g.copies = new Map(layers.filter(l => l.type === "ink").map(l => {
        const copy = newSurface(width, height, scale);
        copy.getContext("2d")?.drawImage(inkRef.current.get(l), 0, 0, width, height);
        return [l.id, copy];
      }));
    }
    gestureRef.current = g;
    paintLive(g, 0);
  };

  const paintLive = ({ stroke, copies }, from) => {
    const targets = copies ? [...copies.values()] : [canvasRef.current];
    targets.forEach(canvas => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.save();
      setUpStroke(ctx, stroke);
      if (from === 0) paintDot(ctx, stroke.points[0]);
      for (let i = Math.max(1, from); i < stroke.points.length; i++) paintSegment(ctx, stroke.points, i);
      ctx.restore();
    });
    if (copies) paint(layers, l => copies.get(l.id));
  };

  const paintAt = ({ x, y }) => {
    // The top item with something drawn at this spot, so gaps in one artifact reach the one behind it.
    for (const item of layers.filter(l => itemAt([l], x, y)).reverse()) {
      const part = item.type === "text" ? 0 : partAt(item, x, y);
      if (part < 0) continue;
      const whole = paintWhole || item.type === "text";
      change(list => whole ? paintItems(list, [item.id], color) : paintPart(list, item.id, part, color));
      return;
    }
  };

  const startMove = (e) => {
    const p = pointFrom(e);
    const pointers = pointersRef.current;
    if (pointers.size === 2 && box) {
      const [a, b] = [...pointers.values()];
      gestureRef.current = { type: "pinch", ids, distance: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
      setDraft(null);
      return;
    }
    if (pointers.size > 1) return;
    if (box && Math.hypot(p.x - box.right, p.y - box.bottom) <= HANDLE / 2) {
      gestureRef.current = { type: "resize", ids, center: box, distance: Math.hypot(p.x - box.x, p.y - box.y) || 1 };
      return;
    }
    const adding = e.shiftKey || selectMany;
    const grabbed = itemAt(selected, p.x, p.y);
    const hit = grabbed || itemAt(layers, p.x, p.y);
    if (!hit) {
      if (!adding) select([]);
      gestureRef.current = null;
      return;
    }
    const moving = grabbed ? ids : adding ? [...ids, hit.id] : [hit.id];
    if (!grabbed) select(moving);
    gestureRef.current = { type: "drag", ids: moving, from: p, adding, fresh: !grabbed };
  };

  // A tap without a drag: pick just the top item, or with Shift or Select Many, add it or take it away.
  const finishTap = (g) => {
    const top = itemAt(layers, g.from.x, g.from.y);
    if (g.fresh || !top) return;
    if (!g.adding) select([top.id]);
    else select(g.ids.includes(top.id) ? g.ids.filter(id => id !== top.id) : [...g.ids, top.id]);
  };

  const handleDown = (e) => {
    if (e.button > 0 || isPalm(e, penRef.current)) return;
    e.preventDefault();
    if (e.pointerType === "pen") {
      penRef.current = { down: true, last: e.timeStamp };
      // The hand often lands just before the Pencil does, so drop any mark it started.
      if (gestureRef.current?.touch) { gestureRef.current = null; paint(layers); }
      pointersRef.current.clear();
    }
    if (tool === "paint") {
      // A finger paints when it lifts, because a hand can land just before the Pencil does.
      if (e.pointerType !== "touch") paintAt(pointFrom(e));
      else if (e.isPrimary !== false) gestureRef.current = { type: "dab", pointer: e.pointerId, at: pointFrom(e), touch: true };
      return;
    }
    canvasRef.current.setPointerCapture?.(e.pointerId);
    pointersRef.current.set(e.pointerId, pointFrom(e));
    if (tool === "move") startMove(e);
    else if (!gestureRef.current) startStroke(e);
  };

  const handleMove = (e) => {
    if (e.pointerType === "pen") penRef.current.last = e.timeStamp;
    if (!pointersRef.current.has(e.pointerId)) return;
    const p = pointFrom(e);
    pointersRef.current.set(e.pointerId, p);
    const g = gestureRef.current;
    if (!g) return;
    if (g.type === "stroke") {
      if (g.pointer !== e.pointerId) return;
      const from = g.stroke.points.length;
      const all = e.nativeEvent.getCoalescedEvents?.() || [];
      (all.length ? all : [e.nativeEvent]).forEach(ev => {
        const next = strokePoint(ev);
        const last = g.stroke.points[g.stroke.points.length - 1];
        if (Math.hypot(next.x - last.x, next.y - last.y) >= 0.5) g.stroke.points.push(next);
      });
      if (g.stroke.points.length > from) paintLive(g, from);
      return;
    }
    if (g.type === "drag") {
      if (!g.moved && Math.hypot(p.x - g.from.x, p.y - g.from.y) < 4) return;
      g.moved = shiftItems(layers, g.ids, p.x - g.from.x, p.y - g.from.y, size);
    } else {
      const [a, b] = [...pointersRef.current.values()];
      if (g.type === "pinch" && !b) return;
      const distance = g.type === "pinch" ? Math.hypot(a.x - b.x, a.y - b.y) : Math.hypot(p.x - g.center.x, p.y - g.center.y);
      g.moved = scaleItems(layers, g.ids, distance / g.distance, size);
    }
    setDraft(g.moved);
  };

  const handleUp = (e) => {
    if (e.pointerType === "pen") penRef.current = { down: false, last: e.timeStamp };
    if (gestureRef.current?.type === "dab" && gestureRef.current.pointer === e.pointerId) {
      const { at } = gestureRef.current;
      gestureRef.current = null;
      if (e.type !== "pointercancel" && !isPalm(e, penRef.current)) paintAt(at);
      return;
    }
    if (!pointersRef.current.delete(e.pointerId)) return;
    const g = gestureRef.current;
    if (!g || (g.type === "stroke" && g.pointer !== e.pointerId)) return;
    gestureRef.current = null;
    if (g.type === "stroke") {
      const id = newId();
      if (e.type === "pointercancel") paint(layers);
      else change(list => g.stroke.erase ? addEraserStroke(list, g.stroke) : addStroke(list, g.stroke, id));
      return;
    }
    if (g.moved) change(() => g.moved);
    else if (g.type === "drag") finishTap(g);
    setDraft(null);
  };

  const handleSubmit = () => {
    const canvas = newSurface(width, height, 1);
    const ctx = canvas.getContext("2d");
    if (ctx) paintPicture(ctx, layers, { width, height, paper: t.canvasBg, inkFor: inkRef.current.get });
    const labels = layers.filter(l => l.type === "artifact").map(l => ARTIFACTS[l.artifact].label);
    onSubmit({ image: canvas.toDataURL("image/png"), artifacts: [...new Set(labels)], layers });
  };

  const toolBtn = (on, off) => ({
    padding: "8px 12px", minHeight: 48, borderRadius: 4, cursor: off ? "default" : "pointer", fontSize: 14,
    fontFamily: FONT, border: `1px solid ${on ? t.primary : t.border}`, touchAction: "manipulation",
    background: on ? t.primary : t.bgCard, color: on ? t.primaryText : t.text,
    fontWeight: on ? "bold" : "normal", opacity: off ? 0.45 : 1,
    display: "flex", alignItems: "center", gap: 6,
  });
  const actionButton = (label, icon, onClick, off, name) => (
    <button key={label} onClick={onClick} disabled={off} aria-label={name} style={toolBtn(false, off)}>
      <span aria-hidden="true">{icon}</span>{label}
    </button>
  );
  const selectedLabel = only ? (only.type === "text" ? "Text" : ARTIFACTS[only.artifact].label) : `${selected.length} things`;
  const unchanged = (fn) => ids.length === 0 || fn(layers, ids) === layers;
  const bigger = (list, which) => scaleItems(list, which, 1.25, size);
  const smaller = (list, which) => scaleItems(list, which, 0.8, size);
  const forward = (list, which) => layerItems(list, which, "front");
  const backward = (list, which) => layerItems(list, which, "back");
  const place = (b) => ({
    left: `${b.left / width * 100}%`, top: `${b.top / height * 100}%`,
    width: `${(b.right - b.left) / width * 100}%`, height: `${(b.bottom - b.top) / height * 100}%`,
  });

  return (
    <div>
      {/* Scene setter */}
      <div style={{
        background: t.bgCard, border: `1px solid ${t.border}`,
        borderLeft: `6px solid ${scene.color}`, borderRadius: 4, padding: 16, marginBottom: 16,
      }}>
        <div style={{ fontSize: 18, color: t.text, fontWeight: "bold", marginBottom: 4 }}>
          {scene.title} &mdash; {scene.period}
        </div>
        <div style={{ fontSize: 14, color: t.textSecondary, lineHeight: 1.5 }}>
          {scene.setter}
        </div>
        <div style={{ fontSize: 14, color: t.accent, marginTop: 8, fontWeight: "bold" }}>
          &ldquo;{scene.prompt}&rdquo;
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10, alignItems: "center" }}>
        {TOOLS.map(({ id, label, icon }) => (
          <button key={id} style={toolBtn(tool === id)} aria-pressed={tool === id} onClick={() => pickTool(id)}>
            <span aria-hidden="true">{icon}</span>{label}
          </button>
        ))}
        {actionButton("Text", "\uD83D\uDD24", placeText, false, "Add text")}
        {actionButton("Undo", "\u21A9\uFE0F", () => dispatch({ type: "undo" }), history.at === 0)}
        {actionButton("Redo", "\u21AA\uFE0F", () => dispatch({ type: "redo" }), history.at === history.steps.length - 1)}
        <label style={{ fontSize: 14, color: t.textSecondary, display: "flex", alignItems: "center", gap: 8, minHeight: 48 }}>
          Line size
          <input type="range" min={1} max={10} value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} style={{ width: 110, height: 44 }} />
        </label>
      </div>

      {/* Color palette */}
      <div role="group" aria-label={box ? `Color for ${selectedLabel}` : "Drawing color"} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        {COLORS.map(([name, c]) => {
          const on = box ? selected.every(l => l.color === c && !l.parts) : color === c;
          return (
            <button
              key={c}
              onClick={() => pickColor(c)}
              aria-label={name}
              aria-pressed={on}
              style={{
                width: 44, height: 44, borderRadius: "50%", background: c, cursor: "pointer", padding: 0,
                border: on ? `4px solid ${t.bgCard}` : `1px solid ${t.textFaint}`,
                boxShadow: on ? `0 0 0 3px ${t.primary}` : "none", touchAction: "manipulation",
              }}
            />
          );
        })}
      </div>

      {/* Canvas */}
      <div style={{
        position: "relative", display: "inline-block", verticalAlign: "top", maxWidth: "100%", borderRadius: 4, overflow: "hidden",
        border: `2px solid ${t.border}`, userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none",
      }}>
        <canvas
          ref={canvasRef}
          width={Math.round(width * scale)}
          height={Math.round(height * scale)}
          role="img"
          aria-label="Your drawing"
          style={{ display: "block", width, maxWidth: "100%", aspectRatio: `${width} / ${height}`, cursor: tool === "move" ? "grab" : "crosshair", touchAction: "none" }}
          onPointerDown={handleDown} onPointerMove={handleMove}
          onPointerUp={handleUp} onPointerCancel={handleUp}
          onContextMenu={e => e.preventDefault()}
        />
        {selected.length > 1 && selected.map(l => (
          <div key={l.id} style={{ ...place(boxOf(l)), position: "absolute", pointerEvents: "none", border: `2px solid ${t.primary}`, borderRadius: 4, boxSizing: "border-box" }} />
        ))}
        {box && (
          <div style={{ ...place(box), position: "absolute", pointerEvents: "none", border: `3px dashed ${t.primary}`, borderRadius: 4, boxSizing: "border-box" }}>
            <div style={{
              position: "absolute", right: -16, bottom: -16, width: 32, height: 32, borderRadius: "50%",
              background: t.primary, color: t.primaryText, border: `2px solid ${t.primaryText}`, boxSizing: "border-box",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: "bold",
            }}>{"\u2921"}</div>
          </div>
        )}
      </div>

      {/* Saving */}
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", minHeight: 48, marginTop: 8 }}>
        {saveState === "failed" ? (
          <div role="alert" style={{ fontSize: 14, color: t.danger, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            Your drawing is still here, but it isn&apos;t saved yet. This device may be full. Keep the app open and try again.
            <button onClick={onRetry} style={toolBtn(false)}>Try again</button>
          </div>
        ) : (
          <div style={{ fontSize: 14, color: t.successText, minWidth: 70 }}>
            {saveState === "saved" && <Fragment><span aria-hidden="true">{"\u2713 "}</span>Saved</Fragment>}
          </div>
        )}
        {!drawing.inMuseum && (askStartOver ? (
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 14, color: t.text }}>
            Clear this whole drawing?
            <button onClick={startOver} style={toolBtn(false)}>Yes, clear it</button>
            <button onClick={() => setAskStartOver(false)} style={toolBtn(true)}>No, keep it</button>
          </div>
        ) : (
          <button onClick={() => setAskStartOver(true)} disabled={layers.length === 0} style={toolBtn(false, layers.length === 0)}>Start over</button>
        ))}
      </div>

      {/* Selected items */}
      <div style={{ minHeight: 80, marginTop: 10 }}>
        <div aria-live="polite" style={{ fontSize: 14, color: t.textSecondary, marginBottom: 8 }}>
          {selectMany ? <Fragment><strong>{selected.length} selected</strong>: tap each thing you want, then move, resize or paint them together</Fragment>
            : box ? <Fragment><strong>{selectedLabel}</strong>: drag to move, or tap a color to paint</Fragment>
              : tool === "paint" ? "Pick a color, then tap an artifact in your picture to paint it"
              : tool === "move" ? "Tap something in your picture to move or change it" : "Draw with your finger, a mouse or Apple Pencil"}
        </div>
        {tool === "paint" && (
          <div role="group" aria-label="How much to paint" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[["One part", false], ["Whole thing", true]].map(([label, whole]) => (
              <button key={label} onClick={() => setPaintWhole(whole)} aria-pressed={paintWhole === whole} style={toolBtn(paintWhole === whole)}>
                {label}
              </button>
            ))}
          </div>
        )}
        {tool === "move" && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button onClick={() => setSelectMany(!selectMany)} aria-pressed={selectMany} style={toolBtn(selectMany)}>
              <span aria-hidden="true">{"\u2611\uFE0F"}</span>Select Many
            </button>
            {box && <Fragment>
              {actionButton("Smaller", "\u2796", () => change(list => smaller(list, ids)), unchanged(smaller), `Make ${selectedLabel} smaller`)}
              {actionButton("Bigger", "\u2795", () => change(list => bigger(list, ids)), unchanged(bigger), `Make ${selectedLabel} bigger`)}
              {actionButton("In front", "\u2B06\uFE0F", () => change(list => forward(list, ids)), unchanged(forward), `Move ${selectedLabel} in front`)}
              {actionButton("Behind", "\u2B07\uFE0F", () => change(list => backward(list, ids)), unchanged(backward), `Move ${selectedLabel} behind`)}
              {actionButton("Remove", "\uD83D\uDDD1\uFE0F", () => change(list => removeItems(list, ids)), false, `Remove ${selectedLabel}`)}
            </Fragment>}
          </div>
        )}
        {only?.type === "text" && !selectMany && (
          <div style={{ marginTop: 12, padding: 14, background: t.bgCard, border: `1px solid ${t.border}`, borderRadius: 4 }}>
            <label htmlFor="picture-text" style={{ display: "block", fontSize: 14, fontWeight: "bold", color: t.text, marginBottom: 6 }}>Your words</label>
            <textarea
              key={only.id}
              id="picture-text"
              rows={2}
              maxLength={200}
              value={only.text}
              autoFocus={only.id === newTextId}
              onFocus={e => { if (only.id === newTextId) { e.target.select(); setNewTextId(null); } }}
              onChange={e => editText({ text: e.target.value })}
              style={{
                width: "100%", padding: "10px 14px", border: `1px solid ${t.textMuted}`, borderRadius: 4, boxSizing: "border-box",
                fontSize: 18, fontFamily: only.font, background: t.bgInput, color: t.text, resize: "vertical",
              }}
            />
            <div style={{ fontSize: 14, fontWeight: "bold", color: t.text, margin: "10px 0 6px" }}>Font</div>
            <div role="group" aria-label="Font" style={{ display: "flex", gap: 8, flexWrap: "wrap", maxHeight: 210, overflowY: "auto" }}>
              {TEXT_FONTS.map(([name, font]) => (
                <button
                  key={name}
                  onClick={() => editText({ font })}
                  aria-pressed={only.font === font}
                  style={{ ...toolBtn(only.font === font), fontFamily: font, fontSize: 16, fontWeight: "normal" }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <button
          onClick={() => setShowHint(!showHint)}
          style={{
            padding: "8px 16px", minHeight: 44, borderRadius: 30, cursor: "pointer",
            border: `1px solid ${t.accent}`, background: showHint ? t.accentBg : "transparent",
            color: t.accent, fontSize: 13, fontFamily: FONT,
          }}
        >
          {showHint ? "Hide Hint" : "Show Hint"}
        </button>

        <button
          onClick={handleSubmit}
          style={{
            padding: "10px 24px", minHeight: 60, borderRadius: 30, cursor: "pointer", border: "none",
            background: t.cta, color: t.ctaText,
            fontSize: 16, fontFamily: FONT, fontWeight: "bold",
          }}
        >
          Show My Scene to the Historian
        </button>
      </div>

      {showHint && (
        <div style={{
          marginTop: 12, padding: 16, background: t.accentBg, border: `1px solid ${t.accent}30`,
          borderRadius: 4, fontSize: 14, color: t.textSecondary, lineHeight: 1.6,
        }}>
          <strong>Historical hints for your drawing:</strong>
          <ul style={{ margin: "8px 0 0 16px", padding: 0 }}>
            {scene.accuracyCriteria.map((c, i) => <li key={i} style={{ marginBottom: 4 }}>{c}</li>)}
          </ul>
        </div>
      )}

      <ArtifactDrawer scene={scene} onAdd={placeArtifact} />
    </div>
  );
}

// ==========================================
// AI COMPANION — "THE HISTORIAN" (PRD 5.3)
// ==========================================
function HistorianCompanion({ scene, drawingData, saving, onKeepDrawing, onContinue }) {
  const { t } = useTheme();
  const [followUp, setFollowUp] = useState("");
  const [followUpResponse, setFollowUpResponse] = useState("");
  const [askedFollowUp, setAskedFollowUp] = useState(false);

  const artifactNames = drawingData.artifacts;

  const generateResponse = useMemo(() => {
    const observations = [
      `I can see you've placed some interesting elements in your scene! ${artifactNames.length > 0 ? `I notice you included ${artifactNames.slice(0, 3).join(", ")} \u2014 nice choices for ${scene.title}.` : "Your freehand drawing shows real creativity!"}`,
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
  }, [scene, artifactNames]);

  const handleFollowUp = () => {
    if (!followUp.trim() || askedFollowUp) return;
    setAskedFollowUp(true);
    setFollowUpResponse(`Great question! "${followUp.trim()}" \u2014 That's exactly the kind of thinking a real historian does. During ${scene.title} (${scene.period}), people experienced events very differently than we imagine today. Keep exploring and drawing \u2014 every detail you add teaches you something new about this moment in time.`);
  };

  return (
    <div style={{
      background: t.bgCard, border: `1px solid ${t.border}`,
      borderTop: `6px solid ${t.primary}`, borderRadius: 4, padding: 20, marginTop: 20,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div style={{
          width: 48, height: 48, borderRadius: "50%",
          background: t.primaryLight, display: "flex",
          alignItems: "center", justifyContent: "center", fontSize: 24,
        }}>
          {"\uD83C\uDF93"}
        </div>
        <div>
          <div style={{ fontSize: 18, fontWeight: "bold", color: t.text }}>The Historian</div>
          <div style={{ fontSize: 13, color: t.textMuted }}>Your AI companion</div>
        </div>
      </div>

      <div style={{ fontSize: 14, color: t.text, lineHeight: 1.7, marginBottom: 12 }}>
        {generateResponse.observation}
      </div>
      <div style={{ fontSize: 14, color: t.text, lineHeight: 1.7, marginBottom: 12 }}>
        {generateResponse.fact}
      </div>
      <div style={{ fontSize: 14, color: t.textSecondary, lineHeight: 1.7, background: t.accentBg, borderLeft: `4px solid ${t.primary}`, padding: "10px 14px" }}>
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
              flex: 1, padding: "10px 14px", border: `1px solid ${t.textMuted}`, borderRadius: 4,
              fontSize: 14, fontFamily: FONT, background: t.bgCard, color: t.text,
            }}
          />
          <button onClick={handleFollowUp} style={{
            padding: "10px 20px", minHeight: 44, background: t.primary, color: t.primaryText, border: "none",
            borderRadius: 4, fontSize: 13, fontFamily: FONT, cursor: "pointer", fontWeight: "bold",
          }}>Ask</button>
        </div>
      )}
      {followUpResponse && (
        <div style={{ marginTop: 12, padding: 14, background: t.bgAlt, borderRadius: 4, border: `1px solid ${t.border}`, fontSize: 14, color: t.text, lineHeight: 1.6 }}>
          {followUpResponse}
        </div>
      )}

      <div style={{ marginTop: 16, display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <button
          onClick={onKeepDrawing}
          disabled={saving}
          style={{
            padding: "10px 24px", minHeight: 60, background: t.bgCard,
            color: t.accent, border: `1px solid ${t.primary}`, borderRadius: 30, fontSize: 16,
            fontFamily: FONT, cursor: "pointer", fontWeight: "bold",
          }}
        >
          Keep drawing
        </button>
        <button
          onClick={onContinue}
          disabled={saving}
          style={{
            padding: "10px 24px", minHeight: 60, background: t.cta,
            color: t.ctaText, border: "none", borderRadius: 30, fontSize: 16,
            fontFamily: FONT, cursor: "pointer", fontWeight: "bold",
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

  const groups = SCENES_BY_ERA
    .map(era => ({ ...era, scenes: filter === "all" ? era.scenes : era.scenes.filter(s => s.gradeBand === filter) }))
    .filter(era => era.scenes.length > 0);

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
              padding: "6px 18px", minHeight: 44, borderRadius: 30, fontSize: 13, cursor: "pointer",
              fontFamily: FONT, textTransform: f === "all" ? "capitalize" : "none",
              border: `1px solid ${filter === f ? t.primary : t.border}`,
              background: filter === f ? t.primary : t.bgCard,
              color: filter === f ? t.primaryText : t.textSecondary,
              fontWeight: filter === f ? "bold" : "normal",
            }}
          >
            {f === "all" ? "All Scenes" : `Grade ${f}`}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(300px, 1fr))", gap: "28px 16px" }}>
      {groups.map(era => (
        <section key={era.id} aria-labelledby={`era-${era.id}`} style={{ gridColumn: !isMobile && era.scenes.length > 1 ? "span 2" : "auto" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", borderBottom: `3px solid ${t.primary}`, paddingBottom: 6, marginBottom: 14 }}>
            <h2 id={`era-${era.id}`} style={{ fontSize: 20, color: t.text }}>{era.label}</h2>
            <span style={{ fontSize: 14, color: t.textMuted }}>{era.years}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : `repeat(${era.scenes.length}, 1fr)`, gap: 16 }}>
            {era.scenes.map(scene => {
              const completed = completedScenes.includes(scene.id);
              return (
                <div
                  key={scene.id}
                  onClick={() => onSelectScene(scene)}
                  style={{
                    background: t.bgCard, borderRadius: 4, overflow: "hidden", cursor: "pointer",
                    border: `1px solid ${t.border}`, boxShadow: t.shadow, transition: "transform 0.15s, box-shadow 0.15s",
                    position: "relative",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = t.shadowLg; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = t.shadow; }}
                >
                  {/* Color banner */}
                  <div style={{ height: 8, background: scene.color }} />

                  {completed && (
                    <div style={{
                      position: "absolute", top: 16, right: 12, background: t.successBg, color: t.successText || t.success,
                      padding: "3px 10px", borderRadius: 4, fontSize: 11, fontWeight: "bold",
                    }}>
                      Completed
                    </div>
                  )}

                  <div style={{ padding: 18 }}>
                    <div style={{ fontSize: 18, fontWeight: "bold", color: t.accent, marginBottom: 4 }}>{scene.title}</div>
                    <div style={{ fontSize: 13, color: t.textMuted, marginBottom: 8 }}>
                      {scene.period} &middot; {scene.location}
                    </div>
                    <div style={{ fontSize: 13, color: t.textSecondary, lineHeight: 1.5, marginBottom: 12 }}>
                      {scene.setter.slice(0, 120)}...
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{
                        fontSize: 11, padding: "3px 10px", borderRadius: 4,
                        background: t.accentBg, color: t.accent, fontWeight: "600",
                      }}>
                        Grade {scene.gradeBand}
                      </span>
                      <span style={{ fontSize: 11, color: t.textFaint }}>
                        {scene.artifacts.length} artifacts
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      </div>
    </div>
  );
}

// ==========================================
// HISTORY MUSEUM — PORTFOLIO (PRD 5.5)
// ==========================================
// Pictures from older versions were saved flat inside the entry. Newer ones are kept with their movable pieces.
function MuseumPicture({ entry, profileId, onKeepDrawing }) {
  const { t } = useTheme();
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    if (!entry.hasPieces) return;
    let here = true;
    loadDrawing(museumKey(profileId, entry.id)).then(d => { if (here) setSaved(d); }, () => {});
    return () => { here = false; };
  }, [entry, profileId]);

  const image = entry.image || saved?.image;
  return (
    <Fragment>
      <div style={{
        height: 200, background: t.canvasBg, display: "flex", alignItems: "center",
        justifyContent: "center", borderBottom: `1px solid ${t.border}`, position: "relative", overflow: "hidden",
      }}>
        {image ? (
          <img src={image} alt={entry.sceneName} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
        ) : (
          <span style={{ color: t.textFaint, fontStyle: "italic" }}>Drawing</span>
        )}
        {/* Emoji stamps on drawings saved by older versions */}
        {entry.stamps && entry.stamps.map((st, i) => (
          <span key={i} style={{ position: "absolute", left: `${20 + (i * 12) % 80}%`, top: `${20 + (i * 17) % 60}%`, fontSize: 22 }}>
            {st.icon}
          </span>
        ))}
      </div>
      {entry.hasPieces && (
        <div style={{ padding: "12px 16px 0" }}>
          {saved?.unfinished && <div style={{ fontSize: 13, color: t.textSecondary, marginBottom: 8 }}>You have newer changes that aren&apos;t in this picture yet.</div>}
          <button
            onClick={() => onKeepDrawing(entry)}
            aria-label={`Keep drawing ${entry.sceneName}`}
            style={{
              padding: "8px 16px", minHeight: 44, borderRadius: 30, cursor: "pointer", fontSize: 14, fontFamily: FONT,
              border: `1px solid ${t.primary}`, background: t.bgCard, color: t.accent,
            }}
          >
            Keep drawing
          </button>
        </div>
      )}
    </Fragment>
  );
}

function HistoryMuseum({ museum, profileId, onEditCaption, onKeepDrawing }) {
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
          background: t.bgCard, borderRadius: 4, border: `1px solid ${t.border}`,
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
          return (
            <div key={entry.id} style={{
              background: t.bgCard, borderRadius: 4, overflow: "hidden",
              border: `1px solid ${t.border}`, boxShadow: t.shadow,
            }}>
              <MuseumPicture entry={entry} profileId={profileId} onKeepDrawing={onKeepDrawing} />
              <div style={{ padding: 16 }}>
                <div style={{ fontSize: 16, fontWeight: "bold", color: t.text }}>{entry.sceneName}</div>
                <div style={{ fontSize: 12, color: t.textMuted, marginBottom: 8 }}>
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
                        borderRadius: 4, fontSize: 13, fontFamily: FONT,
                        background: t.bgInput, color: t.text,
                      }}
                    />
                    <button
                      onClick={() => { onEditCaption(entry.id, captionText); setEditingId(null); }}
                      style={{
                        padding: "6px 14px", minHeight: 44, background: t.primary, color: t.primaryText, border: "none",
                        borderRadius: 4, fontSize: 12, cursor: "pointer", fontFamily: FONT,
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
        background: t.primaryDark, borderRadius: 4, padding: isMobile ? 20 : 28,
        boxShadow: t.shadow, color: t.primaryText,
      }}>
        <div style={{ textAlign: "center", fontSize: 14, textTransform: "uppercase", letterSpacing: 3, marginBottom: 4 }}>
          Official
        </div>
        <div style={{ textAlign: "center", fontSize: 22, fontWeight: "bold", marginBottom: 20, letterSpacing: 1 }}>
          History Passport
        </div>

        <div style={{
          display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(5, 1fr)",
          gap: 12,
        }}>
          {SCENES_BY_ERA.flatMap(era => era.scenes).map(scene => {
            const completed = completedScenes.includes(scene.id);
            return (
              <div key={scene.id} style={{
                background: completed ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.04)",
                borderRadius: 4, padding: 14, textAlign: "center",
                border: completed ? `2px solid ${t.primaryLight}` : "2px solid rgba(255,255,255,0.08)",
                opacity: completed ? 1 : 0.8,
              }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>
                  {completed ? "\u2705" : "\uD83D\uDD12"}
                </div>
                <div style={{ fontSize: 11, fontWeight: "bold", lineHeight: 1.3 }}>
                  {scene.title}
                </div>
                <div style={{ fontSize: 11, marginTop: 2 }}>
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
    removeSavedPasswords();
    return getCurrentProfile();
  });
  const [view, setView] = useState("scenes"); // scenes | drawing | museum | passport
  const [activeScene, setActiveScene] = useState(null);
  const [open, setOpen] = useState(null); // the open drawing: { key, drawing }, and failed if it couldn't be read
  const [saveState, setSaveState] = useState(null); // saving | saved | failed
  const [drawingData, setDrawingData] = useState(null);
  const [saving, setSaving] = useState(false); // true while a picture goes into the Museum
  const [notice, setNotice] = useState("");
  const [userData, setUserData] = useState(() => getProfileData(currentUser?.id));
  const openKey = useRef(null); // the drawing people are looking at, so a slow answer about another one is ignored
  const latest = useRef(null); // the newest version of the open drawing
  const isMobile = useIsMobile();

  const t = themes.light;
  const themeValue = useMemo(() => ({ t, d: { gap: 16, pad: 16, radius: 10, fontSize: 14, headerSize: 24 } }), [t]);

  // Saves first and shows it second, so the screen never shows something the device refused to keep.
  const updateProfile = (profileId, change) => {
    const data = change(getProfileData(profileId));
    saveProfileData(profileId, data);
    if (getCurrentProfile()?.id === profileId) setUserData(data);
  };

  const goTo = (next) => {
    openKey.current = null;
    setOpen(null);
    setActiveScene(null);
    setDrawingData(null);
    setNotice("");
    setView(next);
  };

  const openProfile = (profile) => {
    setCurrentUser(profile);
    setCurrentProfile(profile);
    setUserData(getProfileData(profile.id));
    goTo("scenes");
  };

  const switchProfile = () => {
    setCurrentUser(null);
    clearCurrentProfile();
    goTo("scenes");
  };

  const save = useCallback((key, drawing) => {
    const report = (state) => { if (openKey.current === key) setSaveState(state); };
    if (openKey.current === key) setSaveState(state => state === "failed" ? state : "saving"); // a warning stays until a save works
    saveDrawing(key, drawing).then(() => report("saved"), () => report("failed"));
  }, []);

  const openDrawing = async (scene, key, blank) => {
    goTo("drawing");
    setActiveScene(scene);
    setSaveState(null);
    openKey.current = key;
    try {
      const drawing = await loadDrawing(key) || blank?.();
      if (openKey.current !== key) return;
      if (!drawing) throw new Error("This picture's pieces are missing.");
      latest.current = drawing;
      setOpen({ key, drawing });
      if (isUnsaved(key)) save(key, drawing);
      else if (drawing.layers.length > 0) setSaveState("saved");
    } catch {
      if (openKey.current === key) setOpen({ key, failed: true, retry: () => openDrawing(scene, key, blank) });
    }
  };

  const selectScene = (scene) => openDrawing(scene, sceneKey(currentUser.id, scene.id),
    () => newDrawing({ profileId: currentUser.id, sceneId: scene.id, ...pageSize() }));

  const keepDrawingEntry = (entry) =>
    openDrawing(SCENES.find(s => s.id === entry.sceneId), museumKey(currentUser.id, entry.id));

  const handleChange = useCallback((layers) => {
    const { key, drawing } = open;
    latest.current = { ...drawing, layers, updatedAt: new Date().toISOString(), ...(drawing.inMuseum && { unfinished: true }) };
    save(key, latest.current);
  }, [open, save]);

  const handleSaveToMuseum = async () => {
    const { key, drawing } = open;
    const { profileId, id } = drawing;
    const home = museumKey(profileId, id);
    setSaving(true);
    setNotice("");
    try {
      await saveDrawing(home, {
        ...drawing, layers: drawingData.layers, image: drawingData.image,
        inMuseum: true, unfinished: false, updatedAt: new Date().toISOString(),
      });
      updateProfile(profileId, data => {
        const artifacts = drawingData.artifacts;
        const entry = {
          id, sceneId: activeScene.id, sceneName: activeScene.title, period: activeScene.period,
          hasPieces: true, artifacts, caption: "", date: new Date().toISOString(),
        };
        return {
          ...data,
          museum: data.museum.some(m => m.id === id) ? data.museum.map(m => m.id === id ? { ...m, artifacts } : m) : [entry, ...data.museum],
          passport: data.passport.includes(activeScene.id) ? data.passport : [...data.passport, activeScene.id],
        };
      });
      // Only now is it safe to clear the scene for a new drawing.
      if (key !== home) saveDrawing(key, null).catch(() => {});
      if (openKey.current === key) goTo("museum");
    } catch {
      if (key !== home) saveDrawing(home, null).catch(() => {});
      if (openKey.current === key) setNotice("Your picture isn't in the Museum yet, but your drawing is still here. This device may be full. Let's try that again.");
    }
    setSaving(false);
  };

  const handleEditCaption = (entryId, caption) => {
    try {
      updateProfile(currentUser.id, data => ({ ...data, museum: data.museum.map(m => m.id === entryId ? { ...m, caption } : m) }));
      setNotice("");
    } catch {
      setNotice("Your caption isn't saved yet. This device may be full. Let's try that again.");
    }
  };

  if (!currentUser) {
    return (
      <ThemeContext.Provider value={themeValue}>
        <ProfilePicker onOpen={openProfile} />
      </ThemeContext.Provider>
    );
  }

  const navItems = [
    { id: "scenes", label: "Scenes", icon: "\uD83C\uDFAD" },
    { id: "museum", label: "Museum", icon: "\uD83C\uDFDB" },
    { id: "passport", label: "Passport", icon: "\uD83D\uDCD8" },
  ];

  return (
    <ThemeContext.Provider value={themeValue}>
      <div style={{ minHeight: "100vh", background: t.bg, fontFamily: FONT }}>
        {/* Header */}
        <div style={{ position: "sticky", top: 0, zIndex: 100, boxShadow: t.shadow }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "8px 20px", background: t.primary, color: t.primaryText,
          }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: isMobile ? 18 : 22, fontWeight: "bold", letterSpacing: 0.5 }}>Drawn to History</div>
              {!isMobile && <div style={{ fontSize: 12 }}>Historical Scene Builder</div>}
            </div>

            <div style={{
              width: 34, height: 34, borderRadius: "50%",
              background: t.bgCard, color: t.accent, display: "flex",
              alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: "bold",
            }}>
              {currentUser.displayName.charAt(0).toUpperCase()}
            </div>
            {!isMobile && <span style={{ fontSize: 14 }}>{currentUser.displayName}</span>}
            <button
              onClick={switchProfile}
              aria-label="Switch profile"
              style={{
                background: "transparent", border: `1px solid ${t.primaryText}`,
                borderRadius: 30, minHeight: 44, padding: "4px 16px", color: t.primaryText, fontSize: 13,
                cursor: "pointer", fontFamily: FONT,
              }}
            >
              Switch
            </button>
          </div>

          <div style={{
            display: "flex", justifyContent: "center", background: t.bgCard,
            borderBottom: `1px solid ${t.border}`,
          }}>
            {navItems.map((item, i) => (
              <button
                key={item.id}
                onClick={() => goTo(item.id)}
                aria-current={view === item.id ? "page" : undefined}
                style={{
                  flex: isMobile ? 1 : "none", minHeight: 48, padding: isMobile ? "6px 4px" : "6px 28px",
                  fontSize: isMobile ? 12 : 14, textTransform: "uppercase", background: "transparent",
                  color: view === item.id ? t.accent : t.text,
                  border: "none", borderLeft: i > 0 ? `1px solid ${t.borderLight}` : "none",
                  borderBottom: `4px solid ${view === item.id ? t.primary : "transparent"}`,
                  cursor: "pointer", fontFamily: FONT, fontWeight: view === item.id ? "bold" : "normal",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                }}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: isMobile ? 16 : 28 }}>
          {notice && (
            <div role="alert" style={{
              marginBottom: 16, padding: "12px 16px", fontSize: 15, color: t.danger, background: t.bgCard,
              border: `1px solid ${t.danger}`, borderRadius: 4,
            }}>{notice}</div>
          )}
          {view === "scenes" && (
            <SceneLibrary onSelectScene={selectScene} completedScenes={userData.passport} />
          )}

          {view === "drawing" && activeScene && (
            <div>
              <button
                onClick={() => goTo("scenes")}
                style={{
                  background: t.bgCard, border: `1px solid ${t.primary}`, borderRadius: 30,
                  padding: "6px 16px", minHeight: 44, cursor: "pointer", color: t.accent,
                  fontFamily: FONT, marginBottom: 16, fontSize: 13,
                }}
              >
                &larr; Back to Scenes
              </button>

              {!open && <div style={{ fontSize: 16, color: t.textSecondary, padding: 24 }}>Getting your drawing&hellip;</div>}
              {open?.failed && (
                <div role="alert" style={{ fontSize: 16, color: t.text, padding: 24, background: t.bgCard, border: `1px solid ${t.border}`, borderRadius: 4 }}>
                  <div style={{ marginBottom: 12 }}>We couldn&apos;t open this drawing just now. Nothing has been erased.</div>
                  <button
                    onClick={open.retry}
                    style={{
                      padding: "10px 24px", minHeight: 60, borderRadius: 30, cursor: "pointer", border: "none",
                      background: t.primary, color: t.primaryText, fontSize: 16, fontFamily: FONT, fontWeight: "bold",
                    }}
                  >
                    Let&apos;s try that again
                  </button>
                </div>
              )}
              {/* The drawing stays in place behind the Historian, so Keep drawing brings back everything, undo included. */}
              {open?.drawing && (
                <div style={{ display: drawingData ? "none" : "block" }}>
                  <DrawingCanvas
                    key={open.key}
                    scene={activeScene}
                    drawing={open.drawing}
                    saveState={saveState}
                    onChange={handleChange}
                    onRetry={() => save(open.key, latest.current)}
                    onSubmit={setDrawingData}
                  />
                </div>
              )}
              {drawingData && (
                <HistorianCompanion
                  scene={activeScene}
                  drawingData={drawingData}
                  saving={saving}
                  onKeepDrawing={() => { setNotice(""); setDrawingData(null); }}
                  onContinue={handleSaveToMuseum}
                />
              )}
            </div>
          )}

          {view === "museum" && (
            <HistoryMuseum museum={userData.museum} profileId={currentUser.id} onEditCaption={handleEditCaption} onKeepDrawing={keepDrawingEntry} />
          )}

          {view === "passport" && (
            <HistoryPassport completedScenes={userData.passport} />
          )}
        </div>
      </div>
    </ThemeContext.Provider>
  );
}
