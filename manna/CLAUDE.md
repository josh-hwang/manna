# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is
만나 (Manna): a phone-first 3D church world (Vite + React 18 + TypeScript, @react-three/fiber/three, zustand, Supabase). Blocky avatars walk through a recreation of 양재 온누리교회 — the 1F/2F 사랑홀 lobby, 사랑홀 (1F + 2F balcony), the B1 원형커피숍, the B1 화평홀·기쁨홀 lobby plus both halls, and the route out to 두란노 서점 (1F/2F). Features: live worship and sermons, prayer, coffee, QT, 1:1 mentoring, talents, titles and outfits. README.md is the user-facing guide (Korean), covering the Supabase setup and admin tasks.

The user is a non-developer and writes in Korean. Reply in plain Korean without jargon, and ask choices through the question UI. Spatial requests come with floor maps, photos and videos of the real church. Match those, not earlier drafts.

## Commands
- `npm run dev` — dev server. Without `.env` (`VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`) the app boots in **preview mode** as a local guest (`state/previewData.ts`), which is enough for walking every room.
- `npm test` — `vitest run`, covering everything including `supabase/tests` (which run the SQL migrations in PGlite).
- `npx vitest run src/world/rooms/joy` — run one folder or file; add `-t "<test name>"` to run a single test.
- `npm run build` — `tsc -b && vite build`. `npx tsc -b` alone is the type check. There is no linter script.

## Architecture
**Rooms are data + scene.** `src/config/church.ts` is the single registry (`CHURCH.rooms`, keyed by `RoomId`). Each `Room` has:
- `floor` (a rect, or a circle with `shape: 'circle'`)
- `obstacles` (axis-aligned `Box`es with a 0.3 m clearance)
- an optional `walkable(x,z)` predicate for shapes boxes can't express (curved stairs, stairwells, balconies)
- `doors`, `spawn`, `arrivals`, `landings`
- optional `floorY`

`isWalkable()` combines the floor (1 m margin), `walkable` and `obstacles`. Movement (`world/movement.ts`, `state/player.ts`) is purely 2D x/z.

**Per-room folder** `src/world/rooms/<room>/`:
- `layout.ts` — pure data (coordinates, obstacles, the camera constraint), tested without three.
- `build.ts` — imperative three.js scene with InstancedMesh for repeats and a `dispose()` that frees geometry, materials, textures and instanced meshes.
- `textures.ts` — canvas textures.
- a thin `*.tsx` component that adds the lights and a `<primitive>`.
- `layout.test.ts`

Register the room in `World.tsx` `ROOMS` with `ceiling`, `Scene`, `spots`, `constrainCamera` and an optional `lookAhead`. HUD labels come from `room.floorLabel` + `room.name` (`world/place.ts`).

**Doors and arrivals.**
- A door is `{ to, at, pair? }`. Stepping within 1 m of `at` calls `changeRoom(to, pair)`.
- The arrival point is chosen by `pickArrival`: `dest.landings[pair]`, then `dest.arrivals[from]`, then `dest.spawn`. Facing comes from the landing first.
- Two connected doors share a `pair` name, and each room defines only its own coordinates.
- Invariants enforced by tests (`config/church.test.ts` + each layout test):
  - every door has a reciprocal door
  - every pair has a landing on the other side
  - landings and arrivals are walkable and ≥1.5 m from every door
  - every door is within 1 m of a walkable point
  - any walkable area on a stair or stairwell lies inside that door's 1 m radius

**Stacked floors share x/z.** `lobby2f` and `sanctuary2f` reuse the lower floor's whole scene shifted down by the floor height, then walk only on the upper slab via `walkable`. Interiors entered from the B1 lobby (`hwapyeong`, `joy`) are sized 1:1 with the hall blocks seen from the corridor, with a fixed x offset.

**Interaction spots** (`ActionSpot`: label + run) cover things like the coffee counter, QT, mentoring and "{이름}은(는) 준비 중이에요" toasts for rooms that don't exist yet.

**Data / realtime**: `lib/supabase.ts`, `net/presence.ts` (Supabase realtime presence: 5 Hz broadcast, heartbeat, ghost timeout), `state/profile.ts`, and feature folders (`worship`, `qt`, `mentoring`, `rewards`, `cafe`). The DB lives in `supabase/migrations` (run in order) plus the edge function `supabase/functions/youtube-viewers`.

## Project rules (enforced by tests or reviews)
- Colors come only from `src/world/palette.ts` (adding keys is fine; small rgba tints inside canvas drawing are OK). Tests scan new room sources for `'#rrggbb'` literals and `castShadow`. Keep the warm wood & cream tone.
- Use ≤6 point lights per room and no shadows; use InstancedMesh for repeated objects.
- Reference photos and video frames contain people. They live only under `.superpowers/` (git-ignored) and must never be copied into the repo.
- Design specs and plans live in `docs/superpowers/specs` and `docs/superpowers/plans`; floor maps and reference layouts live in `docs/reference/`.

## Working alongside other sessions
Several Claude sessions often work on this repo at once.
- **Before editing, check what's in flight**: run `git worktree list`, check the branches, and look for uncommitted changes.
- **Work in your own worktree and branch**, then merge into the integration branch.
- **Integration branch**: currently `feat/duranno-path`, checked out in `/Users/sojeong/manna`. The dev server for the user usually runs from there.
- **Cross-session messages** are often held for approval and expire. Don't rely on them; tell the user what to paste into the other window instead.
- **Screenshots** (headless Chrome via CDP plus a temporary `window.__player` hook in `main.tsx`) need the user's OK first. Remove the hook before committing.
