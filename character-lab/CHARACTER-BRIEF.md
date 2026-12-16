# Arena4v4 character production brief

This folder is an isolated asset-development area. Do not merge a character into the live game until the GLB has passed the Character Lab checks.

## First hero prototype

- Starter: Ara 3D Gen preset **The Gamer** (casual oversized T-shirt and baggy jeans).
- Character file: `hero.json` — a reproducible Ara character brief, not a model file.
- Builder: https://ara3dgen.com/
- Character data: CC0 MakeHuman base assets. Generator code: MIT. Motion clips: CMU Graphics Lab terms; keep the licence bundled with each export.

## Export target

1. Open Ara 3D Gen and use its character builder / LLM Assist to load `hero.json`.
2. Remove headphones and any unnecessary accessories; keep ordinary street clothes and trainers. Use a plain team-colour T-shirt, jeans or shorts, and natural proportions.
3. Export **GLB**, **rigged + animations**, **Game rig (65 bones)**, **A-pose**.
4. Start with **Low** detail for phone performance. Ara's low body setting is still a dressed character; measure the final GLB rather than assuming it is lightweight.
5. Include the shooter clips needed by the game: rifle idle, aim, fire, reload, aiming walk/strafe, run/sprint, crouch aim/walk, take cover, hit reaction, death/get-up, plus ordinary idle/walk/run/jump and grenade throw.
6. Keep the ZIP/README/licence and source character JSON beside the GLB.

## Acceptance checks before gameplay integration

- GLB loads in the lab with all textures present.
- Skeleton deforms correctly at shoulders, elbows, hips, knees and fingers.
- No clothing/body intersections during run, crouch, aim and reload.
- WeaponR socket aligns with the rifle grip.
- Animation clips are present and named consistently.
- Measure triangles, file size, draw calls and frame rate on a low-end phone.
- Make a second visibly distinct character for the opposing team before building a roster.

## Current status

The Character Lab is a standalone preview tool. No character asset is yet approved, and no live gameplay files have been changed. Online multiplayer remains the final development stage.
