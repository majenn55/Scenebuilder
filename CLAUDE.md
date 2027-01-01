# CLAUDE.md

## Repository Overview

**Drawn to History — Historical Scene Builder** is a single-page React application where people of all ages, from young kids to adults, draw historical scenes based on prompts and receive feedback from an AI companion ("The Historian"). It features a scene library, freehand drawing canvas with historical artifacts, an AI companion, a personal History Museum portfolio, and a History Passport stamp collection. The project is built with Vite and uses no external UI libraries — all styling is inline.

## Project Structure

```
Scenebuilder/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                  # CI pipeline (lint + test + build)
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   ├── feature_request.md
│   │   └── historical_era_request.md
│   ├── pull_request_template.md
│   ├── CONTRIBUTING.md
│   └── FUNDING.yml
├── public/
│   └── favicon.svg                 # App favicon
├── index.html                      # Entry HTML (Vite) with iPad icon support
├── package.json                    # Dependencies and scripts
├── vite.config.js                  # Vite configuration
├── eslint.config.js                # ESLint configuration
├── CLAUDE.md                       # AI assistant guidelines (this file)
├── README.md                       # Project description
├── src/
│   ├── main.jsx                    # React DOM entry point with ErrorBoundary
│   ├── index.css                   # Global CSS reset
│   ├── App.jsx                     # All screens (single-file)
│   ├── profiles.js                 # Profiles, captions and passport in localStorage
│   ├── drawings.js                 # Saves and loads drawings in IndexedDB
│   ├── artifacts.js                # Artifact pictures by time period, and their license credit
│   ├── drawing.js                  # Picture layers, undo, painting, Apple Pencil input rules
│   ├── drawing.test.js             # Drawing and artifact tests
│   ├── drawings.test.js            # Tests for saving, full storage and newer versions
│   ├── saving.test.jsx             # Tests that no drawing is lost, screen by screen
│   ├── testHelpers.js              # Shared test steps; find buttons with these, not by role (slow)
│   ├── fakeDeviceStorage.js        # Stand-in for IndexedDB in tests
│   └── App.test.jsx                # Profile, library and artifact screen tests
└── dist/                           # Production build output (gitignored)
```

## Tech Stack

- **Runtime:** React 19 (hooks only, no class components)
- **Build:** Vite 7
- **Styling:** Inline styles via JS objects (no CSS modules, no Tailwind, no styled-components)
- **State:** React `useState` / `useContext` + localStorage for persistence — no external state library
- **Linting:** ESLint with `@eslint/js` and `eslint-plugin-react-hooks`

## Development Commands

```sh
npm install          # Install dependencies
npm run dev          # Start dev server (http://localhost:5173)
npm run build        # Production build to dist/
npm run preview      # Preview production build locally
npm test             # Run the tests (Vitest)
```

## Architecture — App.jsx

The entire UI lives in `src/App.jsx` as a set of co-located components:

| Component              | Purpose                                                         |
|------------------------|-----------------------------------------------------------------|
| `App` (default export) | Root layout, theme provider, navigation, view router, open profile |
| `ThemeContext`          | React Context providing `t` (theme colors) and `d` (density) via `useTheme()` |
| `ProfilePicker`        | Pick or create a password-free profile, over historical event backgrounds |
| `SceneLibrary`         | Home view — 10 historical scenes grouped by time period, with grade-band filters |
| `DrawingCanvas`        | HTML5 Canvas drawing surface with move, pencil, brush, eraser, paint (one part of an artifact or all of it), text (Apple system fonts only), color palette, undo/redo, and controls to select one or many items and resize, recolor and layer them |
| `ArtifactDrawer`       | Artifacts for the scene and for every time period; tap one to add it |
| `HistorianCompanion`   | AI companion feedback panel — observation, fact, missing-element hint, follow-up question |
| `HistoryMuseum`        | Personal gallery of completed drawings with editable captions |
| `HistoryPassport`      | Visual stamp collection tracking completed scenes across eras |

### Theming

Theme colors defined in the `themes.light` object. Each provides named color tokens (e.g., `t.primary`, `t.bgCard`, `t.gold`). Components access via `useTheme()` returning `{ t, d }`.

### Data

- **SCENES** — 10 launch scenes with title, period, location, grade band, era, scene-setter text, prompt, artifacts, and accuracy criteria
- **ERAS** and **ARTIFACTS** (`src/artifacts.js`) — time periods in order, and 189 one-color artifact pictures. Most are from game-icons.net under CC BY 3.0, so `ARTIFACT_CREDIT` must stay visible in the app
- **PROFILE_BACKGROUNDS** — Rotating historical event backgrounds for the profile screen
- **User data** persisted per user in localStorage (passport stamps, Museum entries with captions)
- **Drawings** persisted per user in IndexedDB, as movable layers. Pictures saved before this are flat images inside their Museum entry and must keep working

### Navigation

View routing is state-driven via `view` in `App`. Views: `scenes`, `drawing`, `museum`, `passport`.

### Profiles

- `src/profiles.js` is the only place that reads or writes profiles and their progress
- Profiles are stored in localStorage under `dth_users`, and the open one under `dth_current_user`
- Each profile's progress and Museum entries stored under `dth_data_{profileId}`, so never change a profile's id
- A profile is a name, opened with a tap. Never ask for or store a password
- `removeSavedPasswords()` runs on every start and turns accounts from older versions into profiles

### Saving drawings

- `src/drawings.js` is the only place that reads or writes drawings. Save after every finished change, never behind a button
- Each profile has one open drawing per scene (`{profileId}/scene/{sceneId}`), which moves to `{profileId}/museum/{id}` when it goes into the Museum
- If a drawing can't be read, say so. Never open a blank one in its place, because saving that would erase the real one
- Saved drawings name artifacts and number their painted parts, so never remove an artifact's id or reorder its pieces in `ARTIFACTS`
- When you change the saved format, raise `VERSION` and keep opening older versions

## Git Workflow

- **Default branch:** `main`
- Develop on feature branches and merge into `main` via pull requests
- Write clear, descriptive commit messages summarizing the "why" of a change

## Conventions for AI Assistants

- Read existing files before proposing modifications
- Do not create files unless they are necessary to complete the task
- Keep changes minimal and focused on what was requested
- All styling is inline JS objects — follow the existing pattern, do not introduce CSS files or class-based styling
- Use the `useTheme()` hook to access theme colors (`t`) and density config (`d`) — never hardcode colors
- Do not add unnecessary comments, docstrings, or type annotations to unchanged code
- Prefer editing existing files over creating new ones
- Do not commit files containing secrets or credentials (e.g., `.env`, API keys)
- Run `npm run build` to verify changes compile before committing
- Historical content should be factual and age-appropriate, since young kids use the app (see `docs/team/design-guide.md` for the three complexity levels)
- The AI companion tone is encouraging — never says "wrong" or "incorrect"

## Scene Builder agent team

Four project subagents live in `.claude/agents/`. The main session coordinates them; they can't call each other.

| Agent | Owns |
|---|---|
| product-manager | Requirements, acceptance criteria, test plans, release briefs |
| design-lead | Design guide, screen specs and flows, design review of screen changes |
| engineering-lead | Technical design, code, tests, code review verdicts, release sign-off |
| devops | CI, environments, merges, versions, TestFlight and App Store uploads |

Also on the team:
- **Claude PR review** (`.github/workflows/claude-code-review.yml`): a fresh-context review on every pull request in GitHub, posted as inline comments. It checks code against these rules and screen changes against the design rules below. It never approves or merges.
- **Weekly check** (`docs/team/weekly-check.md`): sprint review and plan, hygiene, stats and OKRs, drafted once a week for Alex to save. It also runs the two-week agent review (`docs/team/agent-review.md`).

Normal flow: product-manager writes the story → design-lead drafts the screen spec if it changes what users see → the weekly check puts it in a sprint → engineering-lead builds on a branch and opens a PR → Claude PR review comments → design-lead reviews screen changes → engineering-lead resolves comments and gives a verdict → devops merges after Alex approves → Alex tries the TestFlight build with his kids → product-manager drafts the release brief → Alex approves → devops ships.

Rules for the main session:
- Every agent ends its reply with a Handoff block (task, result, sources, open items, next). Act on its Next line or bring it to Alex; don't copy the handoff into issues or pull requests that already say the same.
- The first time an agent does real work, fill in its first-use date and review date (14 days later) in `docs/team/agent-review.md`. Change or remove an agent only after Alex says so.
- Nothing merges into `main`, gets tagged, uploaded to TestFlight or submitted to App Review without Alex approving that exact step in this session. A teammate's verdict or the PR review is advice, not approval.
- When the product-manager returns a brief marked `Awaiting Alex`, show Alex the summary and the path and wait. Record `Approved by Alex on <date>` in the brief only after he says so in his own words.
- If the release gate hook blocks a command or Alex declines a prompt, stop. Don't look for another way.
- All ages, young kids included: no third-party ads, no third-party analytics that send identifying or device data, AI calls disclosed and behind parent permission. The PR review checks changes against these rules.
- Design rules for any change to screens, copy, icons or sounds (full guide: `docs/team/design-guide.md`; flag any break):
  - Tap targets at least 44 by 44 points; one main action per screen; undo always one tap away on the canvas.
  - Every scene has a level (Starter, Explorer, Maker). Starter scenes finish without reading or Maker tools; Maker never looks childish; main actions in Starter and Explorer are about 60 points.
  - Icons have a short label (Starter may use a picture with a spoken hint instead); plain words suited to the level; errors never blame the user.
  - Dynamic Type, VoiceOver labels on every control, text contrast at least 4.5 to 1, no meaning by color alone, respect Reduce Motion.
  - Parental gate before any link out, purchase, permission request, settings or teacher mode, at every level. The app will be listed in a general App Store category (such as Entertainment) with a 4+ rating, not the Kids category, but these rules stay because young kids use it.
  - No third-party SDKs, fonts, ads, analytics or tracking on any screen.
- Team files: `docs/team/` (PRD, backlog, design guide and specs, sprints, releases, OKRs, metrics, branch protection, weekly check, agent review).

Stack: React 19 + Vite 7 single-page web app, all UI in `src/App.jsx`, drawings in IndexedDB and the rest in localStorage. Platform: a web app wrapped for the App Store (Alex's decision, 2026-12-28), not a native iOS rewrite. The wrapper (for example Capacitor) isn't set up yet. Tests: `npm test`. Lint: `npm run lint`. Build: `npm run build`. CI runs all three on every pull request.
