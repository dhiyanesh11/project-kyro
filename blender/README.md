# 3D assets (Blender, procedural)

Everything the 3D ship shows is built by these scripts in Blender's Cycles renderer, then exported as small files the browser can draw quickly:

| Script | Makes | Output (in `apps/web/public/ship/`) |
|---|---|---|
| `sky.py` | Night-sky panorama: Milky Way, moon, mountains, city glow (stars are drawn live in the browser) | `tex/sky*.webp` |
| `textures.py` | Hull livery from the reference art (panels, rivets, portholes, gold stripes, stencil, hatch) and the launch-site ground | `tex/hull_*`, `tex/ground_*` |
| `exterior.py` | Rocket, mount, tower, floodlights, lamps, fuel farm, water tower, buildings and fence. Lighting is baked into lightmaps | `exterior.glb`, `exterior.json`, `tex/*_lm*.webp` |
| `hero.py` | Home page picture (wide and tall) and the link-preview picture, with a sky drawn at full sharpness | `hero.webp`, `hero_tall.webp`, `../img/og.jpg` |
| `crew.py` | The crew figures: suits, hair, hats, poses | used by `posters.py` |
| `posters.py` | Eight job posters and Pod 069, plus small copies and faces | `../img/posters/` |
| `cutaway.py` | The ship closed and cut open, with every room in place | `../img/hull.webp`, `../img/cutaway.webp` |
| `screens.py` | Displays, signs, nameplates, star chart, book spines | used by `build_rooms.py` |
| `compartments/*.py` | One file per compartment: geometry and lights | |
| `space.py` | Milky Way and the surface of Kepler-452b for the observation deck | `tex/space.webp`, `tex/planet.webp` |
| `build_rooms.py` | Bakes light onto each compartment for walking around | `rooms/<name>.glb` + `.json` |

## Why baked instead of real-time

Cycles computes realistic lighting offline (bounce light, soft shadows, coloured floodlights) and stores it in textures. The browser then only multiplies two texture lookups per pixel. That keeps it smooth on mid-range phones, with no shadow maps and no post-processing. Compartments bake light onto their vertices, so edges stay sharp and each one is 0.3–2 MB.

## Re-render after a change

Needs Python 3.11+ and `pip install bpy==5.3.1 opencv-python pillow numpy`. Run from the repo root:

```bash
python blender/exterior.py preview   # quick still to /tmp to check a change
python blender/exterior.py bake      # about 25 min on 2 CPU cores
python blender/hero.py test          # quick look at the home page pictures
python blender/hero.py               # final ones, about 15 min
python blender/posters.py test garden  # quick look, to /tmp
python blender/posters.py garden       # final, about 3 min each
python blender/cutaway.py              # ship closed and open, after changing a room
python blender/build_rooms.py medbay
python blender/build_rooms.py all    # about 9 min for all nine on 2 cores
```

Each script is deterministic, so a re-render only changes what you edited. Every size and position comes from the same numbers the video engine uses (`packages/shared/data/podLayout.json`).

## Coordinate notes

- **Axes:** Blender is Z-up and three.js is Y-up. The glTF export converts `(x, y, z)` to `(x, z, −y)`, and the marker JSON uses the same mapping.
- **Panoramas:** the pano camera is rotated so the image matches three.js's equirectangular mapping (centre = +X).
- **Mesh compression:** meshopt stores each mesh's scale and offset on its node. The web app keeps the node transform for that reason.
