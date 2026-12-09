# Stub & Saga — Project Architecture Blueprint

> Generated 2026-12-09 from the repository at commit `4012707` (branch `main`) plus the working tree.
> Generator settings: project type auto-detected, pattern auto-detected, diagrams in Mermaid (flow/component),
> comprehensive detail, with code examples, implementation patterns, decision records and extension guidance.
> Everything below describes what is in the code. Where the code does not answer a question, this document says so
> instead of guessing. Business context comes only from `docs/business-overview.md`.

---

## 0. Status summary (read this first)

| # | Finding | Severity | Evidence |
|---|---------|----------|----------|
| 1 | **The Remotion entry does not compile.** `src/index.ts` imports `./videos/hercules/Hercules`, but `src/videos/hercules/` is not on disk. `npx tsc --noEmit` fails with `TS2307`, and `remotion studio` / `remotion render` cannot bundle any composition, including the working bridge short. | Blocking | `src/index.ts:4` |
| 2 | **The Hercules source exists only in a non-branch ref.** It was added in commit `3ed8989` and deleted in `672c24f`, both under `refs/agents/6286bbee-…/checkpoints/turn/*`. It is not on `main`. It can be restored with `git checkout 3ed8989 -- src/videos/hercules`. | High | `git log --all` |
| 3 | **The Greek creation short's source code is gone.** `out/creation/video.mp4` (72.4 s, 1440x2560) was rendered, and `.agents/skills/cartoon-3d-short/SKILL.md` refers to `src/videos/creation/toon.ts`, `figures.ts` and `CastSheet.tsx`, but only `src/videos/creation/SCRIPT.md` exists, in the working tree and in every git ref. | High | `git log --all --name-only` |
| 4 | **Per-video audio code is not version-controlled.** The sound pipeline for each short is copied into `out/<name>/audio/` (for example `out/hercules/audio/*.py`), and `out/` is in `.gitignore`. | High | `.gitignore`, `out/hercules/audio/` |
| 5 | `scripts/bridge-stills.mjs` selects composition id `"BridgeShort"`, but `src/index.ts` registers the bridge as `"Shot"`. That script will fail. `scripts/stills.mjs` (which takes the id as an argument) works. | Medium | `scripts/bridge-stills.mjs:14`, `src/index.ts:10` |
| 6 | `scripts/bridge_merge.py` has `ROOT = "your Remotion project"` (a template placeholder), and `scripts/bridge_shots.py` writes to a hard-coded `out/bridge/shots.json`. | Medium | the two scripts |
| 7 | The skill is installed twice and the copies have drifted. `.agents/skills/cartoon-3d-short/SKILL.md` has the newer lessons (word budget, voice pacing, `--concurrency=1`, cast sheet). `.claude/skills/cartoon-3d-short/SKILL.md`, the copy Claude Code loads, does not. Both SKILL.md files also say to register compositions in `src/Root.tsx`, which does not exist; the root is `src/index.ts`. | Medium | `diff` of the two SKILL.md files |
| 8 | No `tsconfig.json`, no tests, no CI, no lint config. | Low | repository root |

**Question for you (not answered by the code or the overview):** `docs/business-overview.md` describes the visual
identity as *stickman-inspired, bulkier than traditional stick figures*. The renderer's characters (`toon.ts`) are
*bean-head cartoon cards with single-stroke limbs*. The limbs are stick-like, but heads and torsos are filled shapes.
Is the current toon style the intended channel look, or should a stickman character module be planned? The answer
changes where new character work goes (see §13).

---

## 1. Architecture detection and analysis

### 1.1 Technology stacks found

| Layer | Technology | Where | Version (package.json) |
|---|---|---|---|
| Video framework | Remotion (studio, CLI, bundler, renderer) | `src/index.ts`, `scripts/*.mjs` | `^4.0.549` |
| UI runtime | React | all `.tsx` | `^19.3.1` |
| 3D engine | three.js | `src/videos/bridge/*.ts` | `^0.187.0` |
| React/three bridge | `@react-three/fiber`, `@remotion/three` (`ThreeCanvas`) | `Bridge.tsx` | `^9.8.2`, `^4.0.549` |
| Post-processing | `postprocessing` + `@react-three/postprocessing` | `Bridge.tsx`, `ink.ts`, `lensblur.ts`, `grade.ts` | `^6.39.6`, **pinned `3.0.4`** |
| 2D drawing | Browser Canvas2D (no library) | `toon.ts`, `paint.ts` | — |
| 3D assets | Kenney CC0 `.glb` models via `GLTFLoader` | `public/bridge/kenney/` | 26 models |
| Text-to-speech | `kokoro-js` (default), Chatterbox-Turbo (voice cloning, Python 3.11 venv) | `scripts/voice.mjs`, `scripts/voice_reference.py` | `^1.2.1` |
| Speech alignment | Whisper via `@huggingface/transformers` | `scripts/voice.mjs` | `^3.5.2` |
| Audio synthesis and mix | Python + numpy/scipy (per video, see §0 #4) | `.claude/skills/cartoon-3d-short/templates/audio/*.py` | — |
| QA / review | Python + numpy + Pillow + ffmpeg | `scripts/short_qa.py`, `scripts/sbs_sheet.py` | — |
| Type checking | TypeScript (no `tsconfig.json`) | devDependency | `^5.9.3` |

Not present: no backend, database, HTTP API, authentication, container or cloud configuration. This is a **local
content-production toolchain**, not a deployed application.

### 1.2 Architectural pattern

The code is a **deterministic, frame-driven render pipeline** with three properties:

1. **Pure function of time.** Every visual is computed from `(shotId, frame)`. `World.update(id, f, camera, scene)`
   is documented as "pure function of id + f" (`world.ts:3`). Remotion may render frames in any order, so nothing
   may carry state from one frame to the next.
2. **Data-driven timeline.** `story.ts` holds tables (`SHOTS`, `XFADE`, `CAMS`, `KICKS`, `DOF`, `FOREGROUND`) that the
   world, cast and post chain read. It works like a screenplay in data.
3. **Per-video vertical slices made by copying a template.** Each short lives in `src/videos/<name>/` with its own
   copy of every module. There is no shared engine package. The "template" is the bridge folder, mirrored in
   `.claude/skills/cartoon-3d-short/templates/bridge/`.

Inside one video folder the modules form a **layered pipeline** (timeline → scene → actors → post), described in §5.

---

## 2. Architectural overview

### 2.1 Guiding principles visible in the code

- **Determinism over simulation.** Physics such as bridge bounce, collapse and march phase are closed-form functions
  of story time `tau` (`story.ts: amp, stomp, dropU, deckY`). Nothing is integrated step by step.
- **Everything is timed to the voice.** Shot boundaries and reactions come from the narration's word timings
  (`story.ts:1`, SKILL.md step 3). The voice is generated first and the picture is cut to it.
- **Resolution independence.** Every pixel-sized parameter is specified at 1080x1920 and scaled by `height / 1920`
  (`Bridge.tsx:6-7`, `ink.ts`, `lensblur.ts`, `cardshade.ts uPx`), so half-scale stills and the 1440x2560 final match.
- **Measured look targets.** Values come from numeric reports (`references/reports/*.md`), and comments cite them
  (for example "lighting.md 9.2", "depth.md 6.4").
- **Explicit contracts between modules.** Cross-module agreements are exported constants: `NOINK`, `LIGHTS`, `LOOK`,
  `TONE`, `CHAR`, `CARD_K`, `dofAt`, `FOREGROUND`. SKILL.md: "Changing a contract means telling every owner that
  reads it."
- **File ownership.** Each file has one owner area (cam / world / mat / char / post), which made parallel look-match
  work possible (`scripts/bridge_merge.py: OWN`).

### 2.2 Boundaries and how they are enforced

| Boundary | Enforcement |
|---|---|
| Video ↔ video | Separate folders with no imports between them. Enforced by convention only. |
| Characters ↔ world ink | Render layer `NOINK = 3` (`ink.ts:29`). Billboards, FX, sky and clouds go on it, so the ink pass never outlines them. |
| Picture ↔ sound | One-way copy: `audio/timeline.py` "mirrors (read-only)" the constants of `story.ts` and `cast.ts`. Nothing checks they agree. |
| Main ↔ sandboxes | Ownership table in `bridge_merge.py`. Only owned files are merged back. |
| Reference material ↔ output | Policy in SKILL.md: reference frames are private study material and are never published. |

### 2.3 Hybrid adaptations

- R3F's declarative `<EffectComposer>` is used, but passes are built imperatively once (`useMemo`) and inserted with
  `<primitive object={…} />` so they can be mutated every frame without re-creating them.
- Remotion normally runs DOM and React animation. Here it is a frame clock and an encoder around a WebGL scene that
  is posed by hand each frame (`frameloop` is driven by `useCurrentFrame`).

---

## 3. Architecture visualization

### 3.1 System context: production pipeline

```mermaid
flowchart LR
  subgraph Authoring
    T[Topic + sources] --> S[SCRIPT.md<br/>narration + citations]
  end
  subgraph Voice["Voice (Node / Python)"]
    S --> VJ[voice/script.json]
    VJ -->|scripts/voice.mjs<br/>Kokoro or Chatterbox| VW[voice.wav 48 kHz]
    VW -->|Whisper alignment| WJ[words.json]
  end
  subgraph Picture["Picture (Remotion + three.js)"]
    WJ -.hand-timed into.-> ST[story.ts tables]
    ST --> R[Remotion render<br/>--scale 1.3333 --concurrency=1]
    R --> MP4[video.mp4 silent track]
  end
  subgraph Sound["Sound (Python, per video)"]
    ST -.constants mirrored by hand.-> TL[audio/timeline.py]
    TL --> SFX[sfx_gen / sfx] & MUS[music / instruments]
    SFX & MUS & VW --> MIX[mix.py → mix.wav + stems]
  end
  MP4 & MIX -->|ffmpeg -map 0:v:0 -map 1:a:0| FIN[final.mp4]
  FIN -->|scripts/short_qa.py| QA[report.md + contact sheets]
```

Dotted arrows are **manual** steps with no automated check (see §16 Common pitfalls).

### 3.2 Component view: one video module (`src/videos/bridge/`)

```mermaid
flowchart TB
  IDX[src/index.ts<br/>Composition registry] --> BR[Bridge.tsx<br/>composition + post chain]
  BR --> W[world.ts<br/>World.update]
  BR --> STY[story.ts<br/>SHOTS · CAMS · DOF · XFADE]
  BR --> INK[ink.ts InkPass]
  BR --> LB[lensblur.ts LensBlur, Grain]
  BR --> GR[grade.ts GradeEffect]
  W --> STY
  W --> B[build.ts<br/>Batch · Strand · buildTown]
  W --> C[cast.ts<br/>Pool · Actor · Fx · stage]
  W --> L[lights.ts LIGHTS · LOOK]
  W --> SH[shade.ts twoTone · TONE · CHAR]
  W --> P[paint.ts painted textures]
  C --> TO[toon.ts Pen · bodyFront · fx*]
  C --> CS[cardshade.ts]
  C --> STY
  CS --> SH
  B --> P & SH & STY
  W --> INK
  C --> INK
```

Arrows point from importer to imported (checked against the `import` lines). `story.ts`, `toon.ts`, `paint.ts`,
`lights.ts`, `shade.ts`, `ink.ts`, `grade.ts` and `lensblur.ts` are leaves or near-leaves. `world.ts` is the hub.

### 3.3 Per-frame data flow

```mermaid
sequenceDiagram
  participant RM as Remotion (frame f)
  participant BS as BridgeShort
  participant ST as story.ts
  participant IN as Inner (per layer)
  participant W as World.update
  participant CA as cast.stage + Pool
  participant PP as EffectComposer
  RM->>BS: useCurrentFrame() = f
  BS->>ST: layersAt(f)  (1 layer, or 2 during a crossfade)
  loop each layer {id, alpha}
    BS->>IN: <ShotView id alpha>
    IN->>W: update(id, f, camera, scene)
    W->>ST: camAt(id,f), bridgeState(id,t), SHOTS[id-1]
    W->>W: camera, light rig, sky/fog, river, bridge geometry
    W->>CA: stage(id, t, bridgeState, cam) → places + fx
    CA->>CA: Pool.req(key, draw) … flush() (draw only new canvases)
    W-->>IN: focus point
    IN->>ST: dofAt(f) → lens focus / cInf
    IN->>PP: ink → lens pre → lens main → bloom → tone map → grade
  end
  BS->>RM: stacked canvases (opacity = alpha) + white flash overlay
```

---

## 4. Core architectural components

### 4.1 Composition registry: `src/index.ts`

- **Purpose:** registers every short as a Remotion `Composition` (id, component, frame count, 30 fps, 1080x1920).
- **Structure:** one `Root` built with `React.createElement`, so the file stays `.ts` without JSX, and `registerRoot`.
- **Interaction:** imports `<Name>Short` and `<NAME>_FRAMES` from each video folder.
- **Extension:** add one `Composition` per new video. **Current defect:** it imports a folder that does not exist
  (§0 #1). One broken import breaks every composition, because they share one bundle.

### 4.2 Composition and post chain: `Bridge.tsx`

- **Purpose:** turns frame `f` into pixels: loads assets, builds the layers for crossfades, runs post-processing,
  draws the hook flash.
- **Structure:**
  - `useKit()` loads Kenney models once and blocks rendering with `delayRender` / `continueRender` until they load.
  - `BridgeShort` reads `layersAt(f)`, renders one `ShotView` per layer and overlays the 4-frame white flash at `FLASH_AT`.
  - `ShotView` is a `ThreeCanvas` (1080x1920, shadows, no MSAA on the GL context; MSAA 4 is in the composer).
  - `Inner` owns a `World`, builds the effect objects once and poses them every frame.
- **Patterns:** imperative effect objects wrapped as R3F primitives; per-frame mutation instead of React state;
  A/B toggles through Remotion `inputProps` (`{ post: { ink: false, dpr: 0.5 } }`) for test stills.
- **Extension:** add a post effect by constructing it in the `fx` memo and inserting a `<primitive>` at the right
  point in the order (see ADR-5).

### 4.3 Timeline / screenplay: `story.ts`

- **Purpose:** the single source of truth for *when* and *where*: shots, story time, physics, camera, lens and
  foreground props.
- **Key abstractions:**
  - `ShotDef { id, a, b, light, crowd, tau, towns? }`: frame range, lighting preset, crowd mode, and a mapping from
    film time to story time (`tau`). The mapping lets one shot replay or offset the story, for example shot 13
    `tau = t - 31`.
  - `CAMS[id]: Key[]`: camera keys `{ f, dur?, cut?, s(f) → {pos, look, fov, roll} }`, run by `run()` with the
    `glide` smootherstep. Helpers: `dolly`, `zoom`, `pushK`, `rolled`.
  - `KICKS` / `kickAt`: impact shakes that flip sign every frame and decay over 7 frames.
  - `DOF` / `dofAt`: lens blur per beat, ramped with camera glides.
  - `FOREGROUND`: near framing props, each kept inside its own shot.
- **Patterns:** table-driven configuration; pure functions; constants named after story events (`SNAP`, `DROP0`,
  `DROP1`).
- **Extension:** this is the main file to rewrite for every new short.

### 4.4 Scene graph and per-frame posing: `world.ts`

- **Purpose:** owns the whole three.js scene: sky shader, fog, river, banks, town, the bridge deformed per frame,
  smoke, clouds, sun sprites, and the actor/FX instances.
- **Structure:** `loadKit()` is a memoised GLB loader. `World` builds static geometry in its constructor and poses
  everything in `update(id, f, cam, scene)`, in sections (camera → light rig → sky/fog/sun/clouds → river → foreground
  props → bridge → cast + FX → frustum cull → `pool.flush()` → bind textures).
- **Patterns:**
  - object pools for actors and FX (`this.actor(i)`, `this.fx(i)`), with unused instances hidden instead of disposed;
  - a camera-relative sun, frozen per shot (`shotSun`, `SUN_SHOT` overrides);
  - `sightLines()` builds rays from every camera position in the film so scenery never blocks a shot.
- **Coupling note:** `update()` and `cast.ts` branch on shot ids (`id === 8`, `id === 7`, `id >= 14`, `id === 12`;
  11 such checks across the two files). Story beats are partly hard-coded here, not only in `story.ts`.

### 4.5 Static scenery: `build.ts`

- **Purpose:** builds static geometry efficiently: `Batch` (merges geometry into one mesh per material), `Strand`
  (box-section or chain-link tubes rebuilt along a path each frame), `house()`, `prop()`, `kitClone()`, `buildTown()`.
- **Patterns:** a material cache keyed by name (`lam(key, make)`), so identical materials are shared; Kenney
  materials recoloured by name; sight-line culling of houses and props.
- **Extension:** new set pieces become new builder functions that take a `Batch` and the `Kit`.

### 4.6 Painted textures: `paint.ts`

- **Purpose:** procedural "hand-painted" Canvas2D textures (grass, cobbles, stone, planks, water marks, roofs,
  facades, clouds, chain).
- **Patterns:** `ctex(key, w, h, draw)` caches by key; `rng(seed)` makes them deterministic; `rep()` clones with its
  own repeat; SD and HD variants.

### 4.7 Characters: `toon.ts` → `cast.ts` → `cardshade.ts`

- **`toon.ts`** is the drawing library. `Pen` wraps a `CanvasRenderingContext2D` in a 600x1000 design space with soles
  at y = 975. It provides outfits (`RIFLEMAN`, `OFFICER`, `KID`, `PARENT`, `soldier()`, `townsfolk()`), head shapes
  (`headBlob`), 14+ expressions (`Expr`), body poses (`bodyFront`, `bodySide`, `swingKid`) and 2D effects
  (`fxBurst`, `fxSplash`, `fxCreak`, …).
- **`cast.ts`** places characters and caches their drawings.
  - `Pool` is a **content-addressed canvas cache**. Each frame, every character asks for a drawing by key; drawings
    with the same key share one canvas, so soldiers marching in step reuse canvases. `flush()` draws only keys that
    are new this frame and recycles canvases of the same size.
  - `Actor` is a yaw-only billboard (cardShade material plus a depth material for shadows) on layer `NOINK`.
  - `Fx` is an unlit effect card: cut-out, soft, or multiply-blend contact blob.
  - `stage(id, t, b, cam)` returns `{ places, fx }` for a shot, dispatching on `ShotDef.crowd`
    (`march | fall | water | bank | tourists | none`).
- **`cardshade.ts`** patches the Lambert shader so cards take scene light, cast shadows and a side gradient, instead of
  looking pasted on.

### 4.8 Lighting and shading: `lights.ts`, `shade.ts`

- `LIGHTS` / `LOOK` (`"day" | "golden"`): light, sky, fog, river and cloud palettes.
- `twoTone(material)` injects stylised two-tone shading into three's built-in light loop (`LFB` chunk). The uniforms
  `TONE` (world) and `CHAR` (characters) are shared module-level objects that `World.update` sets once per frame.
- `untone()` inverts the tone map so on-screen colour targets can be authored directly.

### 4.9 Post passes: `ink.ts`, `lensblur.ts`, `grade.ts`

- **`InkPass`** (`postprocessing.Pass`) re-renders the world only (layer 0) to get normals and depth, finds depth
  jumps and creases, and composites near-black lines **before** the depth of field so lines blur with what they
  belong to. `noInkFallback(root)` handles objects that must stay unoutlined.
- **`LensBlur`** is a thin-lens depth of field as two deterministic gather passes (16-tap pre plus 64-tap main and a
  near-field gather), with no noise and so no flicker. `GrainEffect` exists but is off.
- **`GradeEffect`** works on display-referred values: tone curve, saturation by tonal range, 3-way tint and vignette.
  `gradeFor(fx, light)` picks the preset per shot.

### 4.10 Tooling: `scripts/`

| Script | Role | State |
|---|---|---|
| `voice.mjs` + `voice_reference.py` | `script.json` → `voice.wav` + `words.json` (Kokoro, or Chatterbox cloning with `--reference`) | Works (per memory notes, 2026-12-08) |
| `stills.mjs` | Renders a list of frames from any composition in one bundle | Works; prefer this |
| `bridge-stills.mjs` | The same, hard-wired to `"BridgeShort"` | Broken id (§0 #5) |
| `bridge_shots.py` | Parses `story.ts` with regexes into `shots.json` for QA | Hard-coded output path |
| `short_qa.py` | Frame-by-frame QA: specs, loudness, black/white/frozen/pop frames, per-shot stats, contact sheets | Works (`out/creation/report.md`) |
| `sbs_sheet.py` | Side-by-side comparison sheets | Works |
| `bridge_merge.py` | Merges sandbox folders back by file owner | Placeholder `ROOT` (§0 #6) |

---

## 5. Architectural layers and dependencies

```
L0  Configuration / timeline   story.ts, lights.ts                (no internal imports, except shared types)
L1  Assets / materials         paint.ts, shade.ts, toon.ts, ink.ts (NOINK const), cardshade.ts
L2  Scene construction         build.ts, cast.ts
L3  Scene orchestration        world.ts
L4  Post + composition         ink.ts (InkPass), lensblur.ts, grade.ts, Bridge.tsx
L5  Registry                   src/index.ts
```

**Dependency rules (as implemented):**

- Lower layers never import higher ones. Verified: `story.ts` has no imports; `build.ts` imports only `story`,
  `paint`, `shade`; `cast.ts` imports `toon`, `lights`, `ink` (constant only), `cardshade`, `story`.
- `ink.ts` is both L1 (the `NOINK` constant) and L4 (`InkPass`). This is a small layering smell, not a cycle.
- **No circular imports found** among the 13 modules.
- **No dependency injection container.** Dependencies are ES module imports plus shared mutable singletons (`TONE`,
  `CHAR`, `CARD_K` uniforms; the `ROOTS` set and `LNAME` in `cast.ts`). Ordering matters: `World.update` must write
  the uniforms before the frame is drawn.

**Layer violations to watch:**

- Story logic in L2/L3: shot-id branches in `world.ts` and `cast.ts`.
- The module-level mutable `LNAME` in `cast.ts` is set inside `stage()`. This is safe only because Remotion renders one
  frame at a time per tab, and safe with crossfade layers only because each layer calls `stage()` right before using
  it.

---

## 6. Data architecture

There is no persistent data store. The "data" is:

| Data | Form | Producer → consumer |
|---|---|---|
| Story timeline | TypeScript constants and tables | author → `story.ts` → everything |
| Narration | `voice/script.json` (`segments[].text`, optional `say`) | author → `voice.mjs` |
| Word timings | `words.json` | Whisper → author (copied by hand into `story.ts` frame numbers) |
| 3D props | `.glb` in `public/bridge/kenney/` | Kenney (CC0) → `loadKit()` |
| Textures and character drawings | Canvas2D, generated at runtime | `paint.ts` / `toon.ts` → `ctex` cache / `Pool` |
| Shot metadata for QA | `out/<name>/shots.json` | `bridge_shots.py` (regex over `story.ts`) → `short_qa.py` |
| Sound event table | Python constants in `audio/timeline.py` | copied by hand from `story.ts` |
| QA results | `report.md`, contact sheets | `short_qa.py` |

**Caching:** `ctex` (by texture key), `lam` (by material key), `Pool` (by drawing key, per frame), `kitP` (one
promise for all GLBs). All caches are keyed deterministically, so frames stay reproducible.

**Validation:** almost none at runtime. `stills.mjs` validates its CLI arguments; `voice.mjs` warns when the
transcript differs from the requested text. Type checking is the only static safety net, and it currently fails
(§0 #1).

---

## 7. Cross-cutting concerns

| Concern | Implementation |
|---|---|
| **Authentication / authorization** | Not applicable: local toolchain, no users or services. |
| **Licensing / content policy** | Enforced by written rules in SKILL.md, not by code: reference frames are private study material; stories, characters and voices are original; voice cloning only with a voice the user owns or may reproduce; Kenney assets are CC0. |
| **Error handling** | Mostly fail-fast. `loadKit` catches per-model failures and drops that model, so a missing prop disappears silently instead of failing the render. Scripts throw on bad arguments. There are no retries; the operational fixes (concurrency 1, image-sequence fallback when the stitcher fails) are documented in SKILL.md. |
| **Logging / monitoring** | `stills.mjs` forwards browser warnings and errors via `onBrowserLog`. QA monitoring is offline and after the render (`short_qa.py`). |
| **Determinism** | Seeded RNG (`paint.ts rng`, `cast.ts hh`), keyed caches, no `Date`/`Math.random` in the frame path, grain seeded by frame. |
| **Resolution scaling** | All pixel parameters × (output height / 1920); bloom MIP chain pinned to 540x960 (`makeBloom`). |
| **Configuration** | Code constants per video. Environment variables: `REMOTION_TMP`, `CHROME_PATH`, `REMOTION_ENTRY` / `BRIDGE_ENTRY`, `VOICE_PYTHON`. Remotion `inputProps.post` for A/B switches. No feature-flag system. |
| **Secrets** | None used. Voice generation is local and the reference sample is never uploaded (SKILL.md). |
| **Disk hygiene** | Each Remotion bundle copies `public/` into the temp folder and never deletes it. `REMOTION_TMP` points to `.remotion-tmp/` on D: (currently ~474 MB, 10 entries). |

---

## 8. Service communication patterns

There are no services. Communication between processes is:

- **Node ↔ headless Chromium:** Remotion renderer (`bundle` → `selectComposition` → `renderStill` / `renderMedia`),
  using ANGLE GL.
- **Node → Python:** `voice.mjs` spawns `voice_reference.py` (`spawnSync`) for Chatterbox cloning.
- **Files as the integration layer:** `script.json`, `voice.wav`, `words.json`, `mix.wav`, `video.mp4`, `shots.json`.
  Sync with the picture is by convention (frame numbers and seconds), with no shared schema.
- **ffmpeg** for muxing, loudness measurement and frame extraction.

---

## 9. Technology-specific patterns

### 9.1 Remotion

- One bundle and many compositions. **Any** broken import breaks every composition.
- Async assets: `delayRender` in a `useState` initialiser, `continueRender` after `loadKit()` resolves.
- `useCurrentFrame()` is the only clock.
- Renders: always `--concurrency=1`. Higher values rendered frames out of order inside one tab and showed the wrong
  camera on ~260 frames of the creation short (`.agents` SKILL.md). Final scale 1.3333 gives 1440x2560. If the
  stitcher rejects the 2559.94 px height, render a JPEG sequence and encode with ffmpeg.

### 9.2 React / R3F

- React is used for the frame structure only (layers, canvases). Scene state lives in plain three.js objects.
- `useMemo` creates long-lived GPU objects; `useEffect` cleanup disposes the ink pass.
- **Version pin:** `@react-three/postprocessing` must stay at `3.0.4`. 3.1+ builds the composer in an effect, and under
  Remotion's `frameloop="never"` every frame comes out blank (memory note, 2026-12-08).

### 9.3 three.js

- Shader patching through `onBeforeCompile` / ShaderChunk replacement (`shade.ts LFB`, `cardShade`).
- Render layers as a visibility contract (`NOINK`).
- Merged static geometry (`mergeGeometries`) for draw-call economy; dynamic `Strand` geometry rebuilt each frame.
- `customDepthMaterial` with alpha test, so flat cards cast shadows shaped like their drawing.

### 9.4 Python tooling

- Flat scripts with `sys.argv` and no package structure, run with `py -3.12` (the plain `python` command is the
  Microsoft Store alias on this machine).
- A separate Python 3.11 venv (`.venv`) only for Chatterbox and torch.

---

## 10. Implementation patterns

### 10.1 "Pure pose" functions

Every time-varying quantity is `(id, t | f | tau) → value`, with no stored state:

```ts
// story.ts
export const bridgeState = (id: number, t: number): BridgeState => {
  const s = SHOTS[id - 1];
  const tau = s.tau(t);
  if (id === 9 || id === 10 || id === 14) return { bounce: 0, drop: 1, snap: 1, collapsed: true };
  // ...
  const bounce = -amp(tau) * Math.cos(4 * Math.PI * marchPhase(tau));
  return { bounce, drop: 0, snap: 0, collapsed: false };
};
```

### 10.2 Keyframed camera with glide or cut

```ts
// story.ts
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
```

Each key's framing is itself a function of `f`, so holds can creep (push in) while glides blend between moving
framings.

### 10.3 Request / flush drawing cache

```ts
// world.ts update(): request phase
a.r = this.pool.req(p.key, w, h, k, p.draw);
// ...after all requests:
this.pool.flush();            // draws only keys that are new this frame
for (const a of used) a.bind(); // attach the resulting textures
```

Rule: **the key must encode everything the drawing depends on** (expression, pose phase, outfit variant, light).
Two different drawings under one key will render the wrong picture without any error.

### 10.4 Imperative post objects in a declarative composer

```tsx
// Bridge.tsx
const fx = useMemo(() => ({ ink: new InkPass(scene, cam), lens: new LensBlur({...}), /* ... */ }), [camera, scene]);
<EffectComposer multisampling={4}>
  {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
  {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
  ...
</EffectComposer>
// per frame: fx.lens.focus = ...; gradeFor(fx.grade, SHOTS[id - 1].light);
```

### 10.5 Contract constants

```ts
// ink.ts
export const NOINK = 3;
// cast.ts (Actor constructor)
this.mesh.layers.set(NOINK);
// world.ts update()
cam.layers.enable(NOINK); // still rendered, but the ink pass re-renders layer 0 only
```

The usual "service / repository / controller / API" patterns do not apply: there are no services or persistence.

---

## 11. Testing architecture

- **No automated tests** (no test runner, no CI).
- **Verification used in practice:**
  1. `npx tsc --noEmit` (no `tsconfig.json`, so flags are passed on the command line).
  2. **Still renders** at scale 0.5 on chosen frames (`scripts/stills.mjs`), looked at by eye.
  3. **Side-by-side review sheets** against reference frames (`sbs_sheet.py`), scored by a separate reviewer agent.
  4. **Whole-film QA** (`short_qa.py`): black/white/frozen/pop frames outside planned flashes, crossfades and kicks;
     loudness; per-shot luma and saturation; contact sheets.
  5. **Isolated-glitch check** (in `.agents` SKILL.md): a frame that differs from both neighbours while they match
     each other is a render glitch.
  6. **Cast sheet** (in `.agents` SKILL.md): a composition that draws every role in every pose, checked before each
     final render. Its source file was lost with the creation short (§0 #3).
- **Cheap tests worth adding** (suggestions, not current practice): a compile check on `src/index.ts`; a check that
  every composition id used by a script exists; a check that `SHOTS` ranges are contiguous and end at `TOTAL`; a check
  that `audio/timeline.py` constants equal `story.ts` constants.

---

## 12. Deployment architecture

"Deployment" means producing a finished file on one Windows workstation.

| Aspect | Current setup |
|---|---|
| Runtime | Node 22, Remotion's managed Chromium or `CHROME_PATH` (bridge-stills defaults to Microsoft Edge), ANGLE GL |
| Python | 3.12 (`py -3.12`) for QA/audio; 3.11 `.venv` for Chatterbox (CPU torch 2.6.0) |
| External binaries | ffmpeg (winget) |
| Temp storage | `REMOTION_TMP=D:/Passive Income/Stubs and Sagas/.remotion-tmp` |
| Output | `out/<name>/video.mp4` (gitignored, like all `*.mp4`) |
| Final spec | 1440x2560, 30 fps, h264 CRF 16, AAC 48 kHz; mix rule: music +3 dB, SFX −6 dB, voice unchanged |
| Render speed | ~4 fps at 2K (~10 min for 67 s) |
| Containers / cloud | None |

Publishing to YouTube is outside the code. The overview says the channel has not launched yet.

---

## 13. Extension and evolution patterns

### 13.1 Adding a new short (current workflow)

1. Write `src/videos/<name>/SCRIPT.md`: facts with sources at the top, then the narration within the word budget
   (150-190 words for 55-70 s).
2. Write `out/<name>/voice/script.json` → `node scripts/voice.mjs …` → `voice.wav` + `words.json`. Check proper nouns
   by ear.
3. Copy `.claude/skills/cartoon-3d-short/templates/bridge/*` to `src/videos/<name>/`. Rename `Bridge.tsx` →
   `<Name>.tsx` and export `<Name>Short` and `<NAME>_FRAMES`.
4. Register the composition in **`src/index.ts`** (not `Root.tsx`).
5. Rewrite `story.ts` (shots, cameras, DOF, foreground), the layout in `build.ts`, the roles and `stage()` in
   `cast.ts`, and outfits in `toon.ts`. Keep `ink.ts`, `lensblur.ts`, `grade.ts`, `shade.ts` and `cardshade.ts` unless
   the look changes.
6. Copy `templates/audio/` to `src/videos/<name>/audio/` (**not** `out/`, so it is versioned) and update
   `timeline.py` from `story.ts`.
7. Stills → review → final render (`--concurrency=1`) → mux → `short_qa.py`.
8. **Commit the source folder before rendering the final.** This step is the one missing from what happened to the
   creation and Hercules sources (§0 #2-#3).

### 13.2 Where new components go

| You are adding… | Put it in | Notes |
|---|---|---|
| A new character type or outfit | `toon.ts` (`Outfit` constant + any drawing) | Overlays must use the body's real head frame (`frontFrame`, per `.agents` SKILL.md) |
| A new crowd behaviour | `cast.ts`: new `Crowd` member in `story.ts`, plus a branch in `stage()` | Keep pool keys complete (§10.3) |
| A new set piece | `build.ts` builder + call from the `World` constructor | Run it through the sight-line culler |
| A new texture | `paint.ts` via `ctex` with a unique key and seeded `rng` | |
| A new light mood (e.g. night) | `Light` union in `story.ts`, `LIGHTS`/`LOOK` in `lights.ts`, `GRADES` in `grade.ts` | Three files share the `"day" \| "golden"` union; change them together |
| A new post effect | Build in `Bridge.tsx` `fx` memo; insert in order | Scale pixel sizes by height/1920 |
| A new 2D effect | `fx*` in `toon.ts`, emitted from `cast.ts` like `snapFx` | Put it on `NOINK` |

### 13.3 Evolution options (not yet decided; for discussion)

- **Shared engine vs copy-per-video.** Today each video copies about 5,200 lines; the post files are already
  identical between the bridge source and the template. Moving the look-stable modules (`ink`, `lensblur`, `grade`,
  `shade`, `cardshade`, the `Pool`/`Actor`/`Fx` part of `cast`, `Pen` in `toon`) into `src/engine/` would stop fixes
  from drifting between videos. The cost: a change to the shared look affects every old video when re-rendered.
- **Story beats out of `world.ts`/`cast.ts`.** Move shot-id branches into `ShotDef` fields (e.g. `fx: ["snap",
  "splash"]`, `showSign: true`) so a new video edits only `story.ts` for timing.
- **One timeline file for picture and sound.** Generate `timeline.json` from `story.ts` (as `bridge_shots.py` partly
  does) and have `audio/timeline.py` read it, instead of copying constants by hand.
- **Long videos.** The overview says long videos will be built by combining several shorts. Nothing in the code does
  this yet. The simplest fit is an ffmpeg concat of finished shorts, or one Remotion composition that sequences
  existing components with `<Series>`.
- **Dubbing (German, Russian, Turkish, per the overview).** Picture is timed to English word timings, so a dub with
  different timing would need either per-language `story.ts` timing or narration fitted to the English shot lengths.
  The code has no language parameter yet. How you want to handle this is your decision.

---

## 14. Architectural pattern examples

### 14.1 Layer separation: scene posing calls downward only

```ts
// world.ts: L3 orchestrates L0 (story), L2 (cast) and L1 (shade uniforms)
const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), b = bridgeState(id, t), L = LIGHTS[s.light];
const c = camAt(id, f);
TONE.uLitCol.value.set(...L.lit);
const st = stage(id, t, b, { pos: cam.position, right });
```

### 14.2 Component communication: crossfade by stacking canvases

```ts
// story.ts
export const layersAt = (f: number) => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2)
      return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
// Bridge.tsx
{layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
```

Each layer is a full `World` with its own grade preset, so crossfades blend lighting moods as well.

### 14.3 Extension point: configuration-driven test toggles

```ts
// Bridge.tsx
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false,
  ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });
// usage: remotion still ... --props='{"post":{"ink":false}}'
```

---

## 15. Architectural decision records (as evident in code and notes)

**ADR-1: Remotion + three.js instead of a 3D animation app or AI video generation.**
- *Context:* the business needs many ~1 min shorts at a higher animation quality than the low-view stickman videos
  the creator found.
- *Decision:* code-driven animation: every shot is reproducible, can be re-timed to the voice, and costs nothing per
  render.
- *Consequences:* + fully deterministic, versionable, AI-agent-friendly; − every short is about 5,000 lines of
  TypeScript; slow 2K renders (~4 fps); GPU/browser quirks (dpr clamp, concurrency bug).

**ADR-2: Flat 2D character cards in a 3D world.**
- *Context:* a style reference studied in `references/`.
- *Decision:* Canvas2D characters on billboards, lit by the scene (`cardshade.ts`), excluded from world ink.
- *Consequences:* cheap crowds via the canvas pool; characters read as drawn. Only yaw-billboards, so true side or back
  views need separate drawings (`bodySide`). **Open:** fit with the "bulkier stickman" brand description (§0).

**ADR-3: Copy-per-video instead of a shared engine.**
- *Context:* the look was tuned by parallel agents owning separate files; each video's story is hard-coded in several
  files.
- *Consequences:* + a video never breaks when another changes; − fixes do not reach other videos, and the SKILL.md
  copies have already drifted. See §13.3.

**ADR-4: Story time `tau` separate from film time.**
- *Decision:* `ShotDef.tau(t)` maps film time to story time, so a shot can replay or offset events (shot 1 hook is
  `29.5 + t`; shot 13 is `t - 31`).
- *Consequences:* flash-forward hooks and replays need no extra code.

**ADR-5: Fixed post order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade, MSAA 4.**
- *Reasons recorded in code:* ink merged with the DOF got overwritten, so ink is its own pass first; bloom after the
  DOF so glows defocus with their source; the grade is display-referred, so it runs after tone mapping.

**ADR-6: `@react-three/postprocessing` pinned at 3.0.4.**
- *Reason:* 3.1+ builds the composer in an effect, which renders blank frames under Remotion's manual frame loop.

**ADR-7: Local voice (Kokoro / Chatterbox) and local Whisper alignment.**
- *Consequences:* no API cost and the voice sample stays local. Names get mispronounced (respell in `say`). Pacing
  rules added after the creation short felt rushed (`.agents` SKILL.md). Final voice choice is still an open question
  in the business overview.

**ADR-8: Synthesised SFX and an original score in Python.**
- *Consequences:* no music licensing exposure. The sound timeline must be re-run after any picture timing change, and
  that sync is manual.

---

## 16. Architecture governance

- **How consistency is kept today:** the skill document (SKILL.md) acts as the architecture spec and runbook; numeric
  look targets in `references/reports/`; file ownership for parallel work; reviewer-agent scoring rounds; QA reports.
- **Automated checks:** none in the repo. `tsc` is run by hand.
- **Documentation practice:** dense header comments in each module that explain *why* and cite report sections.
  Lessons go into SKILL.md "Gotchas" and "Readability traps", but only into one of its two copies (§0 #7).
- **Recommended governance (suggestions):**
  1. Make `.claude/skills/cartoon-3d-short` the single skill copy, or sync it from `.agents` after every edit.
  2. Commit each video's `src/videos/<name>/` (including `audio/`) before its final render.
  3. Add an `npm run check` script: `tsc --noEmit` on `src/index.ts` plus a script that checks `SHOTS` coverage and
     that composition ids used by scripts exist.

---

## 17. Blueprint for new development

### 17.1 Workflow by task type

| Task | Start in | Then |
|---|---|---|
| New short | `SCRIPT.md` → voice | Copy template → `story.ts` → `build.ts` layout → `cast.ts` roles → stills → audio → final |
| Look change (all future videos) | Template files in `.claude/skills/.../templates/bridge/` | Port to the active video; record new values in SKILL.md |
| New character / pose | `toon.ts` | Cast sheet render; one still per new pose |
| Timing change after sound is made | `story.ts` | Re-run the whole audio pipeline (timeline is copied by hand) |
| Render problem | `--concurrency=1`, `REMOTION_TMP`, image-sequence fallback | `short_qa.py` + isolated-glitch check |

### 17.2 File template for a new video

```
src/videos/<name>/
  SCRIPT.md          facts + sources, narration, measured words/s
  <Name>.tsx         from Bridge.tsx: export <Name>Short, <NAME>_FRAMES
  story.ts           SHOTS, XFADE, FLASH_AT, CAMS, KICKS, DOF, FOREGROUND
  world.ts           scene + update(id, f, cam, scene)
  build.ts paint.ts  set and textures
  toon.ts cast.ts cardshade.ts   characters
  lights.ts shade.ts grade.ts ink.ts lensblur.ts   look (usually unchanged)
  audio/             timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py, cues.md
out/<name>/          renders, voice, QA (gitignored)
```

Registration (`src/index.ts`):

```ts
import { NameShort, NAME_FRAMES } from "./videos/<name>/<Name>";
// inside Root:
React.createElement(Composition, { id: "<Name>", component: NameShort, durationInFrames: NAME_FRAMES,
  fps: 30, width: 1080, height: 1920 }),
```

### 17.3 Common pitfalls

- **One broken import breaks every composition** (the current state). Run `tsc` after touching `src/index.ts`.
- **Uncommitted video source.** Two of three shorts' code has been lost or moved off `main`.
- **Incomplete pool keys** give the wrong drawing with no error.
- **Frame-to-frame state** (counters, accumulated physics, `Math.random`) breaks out-of-order and parallel renders.
- **Pixel constants not scaled by height/1920** look right in 0.5 stills and wrong in the 2K final, or the reverse.
- **Shot-id branches** in `world.ts`/`cast.ts` silently target the wrong shot when shots are renumbered.
- **Picture/sound drift:** changing `SNAP`, `SHOTS` or `TOTAL` without updating `audio/timeline.py`.
- **Concurrency > 1** renders wrong cameras.
- **Temp folder growth:** each bundle copies `public/`; set `REMOTION_TMP` and clean old bundles when idle (ask first).
- **Readability traps** listed in SKILL.md (swing ropes, foreground blobs, flags, sign lighting, rails through torsos,
  flat holds read as freezes).
- **Script length:** over-budget narration sped up 1.5x felt rushed. Cut words instead.

### 17.4 Keeping this blueprint current

Regenerate or update this file when any of these change: the module list in a video folder, the post order, the
composition registry, the skill's pipeline steps, or the decision to move to a shared engine. Re-check §0 first: it
lists the problems found on 2026-12-09.
