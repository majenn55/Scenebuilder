# Scene Builder design guide

Who it's for: everyone from young kids to adults, drawing on iPhone and iPad. Scenes come in levels of complexity, from big simple shapes to detailed designs. Young kids will use it, often without an adult beside them, so the safe defaults below hold everywhere in the app, for every level.
The design lead keeps this guide. The pull request review checks screen changes against it. Watching real people use a TestFlight build, kids and adults, beats any rule here.

## 1. Complexity levels
Each scene or design has a level. The level changes how much is on screen, never the safety rules.

| Level | Who it suits | What's on screen |
|---|---|---|
| Starter | Young kids, about 4 to 7, including pre-readers | A few large shapes and colors, about 5 tools at most, picture-first with spoken or icon hints, no reading needed to finish a scene |
| Explorer | About 8 to 12 | More shapes and tools, short labels, simple layers or stickers, gentle hints |
| Maker | Teens and adults | Full tool set, fine detail, layers, precise controls, Apple Pencil and keyboard shortcuts |

- The level comes from the scene, and anyone can move up or down. Don't ask for an age to choose a level.
- A new tool appears in the highest level first. Moving it down a level needs Alex's agreement and a note in Changes.
- Every level works on its own: a Starter scene never needs a Maker tool to finish.

## 2. Touch and layout
- Every tap target is at least 44 by 44 points (Apple's minimum). Main actions in Starter and Explorer are bigger, about 60 points, with at least 8 points between targets. Maker can use standard sizes for fine tools, but its main actions stay at least 44 points.
- One main action per screen, in the same place every time. Undo is always one tap away on the canvas, at every level.
- Keep tools within reach: on iPad, tool bars on the sides or bottom, not the top center. Nothing important near the screen edges where the system swipes.
- Works in portrait and landscape on iPad, and on the smallest supported iPhone, without cut-off text.
- Anything important has a visible button. Gestures like long press or two-finger swipe can be shortcuts, mostly in Maker, never the only way.

## 3. One look for every age
- One visual style across levels: friendly and clean, not babyish. Starter gets bigger shapes and brighter accents, not a different cartoon look, so an adult on a Starter scene doesn't feel talked down to, and a kid on a Maker scene doesn't feel lost in a pro tool.
- Simple, rounded icons; no mascot that talks down to the user.
- Words are plain and warm everywhere. Starter uses pictures where it can; Explorer uses short sentences at about a 3rd to 4th grade reading level; Maker can use normal app wording.

## 4. Words, icons and feedback
- Icons come with a short label, except in Starter, where a clear picture plus a spoken or animated hint can stand in for one.
- Tell people what happened: every tap gets visible feedback, and saving is automatic with a small "Saved" sign.
- Errors never blame the person. Say what to do next ("Let's try that again") and keep their drawing.
- The AI historian is warm, short and suited to the level, never shames a drawing, and says when it isn't sure. If the AI call fails, the screen still works and explains it simply.
- No timers, streak pressure or "don't lose your progress" nudges.

## 5. Accessibility
- Text supports Dynamic Type and stays readable at larger sizes.
- Text contrast at least 4.5 to 1 (3 to 1 for large text and icons). Never use color alone to show meaning.
- Every button and image has a VoiceOver label.
- Respect Reduce Motion; no flashing.
- Sounds are optional, and nothing depends on hearing them.

## 6. Safety and privacy (every level)
App Store listing: a general category such as Entertainment, not the Kids category, with a 4+ age rating (Alex's decision, 2026-12-17). Young kids will still use the app, so these rules hold at every level.
- A parental gate (a task an adult can do and a young child can't easily guess, not a simple "tap if you're a grown-up") comes before any link out of the app, any purchase, any permission request (camera, photos, microphone), and settings or teacher mode.
- No third-party ads. No third-party analytics, tracking or SDKs that send identifying or device information.
- Drawings sent to the AI model are explained in plain words in settings and need permission first, given behind the gate.
- No sign-in, chat with strangers, or public sharing on drawing screens.
- Keep the 4+ age rating: no content or feature that would raise it.

### Kids category (not chosen)
Alex chose a general category instead. Kept for reference in case that changes; the Kids category (App Store rules 1.3 and 5.1.4) would add these rules on top of section 6:
- Pick one Kids age band (5 and under, 6 to 8, or 9 to 11); the listing and screenshots must fit that band, which suits the Starter and Explorer levels more than Maker.
- No third-party analytics or ads at all, and no links out or purchases except behind the parental gate.
- Apple checks the parental gate and privacy policy more closely, and moving out of the category later is hard.

## 7. Look and feel
- Follow Apple's Human Interface Guidelines for system controls, navigation and safe areas. Use the system font unless the guide is changed.
- A small, consistent set of colors and icons; record them here once chosen.
- Light and dark mode both readable.

## Changes
- 2026-12-17: first version (ages 9 to 13).
- 2026-12-17: reworked for all ages with three complexity levels. Safety rules kept for every level. Kids category rules moved to an add-on, since the listing choice was still open.
- 2026-12-17: Alex chose a general App Store category (such as Entertainment) with a 4+ rating, not the Kids category. Safety rules unchanged; Kids section marked not chosen.
