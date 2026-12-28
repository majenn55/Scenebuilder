# CLAUDE.md

## Repository Overview

**Drawn to History — Historical Scene Builder** is a single-page React application where students (ages 9–13) draw historical scenes based on prompts and receive feedback from an AI companion ("The Historian"). It features a scene library, freehand drawing canvas with stamp tools, an AI companion, a personal History Museum portfolio, and a History Passport stamp collection. The project is built with Vite and uses no external UI libraries — all styling is inline.

## Project Structure

```
Scenebuilder/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                  # CI pipeline (lint + build)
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
│   └── App.jsx                     # Entire application (single-file)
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
```

## Architecture — App.jsx

The entire UI lives in `src/App.jsx` as a set of co-located components:

| Component              | Purpose                                                         |
|------------------------|-----------------------------------------------------------------|
| `App` (default export) | Root layout, theme provider, navigation, view router, user auth |
| `ThemeContext`          | React Context providing `t` (theme colors) and `d` (density) via `useTheme()` |
| `LoginScreen`          | Multi-user login with historical event backgrounds, create/sign-in flows |
| `SceneLibrary`         | Home view — grid of 10 historical scenes with grade-band filters |
| `DrawingCanvas`        | HTML5 Canvas drawing surface with pencil, brush, eraser, color palette, stamp library, undo/redo |
| `HistorianCompanion`   | AI companion feedback panel — observation, fact, missing-element hint, follow-up question |
| `HistoryMuseum`        | Personal gallery of completed drawings with editable captions |
| `HistoryPassport`      | Visual stamp collection tracking completed scenes across eras |

### Theming

Theme colors defined in the `themes.light` object. Each provides named color tokens (e.g., `t.primary`, `t.bgCard`, `t.gold`). Components access via `useTheme()` returning `{ t, d }`.

### Data

- **SCENES** — 10 launch scenes with title, period, location, grade band, scene-setter text, prompt, stamps, and accuracy criteria
- **STAMP_CATALOG** — 60+ historically-themed stamps organized by category (people, structures, vehicles, objects, nature)
- **LOGIN_BACKGROUNDS** — Rotating historical event backgrounds for the login screen
- **User data** persisted per user in localStorage (drawings, passport stamps, museum entries)

### Navigation

View routing is state-driven via `view` in `App`. Views: `scenes`, `drawing`, `museum`, `passport`.

### Multi-User System

- Users stored in localStorage under `dth_users`
- Each user's drawings/progress stored under `dth_data_{userId}`
- Login screen shows existing users for quick switching
- No email required — username + password only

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
- Historical content should be factual and age-appropriate for students ages 9–13
- The AI companion tone is encouraging — never says "wrong" or "incorrect"
