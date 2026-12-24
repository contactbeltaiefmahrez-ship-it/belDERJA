# Scripts

`build-server.ts` and `finish-demo.ts` are part of the builds. The rest made the images once. You need them again only when a cover changes, together with the belDERJA print package. They use `/tmp/w` as their work folder.

| Order | Script | Makes |
| --- | --- | --- |
| 1 | `make_covers.py <covers> <package> <public/books>` | Fronts, backs, spines and wrap textures from the print covers. Compares them with the print PDFs |
| 2 | `make_pages.py`, `make_figures.py` | Sample pages and one figure per book, from the print PDFs |
| 3 | `scenes/scenes.py <scene> <out.png> <width> <height> <samples> [book]` | Rendered scenes (Blender's `bpy` 5): `hero`, `niche`, `desk`, `sill`, `shelf`, `stack10`, `closeup`, `world`, `bundle`, `whatsapp` |
| 4 | `make_scenes_web.py`, `make_hero.py`, `make_og.py` | Web sizes of the scenes, the hero cut-outs, the share images |

`scenes/hero_pose.json` and `src/three/pose.json` hold the same ten positions: change both, or the still picture and the live scene will no longer match.
