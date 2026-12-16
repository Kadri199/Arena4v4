import fs from "node:fs";
import path from "node:path";

const root = process.argv[2] || "build/arena-characters";
const expected = [
  { file: "Arena_Hero_Blue.glb", team: "blue" },
  { file: "Arena_Hero_Red.glb", team: "red" }
];
const requiredClips = [
  "Walk", "Run", "Jump", "Rifle aim idle",
  "Rifle fire (single)", "Rifle reload", "Throw grenade"
];

function readGlb(file) {
  const bytes = fs.readFileSync(file);
  if (bytes.toString("ascii", 0, 4) !== "glTF") throw new Error("Invalid GLB magic header");
  const version = bytes.readUInt32LE(4);
  const totalLength = bytes.readUInt32LE(8);
  if (version !== 2 || totalLength !== bytes.length) throw new Error("Invalid GLB v2 header/length");
  let offset = 12;
  let json;
  while (offset < bytes.length) {
    const length = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset + 4);
    offset += 8;
    const chunk = bytes.subarray(offset, offset + length);
    offset += length;
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString("utf8").replace(/[\\0 ]+$/g, ""));
  }
  if (!json) throw new Error("Missing GLB JSON chunk");
  return { bytes, json };
}

for (const item of expected) {
  const file = path.join(root, item.file);
  if (!fs.existsSync(file)) throw new Error(`Missing ${item.team} character: ${file}`);
  const { bytes, json } = readGlb(file);
  const names = new Set((json.nodes || []).map(node => node.name).filter(Boolean));
  const clips = new Set((json.animations || []).map(clip => clip.name));
  const joints = Math.max(0, ...(json.skins || []).map(skin => (skin.joints || []).length));
  const missing = requiredClips.filter(name => !clips.has(name));
  const triangleCount = (json.meshes || []).flatMap(mesh => mesh.primitives || []).reduce((sum, primitive) => {
    if ((primitive.mode ?? 4) !== 4) return sum;
    const accessorIndex = primitive.indices ?? primitive.attributes?.POSITION;
    const accessor = json.accessors?.[accessorIndex];
    return sum + (accessor ? Math.floor(accessor.count / 3) : 0);
  }, 0);

  if (!names.has("WeaponR")) throw new Error(`${item.file}: missing WeaponR attachment socket`);
  if (joints < 65) throw new Error(`${item.file}: expected at least 65 rig joints, found ${joints}`);
  if (missing.length) throw new Error(`${item.file}: missing required animation clips: ${missing.join(", ")}`);
  if (!(json.images || []).length) throw new Error(`${item.file}: no embedded texture images`);
  if (!(json.materials || []).length) throw new Error(`${item.file}: no materials found`);
  if (!triangleCount) throw new Error(`${item.file}: could not calculate triangle count`);

  console.log(`PASS ${item.team}: ${(bytes.length / 1048576).toFixed(2)} MB | ${joints} joints | ${json.animations.length} clips | ${triangleCount.toLocaleString()} triangles | ${json.images.length} embedded images | WeaponR socket`);
}
