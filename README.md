# Kareem — Portfolio

A responsive portfolio inspired by the observed Kerago project pages, with an interactive Three.js constellation homepage. Built with Vite, Three.js, JavaScript, and CSS. Fonts are bundled locally; the running site does not depend on external font services.

## Develop

Requires Node.js 20.19+ or 22.12+ (validated with Node 24).

```sh
npm ci --cache /workspace/.npm-cache
npm run dev
```

The development server binds to port 3000. Use the Cloud environment's preview connection when available. `npm run build` creates `dist/`; `npm run preview` serves that build.

## Validate

```sh
npm run build
npm test
```

Tests use Playwright with `/usr/bin/chromium`. Set `CHROMIUM_PATH` for a different installed Chromium executable. They start their own production preview on port 3001 and verify navigation, mobile layout, reduced motion, keyboard access, spec-view persistence, wheel/button zoom, drag orbit, focus flights, reset, touch pinch, WebGL rendering, and context-loss recovery. The WebGL test uses Chromium’s software ANGLE/SwiftShader renderer so GPU hardware is not required. Screenshots are written to ignored `test-results/`.

## Personalize

Edit `src/content.js` for profile information and projects. The current name is provisional, and all three projects are explicitly labeled samples. The abstract cover illustrations are original CSS artwork, not copied client assets.

- Set `profile.name`, `wordmark`, `introduction`, and `bio`.
- Set `profile.portrait` to a path such as `/media/profile/portrait.jpg`.
- Add `profile.email` to enable the email link and copy action. An empty email shows a coming-soon message.
- Add public social links to `profile.links`.
- Replace the three starter projects with your featured projects. The constellation currently features the first three projects.
- Set each project's `sample` to `false`, then add `year`, `status`, and real descriptions.
- Put images in `public/media/projects/<slug>/`. Set `cover` to `/media/projects/<slug>/cover.jpg`.
- Populate `images` with `{ src, alt, caption }` entries.
- For video, use `{ type: 'video', src, poster, alt, caption }`. Videos use native controls and do not autoplay.

See `content/ASSET-GUIDE.md` and `content/PROJECT-TEMPLATE.md` for content preparation. Those Markdown files are planning documents; runtime content is currently maintained in `src/content.js`.

## Routes

Hash routes work on basic static hosts without server rewrites:

- `#/` — constellation or accessible index
- `#/work` — project collection
- `#/work/<slug>` — case study
- `#/about` — profile
- `#/contact` — contact details

The Spec view toggle on project/About pages adds blue heading annotations and persists locally. The full-screen homepage uses drag to orbit, wheel/pinch to zoom, and node selection to fly toward a cluster. The +/− controls zoom; the center control resets. Keyboard users can focus the scene and use arrow keys, +/−, 0, and Escape. The Index provides conventional links. Motion can be paused, and reduced-motion preferences are respected. The scene releases its renderer, buffers, listeners, observer, and animation loop on navigation.

## Current boundaries

This is a first working version, not a pixel-identical recreation. Kerago's public client code was inspected for its perspective camera, orbit/zoom controls, focus flights, particle clusters, and glow treatment. The new implementation is original: Three.js renders a spatial network with moving particles and depth. Where WebGL is unavailable, Canvas projects the same 3D coordinates through the same camera, retaining orbit, zoom, and focus. Exact visual and timing parity with Kerago has not been established. No AI chat, backend, analytics, or form submission is connected. Before public launch, replace sample projects, provisional biography, contact details, and page metadata with your real content.
