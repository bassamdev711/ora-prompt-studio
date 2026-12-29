# Camera Lab — workbench UX refinement

## User problem
On mobile, changing the subject to Interior required scrolling back to the camera view to check the result. The same long-page layout separated camera controls and output from the live reference.

## Implementation
- Engineering route now uses a bounded, responsive workbench. On mobile and tablets, the reference stage remains in view above the Scene, Camera and Prompt tabs; only the active settings panel scrolls. On wide screens, the scene controls, preview and inspector form three independent columns. Landscape phones use two columns.
- Camera sections offer direct Angles, Lens and Focus navigation. The camera panel scrolls independently; switching panels preserves the same SceneDocument and mounted viewport.
- The preview can expand to occupy the workbench and exit via the same control or Escape. On touch layouts a button/drag handle expands or restores settings-panel height. The copy action is always available.
- Scene selection replaces an unedited example description with the appropriate Product / Person / Interior example while preserving a custom description. Scene saving, restoration, import/export and offline preparation remain under Manage scene.
- The stage fits both the available width and height without distorting camera aspect ratio. The narrowest short portrait layouts use the existing camera HUD instead of duplicating all four readouts.
- The route-specific shell leaves the classic four-route experience unchanged. Service worker cache version updated to refresh the workbench; no new dependencies, cloud services, model assets or changes to the camera compiler.

## Test procedure
Run npm run typecheck, npm test, npm run lint, npm run build and then npm start. Run tests/engineering-ux.py against the production server with BASE_URL and optionally CHROMIUM_EXECUTABLE. Run tests/engineering-browser.py and tests/browser-smoke.py for camera and classic regressions. The UX test checks both languages, the user's exact subject-to-interior flow (actual canvas pixel change), custom description preservation, no document scroll, independent panel scroll, direct camera-section navigation, aspect fidelity, changing tabs, expanded view, drawer height and clipboard. Real phone/GPU performance and external image model fidelity are not certified by software Chromium tests.

## Actual validation (2026-12-30, local production build)
- TypeScript, ESLint, production build, 20/20 unit tests passed. No engine, catalog, package manifest, original studio/favorites/about or security configuration changes.
- 16/16 full UX journeys passed across 320×568, 390×844, 430×932, 768×1024, 844×390 landscape, 1024×768, 1280×720 and 1440×1000 in Arabic and English. Verified actual subject geometry change without viewport relocation/document scroll, custom description, camera-section jump focus, all three tested aspect ratios, expanded view, drawer toggle and clipboard.
- Separate touch/pointer test passed for Interior selection and drawer drag/restore. Axe WCAG 2 A/AA and WCAG 2.1 AA scan reported zero violations in 10 workbench panel/language/size combinations (390 and 1440 widths). Reproduce with tests/engineering-accessibility.py, AXE_CORE_PATH and CHROMIUM_EXECUTABLE. Automated scan is not a complete accessibility certification.
- Camera regression passed: lens/position distinction, 12 camera views, roll, pointer/wheel, projection, ratio, locale and adapter, projected fallback, JSON/persistence, simulated WebGL context loss/retry, offline reload and compile (111 cached entries) and 10 layout/language combinations. No uncaught page errors; four failed resource loads in the intentionally offline/context-loss session, as in the prior phase.
- Classic studio full regression passed: 40 viewport/route/language combinations, choices, clipboard, persistence, favorites, offline, warning and corrupt local storage recovery.
- All browser tests ran on software-rendered Chromium with emulated viewports/touch; no actual-device or external AI generation fidelity claims.
