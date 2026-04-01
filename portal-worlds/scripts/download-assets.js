// scripts/download-assets.js
// Run after generate-worlds.js to download .spz and .glb files to public/worlds/
// Usage: node scripts/download-assets.js

import fs from "fs";
import path from "path";

const assetsFile = "world-assets.json";

if (!fs.existsSync(assetsFile)) {
  console.error("world-assets.json not found. Run generate-worlds.js first.");
  process.exit(1);
}

const assets = JSON.parse(fs.readFileSync(assetsFile, "utf-8"));

async function download(url, filepath) {
  if (!url) {
    console.warn(`  Skipping (no URL) -> ${filepath}`);
    return;
  }
  const dir = path.dirname(filepath);
  fs.mkdirSync(dir, { recursive: true });

  // Skip if already downloaded
  if (fs.existsSync(filepath)) {
    const size = fs.statSync(filepath).size;
    if (size > 1024) {
      console.log(`  Already exists: ${filepath} (${(size / 1024 / 1024).toFixed(1)} MB)`);
      return;
    }
  }

  console.log(`  Downloading: ${filepath}`);
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`  Failed: HTTP ${res.status} for ${url}`);
    return;
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(filepath, buffer);
  console.log(`  Saved: ${filepath} (${(buffer.length / 1024 / 1024).toFixed(1)} MB)`);
}

// Actual Marble API response structure (confirmed):
//   world.assets.splats.spz_urls.full_res  (or 500k, 100k)
//   world.assets.mesh.collider_mesh_url
function findSplatUrl(world) {
  // Primary path (confirmed structure)
  const spzUrls = world.assets?.splats?.spz_urls;
  if (spzUrls) {
    return spzUrls.full_res || spzUrls["1000k"] || spzUrls["500k"] || spzUrls["100k"]
        || Object.values(spzUrls).find(u => typeof u === "string");
  }
  // Fallback: search all string values for .spz URL
  function searchForSpz(obj, depth = 0) {
    if (depth > 4 || !obj || typeof obj !== "object") return null;
    for (const val of Object.values(obj)) {
      if (typeof val === "string" && val.includes(".spz")) return val;
      const found = searchForSpz(val, depth + 1);
      if (found) return found;
    }
    return null;
  }
  return searchForSpz(world);
}

function findColliderUrl(world) {
  // Primary path (confirmed structure)
  if (world.assets?.mesh?.collider_mesh_url) return world.assets.mesh.collider_mesh_url;
  // Fallback: search all string values for .glb URL
  function searchForGlb(obj, depth = 0) {
    if (depth > 4 || !obj || typeof obj !== "object") return null;
    for (const val of Object.values(obj)) {
      if (typeof val === "string" && val.includes(".glb")) return val;
      const found = searchForGlb(val, depth + 1);
      if (found) return found;
    }
    return null;
  }
  return searchForGlb(world);
}

async function main() {
  for (const [key, world] of Object.entries(assets)) {
    console.log(`\n[${key}]`);

    // Show all keys for debugging
    console.log("  Available keys:", Object.keys(world));

    const splatUrl = findSplatUrl(world);
    const colliderUrl = findColliderUrl(world);

    console.log(`  Splat URL: ${splatUrl ? splatUrl.substring(0, 80) + "..." : "NOT FOUND"}`);
    console.log(`  Collider URL: ${colliderUrl ? colliderUrl.substring(0, 80) + "..." : "NOT FOUND"}`);

    if (splatUrl) {
      await download(splatUrl, `public/worlds/${key}/${key}.spz`);
    } else {
      console.error(`  ERROR: Could not find .spz URL for ${key}`);
      console.log("  Full world object:", JSON.stringify(world, null, 2).substring(0, 500));
    }

    if (colliderUrl) {
      await download(colliderUrl, `public/worlds/${key}/${key}-collider.glb`);
    } else {
      console.warn(`  WARNING: No collider mesh found for ${key} — will use fallback ground plane`);
    }
  }

  console.log("\nDownload complete.");
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});
