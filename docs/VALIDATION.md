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
