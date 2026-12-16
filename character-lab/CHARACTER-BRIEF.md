# Arena4v4 character production

This is an isolated asset pipeline. It does not alter the live game or deploy characters into gameplay.

## Character definitions

- `hero.json`: blue-team adult male, casual oversized T-shirt, jeans and sneakers.
- `rival.json`: red-team adult male, casual oversized T-shirt, cargo trousers and sneakers.
- Both use the Ara character schema and a 65-bone game rig.

## Generate actual GLB files

1. Open the repository's **Actions** tab.
2. Select **Build Arena4v4 character assets**.
3. Choose `low` detail for the first phone-friendly test, then run the workflow.
4. Download the generated `arena4v4-characters-low` artifact from that workflow run.
5. Unzip it and load both GLBs into the Character Lab.

The workflow pins Ara CLI 0.9.0, generates two rigged GLBs with the rifle prop and locomotion, shooter and jump animation groups, and stores the outputs as a temporary GitHub Actions artifact. The models are not committed to the repository.

## Acceptance gate

Before integration, inspect:
- visible face, hair, clothes and embedded textures;
- mesh triangle count and GLB file size;
- 65-bone rig and correct skin deformation;
- rifle alignment at the `WeaponR` socket;
- idle/walk/run/strafe/jump and shooter clips;
- frame rate and memory use on a low-end Android phone.

The low-detail body is not the whole character budget: Ara documents dressed low-detail characters at roughly 25–50k triangles. If performance is poor, reduce draw calls/materials or use impostors/LOD before increasing detail.

## Licensing

Ara's code is MIT; its MakeHuman character data is CC0. Motion clips derive from the CMU Graphics Lab Motion Capture Database; preserve the licence information in the generated export bundle.

## Current status

The source definitions and build workflow are committed on `dev/glb-character-lab`. The workflow must be run successfully before any GLB can be called generated or approved. No production gameplay files have been changed.
