# Arena4v4 character production

This is an isolated asset pipeline. It does not alter the live game or deploy characters into gameplay.

## Character definitions

- `hero.json`: blue-team adult male, casual oversized T-shirt, jeans and sneakers.
- `rival.json`: red-team adult male, casual oversized T-shirt, cargo trousers and sneakers.
- Both use the Ara character schema and export with 66 skin joints plus a named `WeaponR` attachment node.

## Generate actual GLB files

1. Open the repository's **Actions** tab.
2. Select **Build Arena4v4 character assets**.
3. Choose `low` detail for the first phone-friendly test, then run the workflow.
4. Download the generated `arena4v4-characters-low` artifact from that workflow run.
5. Unzip it and load both GLBs into the Character Lab.

The workflow pins Ara CLI 0.29.1, generates two rigged GLBs with rifle props and locomotion, shooter and jump animation groups, validates their structure, publishes the binaries to the isolated `character-assets` branch, and also stores a 14-day Actions artifact.

## Acceptance gate

Before integration, inspect:
- visible face, hair, clothes and embedded textures;
- mesh triangle count and GLB file size;
- 66-joint rig and correct skin deformation;
- rifle alignment at the `WeaponR` socket;
- idle/walk/run/strafe/jump and shooter clips;
- frame rate and memory use on a low-end Android phone.

The low-detail body is not the whole character budget: Ara documents dressed low-detail characters at roughly 25–50k triangles. If performance is poor, reduce draw calls/materials or use impostors/LOD before increasing detail.

## Licensing

Ara's code is MIT; its MakeHuman character data is CC0. Motion clips derive from the CMU Graphics Lab Motion Capture Database; preserve the licence information in the generated export bundle.

## Generated low-detail build (16 December 2026)

The first low-detail export completed and passed the automated structural gate:

| Character | Height | Triangles | GLB size | Skin joints | Clips | Embedded images |
|---|---:|---:|---:|---:|---:|---:|
| Blue hero | 181 cm | 46,356 | 9.57 MB | 66 | 40 | 19 |
| Red rival | 177 cm | 66,190 | 16.93 MB | 66 | 40 | 17 |

Both exports contain `WeaponR`, embedded PBR texture images, and the required walk/run/jump, rifle aim/fire/reload, and grenade-throw clips. CI checks these before publishing. The models are available from the isolated `character-assets` branch and can be loaded directly in Character Lab.

A first textured geometry inspection confirms the casual team-color clothing and full-body proportions. The low-detail faces are still somewhat faceted; this is not a final visual-quality approval. Three.js animation playback, exact rifle grip alignment, and low-end Android performance still need runtime testing. Do not integrate into the live game until those gates pass.

The source definitions and build workflow are committed on `dev/glb-character-lab`. No production gameplay files have been changed.
