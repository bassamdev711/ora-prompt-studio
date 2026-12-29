# OraPrompt — Visual Engineering Engine / Phase 1 validation
Base: stable main 8857d0c1d8d2d2136229b7bf9e311ffe677e2d07. Development is isolated from production.

## Delivered
- Serializable versioned SceneDocument, strict validation, defaults and local save/restore/JSON interchange. The current phase models camera and a procedural reference subject; models are not user-uploaded assets.
- True Three.js/R3F preview: perspective/orthographic camera, position/target, azimuth/elevation/roll, lens/sensor field of view, aspect framing, 12 camera views, 7 focal lengths, optical focal length independent of dolly distance. Pointer orbit, pan, wheel/pinch and manual controls; 2D projected fallback and WebGL recovery.
- Deterministic camera-to-existing-prompt bridge (five original model adapters, Arabic and English). Midjourney gets its documented aspect-ratio flag only; other targets get natural language. This cannot guarantee output geometry in external models.
- Lazy loading, quality choices, on-demand rendering, offline preparation, no new API/account/database or external scenes.
- Source: app/engineering, features/engineering, engine/scene, tests/scene-{camera,bridge}.test.ts; shell navigation, global mobile nav grid, service worker, package manifests, and old smoke assertions updated. Original promptBuilder, library, state and security config unchanged.
- Aperture/DOF are metadata and prompt cues, not a physically accurate blur simulation. Fixed procedural reference geometry/lighting; Lighting Lab, editable objects, full compiler, multi-project manager, reference export and cross-model benchmark remain future phases.

## Actual results (2026-12-30, local production build)
- TypeScript, ESLint, production build: pass. 20 automated unit tests: 6 original + 8 camera + 6 bridge, all pass.
- Original browser regression: 40 route/viewport/language cases, choices, conflicts, clipboard, favorites, corrupt-storage recovery and offline pass.
- Engineering browser: WebGL2 software Chromium, lens pixel change and camera-distance invariant, dolly without lens change, 12 views, roll, pointer/wheel, perspective/orthographic, aspect, adapters, translation, projected 2D, local save/restore, JSON import/export + invalid rejection, simulated WebGL loss/retry, offline reload/compiler (115 cache entries), and 10 viewport/language combinations (320–1440 px) including touch tap: pass. No uncaught page errors; four ERR_FAILED resource console messages were observed in the context-loss/offline test session. Do not interpret this as a clean console in every condition.
- npm audit reported zero known vulnerabilities at test time. No external generation calls or hardware devices used.

## Measured performance (single cold local Chromium sample; SW blocked)
| Route | Stable encoded JS bytes | Phase 1 encoded JS bytes | Stable DOMContentLoaded ms | Phase 1 DOMContentLoaded ms |
| --- | ---: | ---: | ---: | ---: |
| / | 173037 | 185927 | 287 | 531 |
| /studio | 173037 | 160372 | 585 | 412 |
| /engineering | — | 456061 | — | 560 |

The Three.js-heavy chunk was requested only on /engineering. Network-idle times were respectively 3311/2509 ms (home), 1321/1310 ms (studio), 3234 ms (engineering). These are local samples, not field latency or device performance guarantees. During scripted pointer drag, 107 requestAnimationFrame samples had median 16.7 ms and p95 33.3 ms; these are callback intervals, not measured renderer FPS. JS heap after opening engineering 1/5/10 times: 13,599,424 / 17,415,613 / 19,539,242 bytes. Increasing heap warrants a controlled-GC and real-device memory/VRAM investigation; it does not establish or rule out a leak. Real low-end hardware, touch pinch on physical devices, external model output fidelity and broad accessibility audits are outstanding.

## Reproduce
Run npm ci, npm run typecheck, npm test, npm run lint, npm run build and npm start. Use Python Playwright with Chromium installed; optionally set CHROMIUM_EXECUTABLE, BASE_URL for tests/engineering-browser.py; the test writes three screenshots locally. For comparison start the stable and branch production builds at BASELINE_URL and BRANCH_URL and run tests/engineering-performance.py. Use software rendering where hardware WebGL is unavailable. Recheck access and Vercel Preview status for the exact branch commit; never merge into main without review.
