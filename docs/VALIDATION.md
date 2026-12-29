# Validation record — 30 Dec 2026
Local production build, not a remote Vercel deployment.

| Check | Result |
|---|---|
| TypeScript check | Passed |
| ESLint | Passed |
| Node engine unit tests | 6 passed |
| Next.js production build (16.5.3) | Passed; all four public pages prerendered |
| npm audit and npm audit --omit=dev | 0 known vulnerabilities reported at the time of testing, not a security certification |
| Browser | Chromium: 4 routes at 320, 390, 768 and 1440 px; no unintended horizontal document overflow |
| Interactions | Category filtering, empty subject validation, Midjourney ratio, escaped text, editable output, clipboard, favorites, Arabic/English, persistence, reset, conflict warnings passed |
| Local storage | Invalid JSON and malformed favorite recover safely |
| PWA | Service worker took control; after initial online visit, studio reloaded offline and prompt generation worked |
| Reference assets | 70 original local SVG diagrams with provenance notice |
| Actual output from external image models | Not tested; external providers may require accounts, credits or fees. OraPrompt never calls them |
| Physical phone PWA installation | Not independently verified; support varies by browser |

Reproduce browser smoke: install Python Playwright, run `playwright install chromium`, launch `npm start` in another terminal, then run `python tests/browser-smoke.py`. Optionally set `BASE_URL` or `CHROMIUM_EXECUTABLE`. The script writes two screenshots; these are not committed.

## V1.0.0 — Cyber Green visual identity redesign
Local production validation on Chromium:
- Engine/types/catalog and persistence implementation were checked against the previous commit and remain unchanged (66 options, 4 categories, 4 presets, 5 adapters).
- TypeScript, ESLint, all six existing engine tests and production build: passed.
- Mobile touch interaction, active option removal, sticky copy button, preview/edit, favorites, locale switch, category filtering, reset, conflicts, reload/persistence and malformed storage recovery: passed.
- Offline test: service worker cached all ten local WOFF2 subsets, then studio reloaded offline and composed a new prompt.
- Accessibility: axe-core WCAG 2 A/AA and WCAG 2.1 AA automated rules, four routes in Arabic and English, at 390 px and 1440 px (16 scans): zero violations reported. Automated scans do not constitute full accessibility certification.
- Palette contrast ratios: white/deep black 20.03:1; muted/surface 7.31:1; Cyber Green/deep black 14.67:1; warning/deep black 11.55:1; error/surface 5.50:1.
- npm audit (including dev dependencies): zero known vulnerabilities reported.
- Visual references: 16 camera/lighting drawings revised; all other reference files retained. They remain instructional vector diagrams, not photorealistic model output.
- No console errors in the tested online browser sessions; expected offline fetch conditions distinguished from runtime exceptions.
- External image generation quality and installing the PWA on physical devices were not verified; no external API calls or paid tests were made.
- Responsive browser smoke: 40 route/width/locale combinations (320, 390, 768, 1024, 1440 px × four public pages × Arabic and English) passed with no unintended horizontal overflow. Mobile header brand/language alignment and copy control visibility were checked.
