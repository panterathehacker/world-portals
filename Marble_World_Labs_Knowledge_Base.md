# Marble + Spark + Three.js: Foundational Knowledge Base
## For Building Multi-World Portal Experiences with Gaussian Splats

*David's reference guide for passion projects with World Labs Marble*

---

## TABLE OF CONTENTS

1. Core Concepts (What Is All This Stuff?)
2. The Tech Stack Explained
3. Marble: Generating Your Worlds
4. Spark 2.0: Rendering Splats in the Browser
5. LOD (Level of Detail): How Massive Worlds Work
6. How Portals Work (Video Analysis + Architecture)
7. Collider Meshes & Physics
8. Projectile/Shooting Physics Solutions
9. Your 5-World Portal Project: Architecture Plan
10. Key Repos & Resources
11. API Quick Reference

---

## 1. CORE CONCEPTS — WHAT IS ALL THIS STUFF?

### What is a Gaussian Splat?

Traditional 3D graphics use **triangles** (meshes) to represent surfaces. A Gaussian splat is a fundamentally different approach: instead of triangles, the scene is composed of **millions of tiny, fuzzy, colored blobs** (technically anisotropic 3D Gaussians). Each blob has a position, size, orientation, color, and opacity. When rendered from any viewpoint, these blobs overlap and blend to produce photorealistic imagery.

**Why splats matter for your project:** Marble generates worlds as Gaussian splats. They look incredibly realistic (almost photographic), but they are NOT traditional meshes. You can't "walk on" a splat — there are no surfaces. That's why you also need **collider meshes** (invisible simplified geometry) for physics.

**File types you'll encounter:**
- `.spz` — Compressed splat format. **Best for web projects.** Small download, fast to load.
- `.ply` — Raw point cloud. Large, unoptimized. Used for tooling/conversion.
- `.rad` — Streaming-optimized splats with LOD. **Best for massive scenes (1M+ splats).** This is what you want for your 5 massive maps.
- `.glb` — Traditional mesh format. Used for collider meshes exported from Marble (not a splat).

### What is Three.js?

Three.js is a **JavaScript library for 3D graphics in the browser**. It wraps WebGL (the low-level GPU API) and gives you a scene graph, cameras, lights, materials, geometries, and a render loop. Think of it as the "game engine" for the web. Everything in your project — the camera, the portal planes, the physics debug visualizations, the UI — lives in a Three.js scene.

**Key Three.js concepts:**
- **Scene** — The container for all 3D objects
- **Camera** — Your viewpoint (PerspectiveCamera for FPS)
- **Renderer** — Draws the scene (WebGLRenderer)
- **Mesh** — A visible 3D object (geometry + material)
- **Raycaster** — Shoots invisible rays to detect what the camera/cursor is pointing at (used for portal detection, shooting)
- **AnimationLoop** — The `requestAnimationFrame` loop that updates everything 60fps

### What is Spark?

Spark (SparkJS) is **World Labs' high-performance Gaussian Splat renderer built on top of Three.js**. Three.js doesn't natively know how to render Gaussian splats — Spark adds that capability. It treats splats as first-class scene objects alongside normal Three.js meshes.

**Spark gives you:**
- `SplatMesh` — A Three.js-compatible object that loads and displays a splat file
- `SparkRenderer` — Replaces or augments the standard Three.js renderer to handle splat sorting/rendering
- LOD system — Automatically adjusts detail based on distance and view direction
- Controls — Built-in first-person and pointer controls
- Procedural splats — Create splat effects (particles, text, etc.) programmatically

**Spark is NOT a game engine.** It's a renderer. For physics, input, game logic, and portals, you use Three.js directly (plus physics libraries like Rapier).

### What is LOD (Level of Detail)?

LOD is the technique of **showing more detail up close and less detail far away**. For massive splat scenes with millions of splats, you can't render every single one — your GPU would melt.

Spark's LOD system:
1. Builds a **hierarchical tree** of splats (like a spatial index)
2. At runtime, traverses the tree based on camera position
3. Renders ~1.5M splats total (configurable), choosing the most important ones based on proximity, screen size, and view direction
4. Uses **foveation** — more detail where you're looking, less in periphery

**For your project:** Each of your 5 massive maps should be exported as `.rad` files (streaming LOD format). Spark's LOD system will handle the performance automatically. You configure `lodSplatCount` to balance quality vs. framerate.

### What is React Three Fiber (R3F)?

R3F is a **React renderer for Three.js**. Instead of writing imperative Three.js code, you write declarative JSX:

```jsx
// Imperative Three.js
const mesh = new THREE.Mesh(geometry, material);
scene.add(mesh);

// Declarative R3F
<mesh geometry={geometry} material={material} />
```

**R3F is optional.** The video demo appears to use vanilla Three.js + Spark directly. R3F is nice for complex UIs and state management, but adds a React dependency. For your portal project, either approach works.

---

## 2. THE TECH STACK EXPLAINED

Here's how the layers fit together for your project:

```
┌─────────────────────────────────────────────┐
│           YOUR GAME LOGIC                    │
│  (portals, shooting, world switching, UI)    │
├─────────────────────────────────────────────┤
│         RAPIER PHYSICS ENGINE                │
│  (collisions, projectiles, gravity,          │
│   bouncing off walls via collider meshes)    │
├─────────────────────────────────────────────┤
│              SPARK 2.0                       │
│  (SplatMesh, SparkRenderer, LOD,             │
│   loads .spz/.rad files, renders splats)     │
├─────────────────────────────────────────────┤
│              THREE.JS                        │
│  (scene graph, camera, raycaster,            │
│   mesh rendering, animation loop)            │
├─────────────────────────────────────────────┤
│          WEBGL2 / BROWSER                    │
│  (GPU rendering, 98%+ device support)        │
└─────────────────────────────────────────────┘
```

**Where Marble fits:** Marble is the **content creation tool** (not part of the runtime). You use Marble to generate the 5 worlds, export them as `.rad` (splats) + `.glb` (collider meshes), and then load them into your Spark + Three.js app.

---

## 3. MARBLE: GENERATING YOUR WORLDS

### How to Create Worlds

Marble supports 7 input methods:
1. **Text prompts** — Up to 2,000 characters. e.g., "A vast enchanted forest with towering ancient trees, bioluminescent mushrooms, and a winding stone path disappearing into mist"
2. **Single image** — Upload concept art (PNG preferred, 1024px long side, <20MB)
3. **Multiple images** — Multiple angles with azimuth values (0°=front, 90°=right, 180°=back, 270°=left)
4. **Panorama** — 360° equirectangular (2:1 ratio, 2560px wide recommended)
5. **Video** — Under 30 seconds, <100MB (MP4/MOV/WebM)
6. **3D Structure (Chisel)** — Build rough geometry, Marble fills it in
7. **Presets** — Curated templates with randomization

### Advanced Create Workflow (Recommended for Quality)

1. **Pano stage** — Generates initial 360° panorama (~20 seconds)
2. **Panorama Edit** — Refine with global prompts, local edits, or image references
3. **Draft stage** — Lightweight 3D preview for spatial evaluation
4. **World Generation** — Full high-quality world (~5 minutes)

### Compose: Stitching Worlds Together

The **Compose** tool connects multiple worlds into larger environments:
- Add scenes, position with X/Y/Z coordinates
- Adjust rotation and scale
- Align floor heights and lighting between worlds
- Set consistent background colors (#3f3f3f)
- Movement speed adjustable (default 3), FOV ~92 degrees

### Exporting for Your Project

**What you need to export per world:**
1. **Splats** — `.spz` format (or build to `.rad` using Spark's `build-lod` CLI tool for massive scenes)
2. **Collider mesh** — `.glb` format (simplified geometry for physics, typically 3-4MB)
3. **High-quality mesh** (optional) — Takes ~1 hour, 600K-1M triangles, 100-200MB

### Marble API (Programmatic Generation)

For batch-generating worlds:
```bash
# Generate world from text
POST https://api.worldlabs.ai/marble/v1/worlds:generate
{
  "model": "Marble 0.1",        # or "Marble 0.1-mini" for 30-45s fast iterations
  "text": "A cyberpunk megacity alley with neon signs and rain-slicked streets"
}

# Returns operation_id, poll until done (~5 min)
GET https://api.worldlabs.ai/marble/v1/operations/{operation_id}

# Assets include: .spz files (multiple resolutions), .glb collider, panorama, thumbnail
```

API key from: https://platform.worldlabs.ai/
Environment variable: `WLT_API_KEY`

---

## 4. SPARK 2.0: RENDERING SPLATS IN THE BROWSER

### Installation

```bash
npm install sparkjsdev/spark#v2.0.0-preview
```

### Minimal Setup

```javascript
import * as THREE from 'three';
import { SplatMesh, SparkRenderer } from 'spark';

// Standard Three.js setup
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Initialize Spark
const spark = new SparkRenderer();

// Load a splat
const world = new SplatMesh({ url: "./forest.spz" });
scene.add(world);

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  spark.update(scene, camera);  // Spark processes splats
  renderer.render(scene, camera);
}
animate();
```

### SplatMesh — The Core Object

```javascript
const splats = new SplatMesh({
  url: "./world.rad",          // File path (.spz, .ply, .rad, .splat, .ksplat)
  lod: true,                    // Enable LOD (required for .rad)
  paged: true,                  // Enable streaming for .rad files
  onProgress: (p) => {},        // Loading progress callback
  onLoad: () => {},             // Loaded callback
  onFrame: () => {},            // Per-frame callback
  editable: true,               // Enable SplatEdit effects
  raycastable: true,            // Enable raycasting against splats
});

// Properties
splats.recolor = new THREE.Color(0xff0000);  // Tint
splats.opacity = 0.5;                         // Transparency
await splats.initialized;                     // Wait for load

// Methods
splats.dispose();                             // Free GPU memory
splats.getBoundingBox();                      // THREE.Box3
```

### SparkRenderer — Global Configuration

```javascript
SparkRenderer.enableLod = true;             // Enable LOD globally
SparkRenderer.lodSplatCount = 1500000;      // Target splat count (desktop default)
SparkRenderer.lodSplatScale = 1.0;          // Size multiplier
SparkRenderer.outsideFoveate = 1.0;         // Peripheral detail reduction
SparkRenderer.behindFoveate = 1.0;          // Behind-camera detail reduction
```

### Controls

**First-Person (FPS) Controls:**
```javascript
import { SparkControls, FpsMovement } from 'spark';

const controls = new SparkControls({ canvas: renderer.domElement });
// WASD movement, mouse look, Shift=sprint, CapsLock=fast, Ctrl=slow
// moveSpeed: 1.0, rotateSpeed: 2.0
// shiftMultiplier: 5x, capsMultiplier: 10x, ctrlMultiplier: 0.2x

function animate() {
  controls.update(camera);
  // ...
}
```

**Pointer Controls (orbit-style):**
```javascript
// Mouse drag to rotate, right-drag to slide, scroll to zoom
// rotateSpeed: 0.002, slideSpeed: 0.006, scrollSpeed: 0.0015
// Supports inertia (moveInertia: 0.15, rotateInertia: 0.15)
```

### Supported File Formats

| Format | Description | Best For |
|--------|-------------|----------|
| `.spz` | Compressed splat | Most web projects, fast loading |
| `.ply` | Raw point cloud | Tooling, conversion |
| `.rad` | Streaming LOD-enabled | **Massive scenes (your 5 maps)** |
| `.splat` | Legacy format | Compatibility |
| `.ksplat` | Compressed variant | Alternative to .spz |
| `.sog`/`.zip` | Packed format | Bundled assets |

### Procedural Splats (for effects like portal glow)

```javascript
// Built-in constructors:
// Grid, Axes, SpherePoints, Text rasterization, Image conversion

// Particle effects (stateless):
// staticBox — random particles in 3D grid
// snowBox — falling particles with wandering

// Push individual splats:
splats.pushSplat(center, scales, quaternion, opacity, color);
```

---

## 5. LOD: HOW MASSIVE WORLDS WORK

### The Problem

A single Marble world can contain millions of splats. Your 5 maps might total 10-50 million splats. Rendering all of them would be impossible.

### The Solution: LOD Trees

Spark builds a hierarchical tree where:
- **Leaf nodes** = individual splats
- **Parent nodes** = averaged clusters of child splats
- At runtime, the renderer traverses this tree and decides which level of detail to show based on distance

### Two Approaches

**Runtime LOD (simpler, slower initial load):**
```javascript
const world = new SplatMesh({ url: "./forest.spz", lod: true });
// Processes in background worker, 1-3 sec per million splats
```

**Pre-built LOD with .RAD files (recommended for your project):**
```bash
# Build LOD tree offline using Spark CLI
npx spark build-lod input.spz --output forest.rad --quality
# Options: --quick (fast), --quality (better), --rad-chunked (streaming)
```
```javascript
const world = new SplatMesh({ url: "./forest.rad", lod: true, paged: true });
// Streams chunks on demand, near-instant initial load
```

### Performance Tuning

```javascript
// Global splat budget (all worlds combined)
SparkRenderer.lodSplatCount = 1500000;  // Default. Increase for beefy GPUs, decrease for mobile.

// Per-world override
const world = new SplatMesh({ url: "./forest.rad", lod: true, lodScale: 1.2 });

// Foveation (reduce detail where you're not looking)
SparkRenderer.outsideFoveate = 1.0;   // 0 = no reduction, higher = more aggressive
SparkRenderer.behindFoveate = 1.0;
```

### Encoding Formats

- **PackedSplats** — 16 bytes/splat (float16 precision). Default. Good for most cases.
- **ExtSplats** — 32 bytes/splat (float32 precision). Use for very large worlds where float16 causes jitter.

### For Your 5-World Project

Only ONE world is fully visible at a time. The others can be:
- Not loaded (load on portal approach)
- Loaded but not added to scene (instant swap)
- Added to scene but with very low LOD budget

This means your effective budget is ~1.5M splats for the active world, which Spark handles automatically.

---

## 6. HOW PORTALS WORK (VIDEO ANALYSIS + ARCHITECTURE)

### What the Video Shows

I analyzed 94 frames from the video. Here's what's happening:

**The Worlds (at least 8 visible):**
1. "GUILLS FOREST PATHWAY" — Dense enchanted forest
2. "ABANDONED FUTURISTIC CABIN OVERGROWING" — Retro-futuristic train car interior
3. "OUTDOOR MASSUVE" — Dark atmospheric outdoor area
4. "BLANK DESIGNER" — Lush hotel lobby with plants and red carpet
5. "GRAND HALL WITH RED CARPET" — Medieval cathedral interior with grand staircase
6. "SOLARPUNK BUILDING WITH..." — Multi-level overgrown atrium with water channels
7. "OVERGROWING STEAMPUNK FOREST VILLAGE" — Forest village with steampunk structures
8. "LUXURIOUS GREEN VICTORIAN LIVING ROOM" — Ornate Victorian parlor

**The Portals:**
- Glowing blue/purple **rectangular planes** placed within each world
- They emit a bright, slightly noisy/animated glow (like an energy field)
- Some worlds have multiple portals (the Grand Hall has portals on BOTH sides of the staircase)
- Walking into a portal transitions you to the next world

**The Red Ball (Frame ~20):**
- A solid red sphere is visible bouncing through the solarpunk building atrium
- This is a Three.js mesh (standard `SphereGeometry` + `MeshStandardMaterial`) existing alongside the splat world
- It interacts with the collider mesh for physics bouncing

**Yes, these ARE Gaussian splats.** You can see the characteristic soft/fuzzy edges and slight banding artifacts at world boundaries. The UI shows Marble/Spark controls (v1 Settings, AI Audio, Show Pointer, Exit World).

### How Portals Are Implemented

Portals in a splat world are **NOT** part of the splat data. They are standard **Three.js meshes** placed at specific positions within the scene. Here's the architecture:

```javascript
// Portal = a Three.js plane with a glowing shader material
class Portal {
  constructor(position, rotation, targetWorldUrl, targetSpawnPoint) {
    // The visible portal: a plane with animated energy shader
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 3),  // ~2m wide, 3m tall
      new THREE.ShaderMaterial({
        // Animated glow/energy field shader
        uniforms: {
          time: { value: 0 },
          color: { value: new THREE.Color(0x4444ff) }
        },
        vertexShader: `...`,
        fragmentShader: `...`,  // Noise-based energy field
        transparent: true,
        side: THREE.DoubleSide
      })
    );
    this.mesh.position.copy(position);
    this.mesh.rotation.copy(rotation);

    // Invisible trigger volume for collision detection
    this.trigger = new THREE.Box3().setFromCenterAndSize(
      position, new THREE.Vector3(2, 3, 1)
    );

    this.targetWorldUrl = targetWorldUrl;
    this.targetSpawnPoint = targetSpawnPoint;
  }

  update(time) {
    this.mesh.material.uniforms.time.value = time;
  }

  checkPlayerCollision(playerPosition) {
    return this.trigger.containsPoint(playerPosition);
  }
}
```

### Portal Transition Logic

```javascript
// Pseudocode for world switching
const worlds = {
  forest: { url: "./forest.rad", collider: "./forest-collider.glb", portals: [...] },
  medieval: { url: "./medieval.rad", collider: "./medieval-collider.glb", portals: [...] },
  cyberpunk: { url: "./cyberpunk.rad", collider: "./cyberpunk-collider.glb", portals: [...] },
  // ...
};

let currentWorld = null;
let preloadedWorlds = new Map(); // Cache loaded worlds

async function switchWorld(worldKey, spawnPoint) {
  // 1. Fade to black (or portal flash effect)
  await fadeOut();

  // 2. Remove current world from scene
  if (currentWorld) {
    scene.remove(currentWorld.splatMesh);
    // Don't dispose — keep in cache for fast return
  }

  // 3. Load or retrieve cached world
  if (!preloadedWorlds.has(worldKey)) {
    const config = worlds[worldKey];
    const splatMesh = new SplatMesh({ url: config.url, lod: true, paged: true });
    const collider = await loadGLB(config.collider);
    preloadedWorlds.set(worldKey, { splatMesh, collider, config });
  }

  // 4. Add new world to scene
  currentWorld = preloadedWorlds.get(worldKey);
  scene.add(currentWorld.splatMesh);

  // 5. Update physics world with new collider mesh
  updatePhysicsColliders(currentWorld.collider);

  // 6. Place portals for this world
  placePortals(currentWorld.config.portals);

  // 7. Teleport player to spawn point
  player.position.copy(spawnPoint);

  // 8. Fade back in
  await fadeIn();
}

// In animation loop
function animate() {
  // Check portal proximity
  for (const portal of currentPortals) {
    if (portal.checkPlayerCollision(player.position)) {
      switchWorld(portal.targetWorldKey, portal.targetSpawnPoint);
    }
  }
}
```

### Preloading Strategy

For smooth transitions, preload adjacent worlds:

```javascript
// When player is within 20m of a portal, start preloading its target
for (const portal of currentPortals) {
  const dist = player.position.distanceTo(portal.mesh.position);
  if (dist < 20 && !preloadedWorlds.has(portal.targetWorldKey)) {
    // Start loading in background (won't render until added to scene)
    const splatMesh = new SplatMesh({ url: worlds[portal.targetWorldKey].url, lod: true, paged: true });
    preloadedWorlds.set(portal.targetWorldKey, { splatMesh, ... });
  }
}
```

---

## 7. COLLIDER MESHES & PHYSICS

### The Problem

Gaussian splats are visual only — they have no physical surface. A player would fall through the "floor" and walk through "walls." You need invisible collision geometry.

### Marble's Collider Mesh Export

Marble exports a simplified `.glb` mesh optimized for physics:
- Typically 3-4 MB
- Simplified geometry (not detailed enough for visual use)
- Perfect for Rapier/Cannon physics bodies

### For Large Composed Scenes

For large stitched worlds, experimental collider mesh generation is available:
- Tool: https://github.com/61cygni/protoverse/blob/main/tools/splat2mesh.html
- Web-based: loads .spz/.ply/.splat, uses **marching cubes** algorithm to generate mesh
- Includes mesh simplification (meshoptimizer WASM)
- Exports as GLB

### Loading Colliders with Rapier

```javascript
import RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Initialize Rapier
await RAPIER.init();
const physicsWorld = new RAPIER.World({ x: 0, y: -9.81, z: 0 });

// Load collider mesh
const loader = new GLTFLoader();
const gltf = await loader.loadAsync('./forest-collider.glb');
const colliderMesh = gltf.scene.children[0];

// Create trimesh collider from GLB geometry
const vertices = colliderMesh.geometry.attributes.position.array;
const indices = colliderMesh.geometry.index.array;

const colliderDesc = RAPIER.ColliderDesc.trimesh(
  new Float32Array(vertices),
  new Uint32Array(indices)
);
physicsWorld.createCollider(colliderDesc);
```

---

## 8. PROJECTILE/SHOOTING PHYSICS SOLUTIONS

### Why Spectre Keep's Approach Was Difficult

Hand-rolling projectile physics (ball size, velocity, bounce restitution, collision response) requires tuning many interdependent parameters. The common issues:
- Ball too small = passes through thin walls (tunneling)
- Ball too big = gets stuck in corners
- Bounce too elastic = infinite bouncing
- No CCD (Continuous Collision Detection) = fast balls skip through geometry

### Recommended Solution: Rapier + Three.js

**Rapier** (https://rapier.rs/) is the best choice because:
1. It's already used by the Spark ecosystem (see spark-physics demo)
2. Built in Rust, compiled to WASM — extremely fast
3. Has built-in CCD (solves the "ball goes through wall" problem)
4. Configurable restitution (bounciness), friction, and mass
5. Both JavaScript and React Three Fiber bindings exist

### Best Open-Source Repos for Shooting Physics

**Tier 1 — Start Here:**

| Repo | Stars | Why It's Useful |
|------|-------|-----------------|
| [three-fps](https://github.com/mohsenheydari/three-fps) | 217 | Complete FPS example with ammo.js physics, 71 forks |
| [spark-physics](https://github.com/bmild/spark-physics) | — | Official Spark + Rapier + Three.js physics demo (tavern scene with shooting!) |
| [gaussian-splat-character-controller](https://github.com/icurtis1/gaussian-splat-character-controller) | — | FPS controller in a splat scene with Rapier colliders |

**Tier 2 — Physics Reference:**

| Repo | Stars | Why It's Useful |
|------|-------|-----------------|
| [3D-shooter-game](https://github.com/Bilovodskyi/3D-shooter-game) | 6 | FPS with React Three Fiber + @react-three/rapier |
| [react-three-basketball](https://github.com/benjaminmiles/react-three-basketball) | 11 | Ball throwing with proper bounce physics |
| [Billiards](https://github.com/elijah-atkins/Billiards) | 18 | Ball collision and bounce tuning with cannon-es |
| [enable3d](https://github.com/enable3d/enable3d) | 1154 | Full 3D framework with built-in physics |

**Tier 3 — Additional Reference:**

| Repo | Stars | Why It's Useful |
|------|-------|-----------------|
| [r3fps](https://github.com/tcannon686/r3fps) | 11 | FPS engine in React Three Fiber |
| [use-cannon](https://github.com/pmndrs/use-cannon) | 2937 | Physics hooks for R3F (alternative to Rapier) |
| [marble-mouse](https://github.com/rameshvarun/marble-mouse) | 15 | Ball physics + collision (Super Monkey Ball style) |

### Proper Projectile Implementation with Rapier

```javascript
import RAPIER from '@dimforge/rapier3d-compat';

// Create projectile
function shootBall(camera, physicsWorld, scene) {
  // 1. Visual: Three.js sphere
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 16, 16),  // 15cm radius — tune this!
    new THREE.MeshStandardMaterial({ color: 0xff0000 })
  );
  scene.add(ballMesh);

  // 2. Physics: Rapier rigid body
  const rigidBodyDesc = RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(camera.position.x, camera.position.y, camera.position.z)
    .setCcdEnabled(true);  // CRITICAL: Prevents tunneling through thin walls
  const rigidBody = physicsWorld.createRigidBody(rigidBodyDesc);

  // 3. Collider: sphere matching visual size
  const colliderDesc = RAPIER.ColliderDesc.ball(0.15)
    .setRestitution(0.6)      // Bounciness: 0 = dead stop, 1 = perfect bounce
    .setFriction(0.3)         // Surface friction
    .setDensity(2.0);         // Mass = density × volume
  physicsWorld.createCollider(colliderDesc, rigidBody);

  // 4. Launch: apply impulse in camera direction
  const direction = new THREE.Vector3();
  camera.getWorldDirection(direction);
  const speed = 20;  // Meters per second
  rigidBody.applyImpulse(
    { x: direction.x * speed, y: direction.y * speed, z: direction.z * speed },
    true
  );

  return { mesh: ballMesh, body: rigidBody };
}

// In animation loop: sync visual to physics
function updateProjectiles(projectiles) {
  for (const proj of projectiles) {
    const pos = proj.body.translation();
    proj.mesh.position.set(pos.x, pos.y, pos.z);
    const rot = proj.body.rotation();
    proj.mesh.quaternion.set(rot.x, rot.y, rot.z, rot.w);
  }
}
```

### Key Tuning Parameters

| Parameter | What It Does | Recommended Start |
|-----------|--------------|-------------------|
| Ball radius | Visual + collision size | 0.1 - 0.2m |
| Restitution | Bounciness (0-1) | 0.5 - 0.7 |
| Friction | Slide resistance | 0.2 - 0.5 |
| Density | Affects mass and momentum | 1.0 - 3.0 |
| CCD enabled | Prevents tunneling | **Always true** |
| Launch speed | Initial velocity | 15 - 25 m/s |

### The Key Insight for Your Spectre Keep Problem

The reason ball size and bouncing were hard to get right was likely because you were either:
1. Not using CCD (Continuous Collision Detection) — fast balls skip through walls
2. Using a physics library without proper restitution handling
3. Not matching the visual sphere size to the physics collider size

Rapier with CCD enabled solves all three. The `spark-physics` demo (the tavern scene) already demonstrates this exact pattern — Spark splats + Rapier physics + Three.js meshes for interactive objects.

---

## 9. YOUR 5-WORLD PORTAL PROJECT: ARCHITECTURE PLAN

### World Themes

Based on the video and your description:
1. **Forest** — Enchanted/ancient forest (like "GUILLS FOREST PATHWAY")
2. **Medieval** — Grand halls, cathedrals, castles (like "GRAND HALL WITH RED CARPET")
3. **Cyberpunk** — Neon-lit alleys, megacity interiors
4. **Steampunk Village** — Forest village with mechanical structures (like the video's steampunk world)
5. **Victorian Mansion** — Ornate interiors (like "LUXURIOUS GREEN VICTORIAN LIVING ROOM")

### World Generation Plan (in Marble)

For each world, generate 3-5 connected scenes using Compose:
1. Create individual Marble worlds with rich text prompts
2. Use Compose to stitch them into one large environment
3. Export: `.spz` splats → build to `.rad` with Spark CLI
4. Export: `.glb` collider mesh per world
5. Place portal positions using the Spark Editor viewer

### File Structure

```
project/
├── public/
│   └── worlds/
│       ├── forest/
│       │   ├── forest.rad          # LOD splat data
│       │   └── forest-collider.glb # Physics mesh
│       ├── medieval/
│       │   ├── medieval.rad
│       │   └── medieval-collider.glb
│       ├── cyberpunk/
│       │   ├── cyberpunk.rad
│       │   └── cyberpunk-collider.glb
│       ├── steampunk/
│       │   ├── steampunk.rad
│       │   └── steampunk-collider.glb
│       └── victorian/
│           ├── victorian.rad
│           └── victorian-collider.glb
├── src/
│   ├── main.js                # Entry point
│   ├── WorldManager.js        # Loads/switches worlds
│   ├── PortalSystem.js        # Portal placement, detection, effects
│   ├── PhysicsManager.js      # Rapier world, colliders, projectiles
│   ├── PlayerController.js    # FPS movement (Spark controls or custom)
│   ├── ShootingSystem.js      # Projectile creation, physics sync
│   └── shaders/
│       └── portal.glsl        # Portal glow shader
├── package.json
└── vite.config.js             # Vite bundler (recommended by Spark ecosystem)
```

### Portal Network Design

```
        ┌──────────┐
   ┌────┤  FOREST   ├────┐
   │    └──────────┘    │
   │                     │
┌──┴───────┐      ┌─────┴────┐
│ STEAMPUNK │      │ MEDIEVAL  │
└──┬───────┘      └─────┬────┘
   │                     │
   │    ┌──────────┐    │
   └────┤CYBERPUNK  ├────┘
        └────┬─────┘
             │
        ┌────┴─────┐
        │VICTORIAN  │
        └──────────┘
```

Each world has 2 portals connecting to adjacent worlds. Some could have 3 for hub worlds.

### Build System

Use **Vite** (recommended by Spark ecosystem):
```bash
npm create vite@latest portal-worlds -- --template vanilla
cd portal-worlds
npm install sparkjsdev/spark#v2.0.0-preview
npm install three @dimforge/rapier3d-compat
npm install --save-dev vite
```

**Important Vite note:** If using Webpack instead of Vite, you must disable `new URL()` syntax parsing (Spark uses URL imports for WASM workers).

### Performance Considerations

- **Only render 1 world at a time** — Remove others from scene
- **Preload adjacent worlds** when player approaches portal (within ~20m)
- **LOD budget: ~1.5M splats** for the active world (adjustable)
- **Dispose distant worlds** if memory is tight (but cache if possible)
- **Use `.rad` format** with `paged: true` for streaming
- **ExtSplats (32-byte)** if you see floating-point jitter in very large worlds

---

## 10. KEY REPOS & RESOURCES

### Official World Labs

| Resource | URL |
|----------|-----|
| Marble App | https://marble.worldlabs.ai |
| Marble Docs | https://docs.worldlabs.ai |
| API Platform | https://platform.worldlabs.ai |
| API Docs | https://docs.worldlabs.ai/api |
| YouTube Tutorials | https://www.youtube.com/@WorldLabsAI |
| API Examples (Node/Python) | https://github.com/worldlabsai/worldlabs-api-examples |
| Python Client | https://github.com/worldlabsai/worldlabs-api-python |

### Spark 2.0

| Resource | URL |
|----------|-----|
| Spark Docs | https://sparkjs.dev/2.0.0-preview/docs/ |
| Spark Examples | https://sparkjs.dev/examples/ |
| Spark GitHub | https://github.com/sparkjsdev/spark/tree/v2.0.0-preview |
| React + R3F Starter | https://github.com/sparkjsdev/spark-react-r3f |
| Spark Editor (drag-drop viewer) | https://storage.googleapis.com/forge-dev-public/asundqui/editor/test.html |

### Physics & Game Examples

| Resource | URL |
|----------|-----|
| Spark Physics Demo (tavern) | https://github.com/bmild/spark-physics |
| FPS Character Controller | https://github.com/icurtis1/gaussian-splat-character-controller |
| 3rd Person Controller | https://github.com/icurtis1/character-controller-sample-project |
| three-fps (complete FPS) | https://github.com/mohsenheydari/three-fps |
| Rapier Physics Engine | https://rapier.rs/ |

### Tooling

| Resource | URL |
|----------|-----|
| SPZ→PLY (Python) | https://github.com/worldlabsai/worldlabs-api-python/blob/main/examples/export_ply.py |
| SPZ→PLY (JavaScript) | https://github.com/arrival-space/spz-js |
| SPZ→PLY (C++) | https://github.com/nianticlabs/spz |
| Splat→Mesh (web tool) | https://github.com/61cygni/protoverse/blob/main/tools/splat2mesh.html |

---

## 11. API QUICK REFERENCE

### Generate World from Text

```javascript
// Node.js
const response = await fetch('https://api.worldlabs.ai/marble/v1/worlds:generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'WLT-Api-Key': process.env.WLT_API_KEY
  },
  body: JSON.stringify({
    model: 'Marble 0.1',  // or 'Marble 0.1-mini' for fast iteration
    text: 'A vast enchanted forest with ancient trees and bioluminescent mushrooms'
  })
});
const { operation_id } = await response.json();

// Poll until complete (~5 min for full model, 30-45s for mini)
let result;
while (true) {
  const poll = await fetch(`https://api.worldlabs.ai/marble/v1/operations/${operation_id}`, {
    headers: { 'WLT-Api-Key': process.env.WLT_API_KEY }
  });
  result = await poll.json();
  if (result.done) break;
  await new Promise(r => setTimeout(r, 5000));
}

// result includes: splat URLs (.spz), collider URL (.glb), panorama, thumbnail, viewer URL
```

### Generate from Image

```javascript
// Option 1: Public URL
body: JSON.stringify({
  model: 'Marble 0.1',
  images: [{ url: 'https://example.com/concept-art.png', azimuth: 0 }]
})

// Option 2: Local file upload (2-step)
// Step 1: Get signed upload URL
const prep = await fetch('https://api.worldlabs.ai/marble/v1/uploads:prepare', {
  method: 'POST',
  headers: { 'WLT-Api-Key': process.env.WLT_API_KEY, 'Content-Type': 'application/json' },
  body: JSON.stringify({ filename: 'concept.png', content_type: 'image/png' })
});
const { upload_url, file_id } = await prep.json();

// Step 2: Upload file to signed URL
await fetch(upload_url, { method: 'PUT', body: fileBuffer });

// Step 3: Generate with file_id
body: JSON.stringify({
  model: 'Marble 0.1',
  images: [{ file_id, azimuth: 0 }]
})
```

### Generate from Video

```javascript
body: JSON.stringify({
  model: 'Marble 0.1',
  video: { url: 'https://example.com/walkthrough.mp4' }  // or file_id from upload
})
```

---

## GLOSSARY

| Term | Definition |
|------|-----------|
| **Gaussian Splat** | Point-based 3D representation using millions of fuzzy colored blobs |
| **SplatMesh** | Spark's Three.js-compatible object for loading and displaying splats |
| **SparkRenderer** | Spark's rendering engine that augments Three.js to handle splats |
| **LOD** | Level of Detail — showing more detail nearby, less far away |
| **Foveation** | Rendering more detail where the camera looks, less in periphery |
| **Collider Mesh** | Invisible simplified geometry used for physics/collision detection |
| **Rapier** | Rust-based physics engine compiled to WASM for browser use |
| **CCD** | Continuous Collision Detection — prevents fast objects tunneling through walls |
| **Restitution** | Physics bounciness coefficient (0 = no bounce, 1 = perfect bounce) |
| **Compose** | Marble's tool for stitching multiple worlds into larger environments |
| **Chisel** | Marble's 3D blocking tool for controlling world layout |
| **.rad** | Streaming LOD splat format, best for massive scenes |
| **.spz** | Compressed splat format, best for standard web use |
| **R3F** | React Three Fiber — React bindings for Three.js |
| **Trimesh** | A physics collider shape made from a triangle mesh |
| **Vite** | Fast web bundler, recommended for Spark projects |
