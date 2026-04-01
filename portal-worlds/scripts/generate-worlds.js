// scripts/generate-worlds.js
// Generates all 5 worlds via Marble API and saves asset URLs to world-assets.json
// Usage: node scripts/generate-worlds.js [--mini] [--world <key>]
// --mini: use Marble 0.1-mini (~30-45s per world, lower quality)
// --world forest: generate only one world

const API_BASE = "https://api.worldlabs.ai/marble/v1";
const API_KEY = process.env.WLT_API_KEY;
if (!API_KEY) {
  console.error("Error: WLT_API_KEY environment variable is not set.");
  console.error("Get your key at https://worldlabs.ai and run: export WLT_API_KEY=your_key_here");
  process.exit(1);
}

const args = process.argv.slice(2);
const USE_MINI = args.includes("--mini");
const SINGLE_WORLD = args.includes("--world") ? args[args.indexOf("--world") + 1] : null;
const MODEL = USE_MINI ? "Marble 0.1-mini" : "Marble 0.1-plus";

console.log(`Using model: ${MODEL}`);
if (SINGLE_WORLD) console.log(`Generating single world: ${SINGLE_WORLD}`);

const WORLDS = {
  forest: {
    name: "Enchanted Forest",
    prompt: `Sunlit forest clearing with tall oak trees, green grass, soft golden light streaming through leaves.`,
  },
  medieval: {
    name: "Medieval Grand Hall",
    prompt: `Stone cathedral interior, high vaulted ceiling, stained glass windows, warm candlelight, stone floor.`,
  },
  cyberpunk: {
    name: "Cyberpunk City",
    prompt: `Neon-lit city street at night, glowing signs, rain-wet pavement reflections, blue and pink lights.`,
  },
  steampunk: {
    name: "Steampunk Workshop",
    prompt: `Warm brass and copper workshop interior, gears on walls, steam pipes, amber lantern light, wooden workbenches.`,
  },
  victorian: {
    name: "Victorian Parlor",
    prompt: `Victorian living room, ornate fireplace, velvet armchairs, warm lamplight, bookshelves, Persian rug.`,
  },
};

async function apiFetch(path, method = "GET", body = null) {
  const opts = {
    method,
    headers: {
      "WLT-Api-Key": API_KEY,
      "Content-Type": "application/json",
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const url = path.startsWith("http") ? path : `${API_BASE}/${path}`;
  const res = await fetch(url, opts);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${path}: HTTP ${res.status} — ${text}`);
  }
  return res.json();
}

async function generateWorld(key, config) {
  console.log(`\n[${key}] Starting generation: ${config.name}`);

  const op = await apiFetch("worlds:generate", "POST", {
    world_prompt: {
      type: "text",
      text_prompt: config.prompt,
      disable_recaption: false,
    },
    model: MODEL,
    display_name: config.name,
  });

  const opId = op.operation_id;
  if (!opId) throw new Error(`No operation_id returned: ${JSON.stringify(op)}`);
  console.log(`[${key}] Operation: ${opId}`);

  // Poll until done
  while (true) {
    const status = await apiFetch(`operations/${opId}`);
    if (status.done) {
      const worldId = status.response?.world_id;
      if (!worldId) throw new Error(`No world_id in response: ${JSON.stringify(status)}`);
      console.log(`[${key}] Done! World ID: ${worldId}`);

      const world = await apiFetch(`worlds/${worldId}`);
      console.log(`[${key}] Assets available:`, Object.keys(world));
      return world;
    }
    const pct = status.metadata?.progress_percent || 0;
    process.stdout.write(`\r[${key}] ${pct.toFixed(0)}%...`);
    await new Promise((r) => setTimeout(r, 5000));
  }
}

async function main() {
  // Load existing results if any
  let results = {};
  try {
    const { readFileSync } = await import("fs");
    results = JSON.parse(readFileSync("world-assets.json", "utf-8"));
    console.log("Loaded existing world-assets.json");
  } catch { /* first run */ }

  const toGenerate = SINGLE_WORLD
    ? { [SINGLE_WORLD]: WORLDS[SINGLE_WORLD] }
    : WORLDS;

  for (const [key, config] of Object.entries(toGenerate)) {
    if (results[key]) {
      console.log(`[${key}] Already generated, skipping. Delete from world-assets.json to regenerate.`);
      continue;
    }
    try {
      results[key] = await generateWorld(key, config);
    } catch (e) {
      console.error(`[${key}] FAILED:`, e.message);
    }
  }

  const { writeFileSync } = await import("fs");
  writeFileSync("world-assets.json", JSON.stringify(results, null, 2));
  console.log("\n\nAll done. Asset URLs saved to world-assets.json");
  console.log("Next: node scripts/download-assets.js");
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});
