# Synapse '27 — 3D Website Design Brief

Handoff notes for building the 3D scroll website (Blender + code). Anything marked **(proposal)** is a suggestion, not a team decision yet. Anything marked **(unknown)** still needs an answer.

---

## 1. Event and brand

- **Event:** Synapse '27
- **Theme / tagline:** Beyond the Horizon
- **Logo:** gold, beveled, weathered serif letters reading "SYNAPSE'27". A pirate skull wearing a tricorn hat over crossed cutlasses sits behind the "S". "BEYOND THE HORIZON" is on a torn dark banner underneath.
- **Logo file:** the only version so far is a PNG on a solid black background (1377×768). The hero needs a **transparent PNG or SVG**.
- **Dates, venue, final section list, real copy:** (unknown)

## 2. Creative direction

- **Inspiration:** mostly *Pirates of the Caribbean*, with some *One Piece*.
  - PotC gives the slightly realistic galleons, weathered wood and canvas, and cinematic sea.
  - One Piece gives the vibrant colors, the island-hopping adventure, and the colorful harbor-town energy.
- **Keep it original:** borrow mood only. Don't recreate the Black Pearl, the Going Merry, the Thousand Sunny, any known Jolly Roger, or any characters.
- **Look:** slightly realistic, **not dark**. Golden hour to sunset light all the way through: warm peach, amber and coral skies, sun glitter on teal water, light haze.
- **Core concept:** scrolling is a voyage. **The main ship(s) sail forward as the user scrolls, and each content section arrives as a small island.**

## 3. Decision: 3D models, not images

- Ships and islands will be **real 3D models**. The camera moves around them as the user scrolls, and flat images can't do that convincingly.
- The 6 AI-generated images in Figma are **mood frames only**. They set the lighting, palette and framing to aim for. They are not final visuals, and they don't match each other exactly (the ship looks different in each one).
- Fallback stills for mobile or reduced motion should be **rendered from the real 3D scene**, not taken from the AI images.

## 4. Scroll journey: 6 stops (proposal)

Section names and copy are placeholders I picked. Confirm them with the team.

| # | Stop | Content | Island / scene | Layout |
| --- | ------ | --------- | ---------------- | -------- |
| 1 | **Set Sail** (hero) | Logo, dates/venue, "Board the Ship" (register) + "Chart the Course" | Open sea, hero galleon seen from behind at 3/4, two small sloops behind it, low sun | Ship left-center; logo upper-right above the sun |
| 2 | **Island I · The Origin** | About Synapse | Small tropical island: leaning palms, white sand, weathered wooden dock, warm lanterns; ship approaching the dock | Island right, content card left |
| 3 | **Island II · The Trials** | Events / competitions (category chips) | Rocky island with a huge natural sea arch, green cliff top, wooden watchtower with a lantern; **ship sails through the arch** | Island left, card right |
| 4 | **Island III · The Lighthouse** | Schedule (day tabs + time rows) | Tall green cliffs, white-and-red stone lighthouse with a glowing lamp; ship passes below | Island right, card left |
| 5 | **Island IV · Allies** | Sponsors grid + "Become a Sponsor" | Hilly harbor town: stacked pastel houses, terracotta roofs, stone quay, colorful blank pennants and bunting, ships moored | Island left, card right |
| 6 | **Horizon** (finale) | "Beyond the Horizon" headline, register CTA, footer | Sun half-sunk on the horizon, long light path; ship sails along it into the sun | Centered text above the sun |

**UI across all stops (proposal):**

- Translucent dark pill nav at the top: wordmark, About / Events / Schedule / Sponsors / FAQ, register button.
- A **voyage route** progress bar at the bottom center: 6 markers (Set Sail, Origin, Trials, Lighthouse, Allies, Horizon) with visited, current and upcoming states.
- Content cards are parchment panels with a gold edge.
- Each island gets a small floating **island tag** (a pill with a thin line down to the island).

## 5. Motion behavior (proposal)

- **Camera:** a chase camera behind and to the side of the hero ship. It eases to a side angle as each island gets close.
- **Per island segment** (~18% of scroll each):
  1. The island rises out of the horizon haze or fog.
  2. The ship curves toward it and slows near it.
  3. The content card fades or slides in when the approach is ~60% done.
  4. The card leaves as the ship sails on.
- **Hero:** the ship idles and bobs. The first scroll starts it sailing.
- **Finale:** the camera pulls back and up, and the ship sails into the sun path.
- **Light over the whole scroll:** the sun drops lower and the sky warms (golden → sunset), but it stays bright and never goes into night.
- **Ambient motion, done in code:** ship bob and roll, wind in the sails, flags, water movement, gulls or particles optional.
- **Content is an HTML/DOM overlay**, not rendered inside WebGL. That keeps it readable, accessible and indexable by search engines.

## 6. 3D asset list

### Model these

**Hero galleon** (most important asset)

- Three masts, weathered cream canvas sails, honey-brown wooden hull, gold trim.
- Seen mostly from the rear 3/4 and the side, so the stern needs the most detail.
- Sails as separate meshes, for a wind vertex shader or shape keys.
- Rigging can be simplified, or done with alpha-textured planes.

**Escort ships (×2)**

- Smaller sloops that reuse parts and materials from the galleon.

**Island kit**

- Modular pieces reused across islands: rocks and cliffs, palms, sand base, dock planks and posts, lanterns, watchtower, lighthouse, house variants (pastel walls, terracotta roofs), quay walls, pennant and bunting strings.

**The four islands**

- Assemble them from the kit, following the scene descriptions in section 4.

**Emissive parts**

- Lanterns, the lighthouse lamp and house windows, so they glow under bloom.

### Don't model these

- **Sea:** a water shader (Three.js `Water` or a custom one).
- **Sky:** Three.js `Sky` shader or a sunset HDRI. A low, warm directional sun plus fog gives the golden hour.
- **Distant islands and clouds:** 2D planes or billboards far back.

### Budgets and export (proposal)

- **Scale:** 1 Blender unit = 1 m. Apply all transforms. Use one consistent forward axis for the ships.
- **Pivots:** ships at waterline center, islands at base center.
- **Triangles:** ~20–50k for the hero ship, less for the escorts. Use instancing for palms and rocks. Merge static meshes to cut draw calls.
- **Textures:** baked PBR, 1K–2K, compressed to KTX2.
- **Format:** **GLB** with Draco or meshopt compression. Aim for roughly 3–5 MB or less per model.
- **Naming:** name nodes clearly, for example `ship_hull`, `ship_sail_main`, `island2_arch`, `lamp_emissive`. Keep animated parts as separate objects.
- **Loading:** lazy-load each island's model as the user scrolls toward it.

## 7. Tech stack (proposal)

- Three.js or React Three Fiber (+ drei)
- GSAP ScrollTrigger, optionally Lenis for smooth scroll
- Post-processing: bloom, ACES or AgX tone mapping, fog, maybe a light depth-of-field
- **Low-end and mobile fallback:** pre-rendered frames or an image sequence from the real scene
- **`prefers-reduced-motion`:** static renders and normal scrolling

## 8. Suggested Blender workflow

1. **Blockout first.** Build the ship, the four islands and the camera path from simple primitives, to lock pacing and framing before anyone details a model.
2. Set up a golden-hour lighting preview in Blender that matches the mood frames.
3. Detail the hero ship first, then the island kit, then assemble the islands.
4. Export GLBs and test them in the browser early, checking file size and frame rate.

**Realistic expectation:** Claude driving Blender through scripts should handle blockouts, procedural pieces (rocks, terrain, docks, simple buildings), lighting and export setup well. A detailed, realistic galleon is the hardest part. It likely needs a skilled modeler or a sourced asset. If you source models or use AI 3D tools (Meshy, Tripo and the like), **check the license** (commercial use, attribution) and budget time for cleanup and retopology.

## 9. Visual system (from the logo + golden hour)

**Colors** (Figma variables, collection "Synapse · Color", mode "Golden Hour")

| Token | Hex | Use |
| --- | --- | --- |
| gold/300 | `#F3D88E` | Highlights, route line, accent text on images |
| gold/500 | `#D4A847` | Logo gold, card edges |
| gold/700 | `#9A6F25` | Accent text on parchment |
| bronze/600 | `#7A4C24` | Wood, deep metal |
| ember/400 | `#F4A44A` | Sun glow |
| ember/500 | `#E8862E` | Primary CTA, current route marker |
| coral/500 | `#E46F4F` | Sunset, CTA hover |
| dusk/400 | `#C77A8C` | Rose sky |
| dusk/600 | `#8E5470` | Upper sky at the finale |
| sky/100 | `#FFF3DC` | Page background |
| sky/200 | `#FBDDB0` | Peach sky |
| parchment/100 | `#F8EDD3` | Content cards |
| parchment/300 | `#E6CF9F` | Dividers |
| sea/400 | `#3E8C99` | Shallow water |
| sea/600 | `#24606E` | Mid water |
| sea/800 | `#163E4A` | Deep water |
| ink/900 | `#23160D` | Primary text, nav background |
| ink/700 | `#4B3322` | Secondary text |
| ink/500 | `#7A5C45` | Muted text |
| cream/0 | `#FFF9EE` | Text on images |

Hexes were estimated from the logo image. Confirm them against the original logo file if one exists.

**Type**

- **Cinzel**: headings and display; the classical caps match the logo.
- **Manrope**: body and UI.
- **Cormorant Garamond Italic**: script-style captions.

Text styles in Figma: Display/Hero 88, Display/Section 56, Heading/Card 36, Heading/Small 22, Eyebrow 13 (caps, wide tracking), Body/Large 19, Body/Default 16, Label/Button 15, Nav/Link 15, Caption/Script 22.

## 10. Figma file status (paused)

- **File:** <https://www.figma.com/design/cO3DaghLxfDSc5V7gllvQw> ("Synapse 27 - Event Site", team "Pushkar Patel's team")
- **Plan limit:** the Starter plan allows only **3 pages**. They are:
  1. `01 · Foundations & Components` (empty)
  2. `02 · Scroll Journey — Desktop` (empty)
  3. `03 · 3D Motion Spec + Image Assets`
- **Done:**
  - Color variables: 20 primitives + 15 semantic tokens
  - Layout variables: spacing and radius
  - 10 text styles
  - 3 effect styles (Card/Float, Text/On Image, Glow/Ember)
  - 6 mood frames on page 3: node IDs `4:2` (hero), `4:3` (dock), `4:4` (arch), `4:5` (lighthouse), `4:6` (harbor), `4:7` (horizon)
- **Not done:** components (nav, buttons, island card, island tag, route markers), the 6 desktop screens, the motion spec page, mobile layouts.
- **Logo** was not uploaded to Figma; this session's network settings blocked the upload. Drag it in by hand.
- Generating the mood frames used Figma AI credits.
- **Mood frame download links** (expire around 7 Jan 2027; the images also stay in the Figma file):
  - Hero: <https://www.figma.com/api/mcp/asset/4bb1e5af-914b-4ad3-9670-9eb8e0d4fc42.png>
  - Dock island: <https://www.figma.com/api/mcp/asset/0c6f42f8-dc15-4b8b-a455-6922684d4e86.png>
  - Sea arch: <https://www.figma.com/api/mcp/asset/a92759a2-1d60-4288-9597-fdbb7afad66b.png>
  - Lighthouse: <https://www.figma.com/api/mcp/asset/8bb47b04-2310-4916-bf22-f7e5fd6db0b6.png>
  - Harbor town: <https://www.figma.com/api/mcp/asset/79649c35-ae64-4b5a-a478-000011d3748e.png>
  - Horizon: <https://www.figma.com/api/mcp/asset/1796c48e-6e68-4102-98c2-8c567a0cba1f.png>

## 11. Open questions

- Event dates, venue and the real section list (are there pro-shows, workshops, FAQ, team page?)
- One hero ship, or a small fleet that stays on screen?
- Build the galleon in-house, or source and adapt one?
- Who models, who codes the scene, who owns the Figma file?
- Mobile: a simplified live 3D scene, or the pre-rendered fallback?
- A transparent logo file, and whether the skull and cutlasses from the logo should also appear in 3D (for example as a sail emblem or flag)
