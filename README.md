# Karim Yehia — Portfolio

Version B connects digital documentation, curation and museology, and selected artworks through a Three.js constellation, photographic journeys and conventional project navigation. Built with Vite, JavaScript, CSS and an original Web Audio soundscape; fonts and selected project media are bundled locally.

Version B is published at [kareemyah.github.io/Portfolio](https://kareemyah.github.io/Portfolio/). Version A remains available at [Portfolio/version-a](https://kareemyah.github.io/Portfolio/version-a/), on branch `version-a`, and at tag `version-a-v1`.

The Version B snapshot before the galaxy and sound upgrade is tagged `version-b-before-galaxy` (`8772a59`) and archived at [Portfolio/version-b-1](https://kareemyah.github.io/Portfolio/version-b-1/).

## Spatial experience

- Choose **Enter with sound** or **Enter quietly**. The original synthesized score starts only after an explicit sound gesture; mute and volume stay available across routes. Hidden pages suspend audio. Returning to the site never implies permission to autoplay.
- Selecting a constellation node makes a short camera flight directly into its destination. Escape or Reset cancels the flight. Crossing meteors and nebula light share the existing pause control.
- Lifta opens with four photographs in depth. Native scrolling and touch swipes move the camera through them; chapter buttons provide a keyboard-accessible alternative. Reduced motion and short viewports present the four images as ordinary static figures, keeping every caption and control reachable. WebGL loss retains an image-based journey.
- The project collection and case studies include captioned OpenVL photographs; the supplied archival-reconstruction film retains playback, scrubbing and its particle treatment.

`docs/EXPERIENCE-MASTER-PROMPT.md` records the owner's brief in columns and the execution prompt. `docs/SPATIAL-ART-DIRECTION.md` records the research and official technical references.

## Develop and preview

Requires Node.js 20.19+ or 22.12+ (validated with Node 24).

```sh
npm ci --cache /workspace/.npm-cache
npm run dev -- --strictPort
```

The server binds to `0.0.0.0:3000`. The Cloud environment must have an HTTP preview on port 3000 for an owner-accessible link. `vite.config.js` allows the verified hostname for this environment; update that explicit hostname if the environment changes. It does not allow arbitrary hosts. Cloud-local localhost links only work inside the Cloud computer.

`npm run build` creates a root-based `dist/`; `npm run preview` serves that build. Use the Pages build below for the public site.

## GitHub Pages

Pages publishes the root of `gh-pages`, with no custom domain. The project URL requires the `/Portfolio/` base path:

```sh
npm run build:pages
PORTFOLIO_TEST_BASE=/Portfolio npm test
```

Vite rewrites bundled assets for this base, and project media URLs use `import.meta.env.BASE_URL`. Navigation uses hash routes, so direct project links do not require server rewrites.

To publish, copy `dist/` into a separate checkout of `gh-pages`, retain `.nojekyll`, commit, and push normally. Preserve `version-a/index.html` and the existing hashed files in `assets/`: the archived Version A page still uses those root assets. Do not use a clean deployment that deletes the archive or old assets. No automatic source-branch deployment is configured.

The original Version A Pages snapshot is commit `c14fbcc77f97a4ebcfa3ad93c9177ba3c272c2ad`; its history is retained for rollback. Source Version A is commit `975ec4750e8001c6f1ac1911c83f2d6a84ad1e95`.

## Validate

```sh
npm run build
npm test
```

Tests use Playwright with `/usr/bin/chromium` (override with `CHROMIUM_PATH`). The suite starts its own production preview on port 3001. It covers curated navigation, mobile layout, keyboard access, reduced motion, camera flight/cancellation, zoom/orbit/reset, touch pinch and native swipes, WebGL context recovery, four-image progression, photograph decoding, film playback/seeking, particle controls, sound entry/mute/volume, process disclosures, and the preview-host boundary. Screenshots are written to ignored `test-results/`.

## Content and evidence

`src/content.js` holds the profile, three practice areas, and selected project introductions. Source-backed organizational project descriptions do not establish personal authorship of every output. Keep personal responsibilities and collaborator credits explicit.

- `docs/PRACTICE-RESEARCH.md`: public-source ledger, supported facts, access limits, and uncertainties.
- `docs/PROJECT-INVENTORY.md`: project selection, roles, methods, source links, and missing material.
- `docs/RIJKSMUSEUM-MEMORY-STUDY.md`: the forensic film and the portfolio's wider philosophy.
- `docs/MEMORY-ASSET-PROVENANCE.json`: metadata and hashes for supplied media derivatives.
- `docs/LIFTA-MEDIA-PROVENANCE.json`: four genuine views from three published OpenVL assets, including the two states of a photographic comparison.
- `docs/PROJECT-MEDIA-PROVENANCE.json`: six project/venue-specific photographs selected from OpenVL's official presentation.
- `docs/PROFILE-MEDIA-PROVENANCE.json`: the explicitly identified OpenVL portrait, retained at its modest native size.

The selected cases are Lifta, the archival reconstruction film, Visualising Saffuriya, Sheikh Mwanis, FRAMELESS London, and an introduction to the separate grandmother-memory project. The former demo projects have been removed. Selected Artworks intentionally contains no invented works.

## Routes and interaction

- `#/`: spatial constellation and accessible Index.
- `#/work`: curated project collection.
- `#/practice/documentation`, `#/practice/curation`, `#/practice/artworks`: practice areas.
- `#/work/lifta`: four-photograph spatial journey, followed by the project account and an external OpenVL model link.
- `#/work/archival-reconstruction`: “Reconstructing absence,” supplied film and particle study.
- `#/work/a-place-remembered`: the separate grandmother-memory project introduction.
- `#/work/<slug>`: other case narratives, process disclosures, credits and sources.
- `#/memory`: compatibility alias for the archival film study.
- `#/about`, `#/contact`: biography, philosophy, interview, and public links.

Drag to orbit the constellation, wheel/pinch to zoom, and select a node for a destination flight. Keyboard controls: arrow keys rotate, +/− zoom, 0 resets, Escape cancels a flight. The Index provides ordinary links. Motion can be paused; reduced-motion preferences are respected. Scene renderers, listeners and film playback are released on route changes; the soundscape is mounted once and remains separately controllable.

## Media boundaries

The supplied `take-1.mp4` is a four-second silent reconstruction film. Its particle treatment is derived from an image, not the underlying 3D model. It has not been assigned to Lifta, Sheikh Mwanis or the grandmother project. The Rijksmuseum interview informs the broader philosophy; it is not evidence identifying the film's subject.

`Recreation.zip` exceeds the attachment transfer limit of 32 MiB and remains unreviewed. The Windows folders `D:\PORTFOLIO-WEBSITE` and `D:\LIFTA_MUHAMMED` are not mounted in Cloud. No grandmother recording, selected artwork, or source 3D model from those locations is included yet. Selected, explicitly identified public OpenVL photographs are bundled with provenance and credit. No individual photographic authorship or blanket reuse license is asserted. The external Lifta model is linked and may require sign-in; its underlying data has not been downloaded.

The Lifta camera journey is an artistic arrangement of photographs, not a measured 3D reconstruction. The final two images are states from the same 800×451 comparison; dates and the cause of collapse are not established by that source.

Personal LinkedIn returned HTTP 999. The public OpenVL company page, official website, project narrative, exhibition programme and Rijksmuseum interview provided the available research. Exact individual production credits, the relationship of “Sheikh Mohammed” to the other projects, and selected media remain to be confirmed.

The implementation is original and inspired by the reference site's spatial interaction; exact visual parity has not been established. No backend, analytics, AI chat, or form submission is connected.
