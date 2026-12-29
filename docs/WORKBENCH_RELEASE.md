# OraPrompt — unified workbench release
The owner reviewed the Camera Lab workbench and requested the same smooth organization across the website and official production publication. The tested Phase 1 branch is the base.

## What changed
- Shared compact navigation across home, Prompt Studio, Camera Lab, saved prompts and about, including RTL/LTR. Editing routes use the available viewport, and browsing pages keep normal document scrolling.
- Prompt Studio adds a continuously visible reference illustration and live prompt excerpt, separated subject/model and visual details panels, and a full editable prompt panel. On mobile and tablets the three panels are tabs; on wide displays the editor and result sit side by side. The copy action remains visible in either layout.
- A labeled visual-group selector and previous/next controls replace a long accordion list. Every existing category, model, preset, compatible visual option, active-choice removal, conflict warning, custom background, text edit, save and reset remains available.
- Home now has direct entry points to both workspaces and a more compact layout. Saved prompts gains a local search and visible count without modifying saved data. About explains the two workspaces and their actual capabilities/limits.
- Service worker version updated to refresh the public assets. No added dependencies, paid services, database, user account, server-side scene upload, or engine changes. The selected reference is an original illustrative diagram, not a generated preview. Camera Lab remains the actual procedural 3D viewport. No new Lighting Lab or later phase implementation.

## Reproduce
`npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm start`. Run Python Playwright tests `tests/classic-workbench.py`, `tests/classic-catalog.py`, `tests/browser-smoke.py`, `tests/engineering-browser.py` and `tests/accessibility-smoke.py` with `BASE_URL`, optional `CHROMIUM_EXECUTABLE`, and `AXE_CORE_PATH` for the accessibility test. Test assets are original, locally stored diagrams and procedural models. Automated device emulation is not a physical device performance or external generator fidelity test.

## Actual release-candidate validation (2026-12-30)
- TypeScript, ESLint, production build and 20/20 automated engine/camera tests passed.
- 12/12 full classic workbench journeys passed: 320×568, 390×844, 768×1024, 844×390 landscape, 1024×768 and 1440×1000 in Arabic and English. The category reference and selected option update live without moving the preview or document; editable output, persistent clipboard, tabs and aspect-ratio options passed.
- All 66 distinct visual choices were checked in the actual browser across four categories, including commercial clothing mode; every applicable group and ordered card label matched the catalog.
- Original 40 route/viewport/language checks passed, plus categories, validation, clipboard, edits, favorites (including search), storage recovery, conflict warnings and offline reload.
- Camera regression passed: lens vs dolly, 12 camera views, roll, pointer and wheel, projection/ratio, five existing adapter logic, local save/restore, JSON import/export and rejection, 2D projection, simulated WebGL context loss/retry, offline reload/compile (111 cached entries), and 10 layout/language checks. No uncaught page errors; four failed resource-load console entries in the intentionally offline/context-loss session.
- 22 automated axe WCAG 2 A/AA and WCAG 2.1 AA scans on classic/browse pages and studio tabs at 390 and 1440 px in both languages reported zero violations and no console errors. Not a complete accessibility certification.
- The full engineering engine, original catalog, references, camera UI, dependencies, storage schema and security headers were unchanged relative to the approved Phase 1 branch. Only the shared navigation, classic UI, browse pages, cache version, documentation and tests changed. Actual external image model fidelity and physical-device performance remain unverified.
