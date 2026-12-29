# OraPrompt | أورا برومبت
**A visual prompt engineering studio by ORASOFT / Bassam Alhakim.**

OraPrompt helps merchants and creators compose image prompts directly in their browser using visual cards. This is a rules-based, deterministic tool, not an image generator. It does not send prompts to external APIs, require authentication, collect user accounts, or implement payments.

## MVP
- Commercial, cinematic, character and interior workflows with category-specific choices.
- Camera, lighting, background, style, posture (character and clothing), ratio, quality, atmosphere and preservation constraints.
- Five adapters: ChatGPT, Gemini, Grok, Midjourney, FLUX. Model-friendly natural language; Midjourney uses its documented `--ar` flag. Input subject text remains untranslated.
- Editable live output, copying, reset, local favorites/settings, bilingual Arabic/English RTL/LTR, PWA manifest and offline cache.
- Conflict warnings retain choices rather than silently changing them.
- Original local SVG diagrams illustrate the selectors; they are not sample AI outputs.

## Run
Requires Node.js compatible with Next.js 16 (Node.js 20.9 or newer).
```sh
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm start
```
Use the production build to test the service worker. PWA installation depends on the browser. After initial online load, public app assets are cached. Clearing browser data removes drafts, preferences and favorites.

## Architecture
- `app/`: Next.js App Router routes.
- `components/`: interactive UI and versioned local persistence.
- `data/library.json`: bilingual catalog, categories, options and presets.
- `engine/`: validation, deterministic composition, conflict warnings, model adapters.
- `public/references/`: original visual diagrams and source notice.
- `tests/`: engine tests.

Edit the catalog and matching reference assets to extend options. Keep identifiers stable, category filters valid, and prompts positive and descriptive. No unverified provider-specific command flags.

## Security & privacy
User-entered text is rendered via React controls, never injected as HTML. Input length and saved data are validated; corrupted local storage falls back safely. The app uses no external service requests for prompt construction, no server-side user database and no secret/API keys. Security headers in `next.config.ts` limit allowed resources and disable framing, camera, location, etc. The service worker caches only allowlisted same-origin public assets/routes. This is a client-only MVP, not a security certification.

## Model references
- [OpenAI image generation](https://platform.openai.com/docs/guides/image-generation)
- [Gemini image generation](https://ai.google.dev/gemini-api/docs/image-generation)
- [xAI image generation](https://docs.x.ai/developers/models/grok-imagine-image)
- [Midjourney aspect ratio](https://docs.midjourney.com/hc/en-us/articles/31894244298125-Aspect-Ratio)
- [FLUX prompting guide](https://docs.bfl.ml/guides/prompting_guide_flux2)

Actual generation is external and model-dependent. No promise of matching a reference exactly; attach the reference in the chosen platform as needed. Live provider comparison requires running the same prompt on each provider. No external model trials or paid calls were performed by this app.

## Deployment
Import this repo into Vercel, select Next.js, and build with npm. No environment variables required. Review Vercel hosting plan terms before commercial use. A deployment link is only added once verified.

## Provenance
Bootstrapped from [Vercel Next.js Boilerplate](https://vercel.com/templates/next.js/nextjs-boilerplate) ([source](https://github.com/vercel/vercel/tree/main/examples/nextjs)), released under Apache-2.0; template configuration adapted for OraPrompt. The original Apache-2.0 notice is retained in LICENSE. All new interface, catalog, and illustration code is independently authored for this project.

## Version 1.0.0 — Cyber Green identity
A visual redesign preserving the existing deterministic engine, catalog (66 options and 4 presets), five adapters, locales, storage schema and security configuration.
- Centralized design tokens, deep black background, white text, and exact `#00FF41` primary.
- Self-hosted Space Grotesk, IBM Plex Sans Arabic, JetBrains Mono WOFF2 subsets with their license notices under `public/fonts/`.
- Lucide icons, new geometric brand icon, favicon, PWA icons, and Open Graph image.
- Refined home and workflow instructions, active selections with individual removal, mobile sticky copy / preview control, code-editor prompt panel.
- Camera and lighting diagrams revised to show consistent subject geometry; all 70 reference paths still present.
- Service worker cache updated and includes local fonts; no additional API or account.
- Reproduce accessibility smoke: install axe-core in a separate development directory, point `AXE_CORE_PATH` to its `axe.min.js`, and run `python tests/accessibility-smoke.py` against a running production build. Full details in [validation record](docs/VALIDATION.md).

## Visual Engineering Engine — Phase 1 preview
The separate `/engineering` workspace adds a local, serializable SceneDocument, calibrated camera math, 12 angle presets, 7 lenses, perspective/orthographic framing, WebGL viewport and a projected 2D fallback. Its camera compiler bridges into the existing five adapters. The original text studio remains available. The preview is not a full scene editor or an AI image generator. See [phase 1 validation](docs/PHASE1_VALIDATION.md) and [third-party notices](docs/THIRD_PARTY_PHASE1.md).

The Phase 1 UX refinement is documented in [workbench UX notes](docs/PHASE1_UX.md). It preserves the original camera and prompt engines while keeping the live scene visible and editing panels independently scrollable.

The unified workbench release extends the same responsive interaction pattern to Prompt Studio and shared navigation; see [release validation](docs/WORKBENCH_RELEASE.md).
