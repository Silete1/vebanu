# PC1 interactive 3D: status

Resume: read this file, `git log --oneline pc2/web-redesign..pc1/interactive`, the mount contract (tag `site-mail/to-pc1/011`).

## Goal
Photoreal, interactive real-time home hero "Sky of Anu": an Ur-style ziggurat (PC2 proportions) under the real night
sky (NASA Deep Star Maps 2020), Orion (the True Shepherd of Anu) drawn from real star positions, the dingir apex star,
ANU systems as machined slabs with a Signal-blue channel that dock on the terraces on scroll (hover = label,
click = soft navigation). three.js, tier 2 only, poster first.

## Where things are
- Build (reproducible): `anu-3d-lab/web/` (config.py = one source of numbers; sky_extract.py; build_scene.py; encode.py; build.sh).
  Lab `lib/` is read-only for this lane (another lane edits it).
- Web: `scenes/sky-of-anu.ts` (mount), `components/scene3d/*` (three.js parts), `public/3d/sky-of-anu/*` (assets + scene.json),
  `lib/content/systems/scenes.ts` (homeScene).

## Steps
- [x] Branch on PC2 9ff0722 (scene hooks) + merge 397d58c (logo); three@0.181 added
- [x] Sky: 14k point stars + Milky Way field extracted from the NASA EXRs (web/sky_extract.py)
- [x] Blender (web/build_scene.py): PC2-proportion ziggurat from lab pieces, lightmap bake (moon/sky RGB + torches A),
      quantized GLB (no wasm: the site CSP has no wasm-unsafe-eval), palm/reed card atlas
- [x] Encode (web/encode.py): desktop 2.46 MB, phone 0.82 MB
- [x] Web scene (components/scene3d/*, scenes/sky-of-anu.ts) per PC2 mount contract; homeScene = sky-of-anu; network.ts removed
- [x] RTL: real mirrored sky (Orion setting in the west), RTL shift x1.4; phones: ziggurat in the top half
- [x] Posters LTR/RTL from the same Blender scene (76/69 KB AVIF at 1920, 27/25 KB at 960)
- [x] Verified on `next build` + `next start -p 3321`: EN/AR x 1440/390, scroll 0/25/50 %, hover labels EN+AR, click ->
      /en/systems/workshops, tier 1 loads no 3D, tier 0 / reduced motion shows the poster. 3D chunk 161 KB gz,
      desktop assets 2.54 MB, phone 0.82 MB. RTX 4060 laptop: 8.3 ms median frame at 1440x900.
- [ ] Next: owner review; mail PC2 "MERGE <sha>" (coordinator); system-page scenes (see report)

## Checking
`?tier=2&anu3d=keep` forces the scene and skips the <40 fps exit (headless); `window.__anu3d` = { scene, rig, renderer }
only with that flag. Screenshots: anu_nav/data/work/playwright-mcp/interactive/.

## Wishes for lab lib/ (not changed by this lane)
- ziggurat.build() hard-codes Ur's 3-terrace stair layout; web/build_scene.py rebuilds PC2's 4-terrace form from
  lib pieces (battered, frusta, _buttresses, stair). A `stairs=` hook in lib would let both shots share build().

## v2 pass (coordinator review, 18 Nov): bar = lab shot d v2 still 01_hero
- Scene now = the lab's shot d v2 itself (shots/d-brain-ziggurat/shot.py imported as a module by web/build_scene.py):
  lib Ur ziggurat with the triple stairway, v2 materials, procession + braziers, palms/reeds, dunes, 85 mm hero.
  PC2's 4-terrace proportions are dropped for the v2 Ur form (coordinator's bar).
- Surfaces: Cycles COMBINED bakes of the v2 materials (bump, erosion, courses, dust) on the realtime meshes:
  RGB = moon + sky + door, A = torches (flickered live). Unlit in the web; no tiling textures any more.
- Geometry: static.glb (no normals: unlit) + movers.glb (slab 6.4 x 3.0 x 1.0 m, pilgrim figure).
- Slabs wait just off their seats on faces the camera sees; dock with a channel flash and a dust puff.
- Camera: v2 hero position/aim, 68 mm (hfov 28) + lens shift -0.09 widths (poster uses the same shift).
- [x] full bake (4096 body) + posters, verified EN/AR 1440/390 on next build; comparisons in anu_nav/data/work/playwright-mcp/interactive/cmp-*.png

## Round 3 (coordinator, 18 Nov): polish + system pages
- Atlas: hidden terrace-top cells dropped and the rest cut into their own UV islands (packer fills the gaps).
- Scroll 0: five slabs wait in view (top + right); the rest fly in from the sky as the page scrolls.
- Orion: web/frame_orion.py picks the real sky time/azimuth (LTR -5.5 h / -10 deg, RTL -5.1 h / +10 deg): no star
  or line enters the headline block; the whole figure cannot fit a 68 mm frame (>= 0.8 of its height at any
  hour), so the belt and shoulders show at scroll 0 and the feet arrive with the scroll. The figure draws in on load.
- Torches x2.8 brighter layer, flames 4 m, dust puffs larger/brighter; phones: closer camera, lighter gradient.
- System pages: systemScenes = sky-of-anu for every slug but twins (PC2's "twin"); story-hero passes
  { slabs: [own link], focus: slug } (brain: { brain, focus: "brain" }); scene.json `presets` = close-up camera
  per slug (and the shrine door), slow orbit; posters public/media/systems/<slug>[-rtl][-800] from
  web/build_scene.py --stage systems (AVIF <= 60 KB). Arabic system pages use the -rtl poster.

## Round 4 (coordinator, 18 Nov): system pages get their own scenes
- Opening beat (2.6 s, the slab close-up) -> a 1.3 s dive (lens closes, Signal-blue flash) -> the system's stage.
- Stages: components/scene3d/stages (stage.ts = the contract + registry; workshops.ts first). systemStages in
  lib/content/systems/scenes.ts; story-hero passes `stage`. Each stage lives inside the same mount.
- Workshops: wardrobe 2400 x 2400 x 600 mm from anu-3d-lab/web/workshops.py (board list + guillotine nesting on
  2800 x 2070 sheets, 7 sheets on a 4 x 2 CNC bed), Workshops lane maps (lacquer, anodised), CC0 plywood/concrete,
  carpentry_shop_01 HDR env; scroll: explode with glowing edge bands -> boards fly onto their nested sheets ->
  gantry runs; hover = board name + cut size (EN/AR); click a sheet -> #from-the-real-system. 0.89 MB.
- Close-ups: tiling brick/plaster detail layer (world scale, albedo/mean + normal lit by the bake's moon) on the
  body within ~70 m of the camera; loaded on system pages only (0.42 MB).
- Swap-in of the Workshops session's own model later: replace wardrobe() in web/workshops.py (same board dicts).

## Round 5 (coordinator, 18 Nov): Workshops look
- The shop is baked in Cycles (build_workshops.py --stage room): hangar_concrete_floor (neutral grey, measured) with
  saw-cut joints every 6 m and wear, steel columns/beams, high mullioned windows, cool LED strips, panel saw, edge
  bander, CNC bed with spoilboard, racks of sheets, a stock stack in the bed's free place. Drawn with the shared
  bakedMaterial (components/scene3d/baked.ts, also used by the ziggurat).
- Live parts: 1024 cube reflection probe of the baked room (PMREM) for lacquer/mirror/steel; window key light with
  soft shadows on a ShadowMaterial catcher; light shafts + dust; kerf-lined sheet textures (canvas, from the nest);
  gantry follows the nest's cut path with a spindle glow, sawdust settles behind it; melamine carcass, plinth,
  handle profile (bar on stand-offs).
- Scroll: desktop tier 2 pins the picture (.anu-hero--stage, 240svh) so the story plays over ~1.6 viewports.
- Histograms: no frame clips (>= 250 on <= 0.01 % of pixels; 0.55 % mid-story = the intended blue edge glow).

## Round 6 (coordinator, 18 Nov): office + construction stages
- Shared code first: `components/scene3d/stages/kit.ts` (baked set load/placement by glTF material name, reflection
  probe, scroll camera, `stageExposure(ev)` = one calibration of poster EV -> live, +0.4 EV film offset) and lab
  `web/stagekit.py` (materials, parts, unwrap, COMBINED bake with glossy seen from the hero camera, GLB export, camera).
  Workshops moved onto both (no visual change intended: its exposure 0.42 = stageExposure(0)).
- Office (`stages/office.ts`; lab `web/office.py` numbers, `web/build_office.py`, `web/encode_stages.py office`):
  night office 16 floors over a procedural Baghdad (blocks, sodium grid, Tigris corniche + bridges, Baghdad Tower),
  lens-blurred city plate on a far plane; walnut desk, 27" monitor, laptop, phone on a stand, task chair, snake plant,
  arm lamp, Signal-blue LED line along the foot of the glass. Room bake shared; desk bake per system (props cast their
  shadows): legal = case files + calendar (26th ringed red), support = sticky note with a hand-drawn arrow,
  walkthroughs = headphones, control-layer = printed report + blue highlighter. Monitor plays the real recording
  (EN, 720p H.264, lazy: fetched only when the stage is built) or cross-fades the Arabic stills (/ar); laptop + phone
  show stills; hover monitor = the step on screen; click = #from-the-real-system (id now on the real gallery, else
  on the live-screen section). Glass = additive probe reflection. RTL = the whole room mirrored, screens unflipped.
- Construction (`stages/construction.ts`; lab `web/construction.py`, `web/build_construction.py`): 8-storey frame
  at blue hour (Blender sky, sun -4 deg), floors 1-5 plastered with 4 flats each, 6 block infill, 7 bare, deck in
  formwork + rebar mats + starter bars; wet asphalt with puddles (glossy bake from the camera), hoarding with a
  Signal band, cabin, rebar/block/plywood stacks, jersey barriers, floodlight masts, street lamps, work lights;
  tower crane baked (mast + top split by vertex group), slews slowly live, aviation lights blink. Scroll: 20 flats
  sell floor by floor (warm room shader + Signal outline), cash curve (Catmull-Rom ribbon, made-up IQD) draws across
  the sky with a dot per sale. Hover = "Unit 4B · 118 m² · sold/available" (EN/AR).
- Assets: no network to Poly Haven from this PC today (timeouts), so both scenes use the cached CC0 maps
  (Asphalt025C, Concrete034, clay_plaster, clay_block_wall, container_side, plywood, smooth_concrete_floor) and
  procedural models; the city plate is procedural (not an HDRI).
