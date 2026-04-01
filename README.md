# Portal Worlds

A 3D Gaussian Splat experience built with [Three.js](https://threejs.org/) and [Spark](https://github.com/sparkjsdev/spark), where you walk through interconnected worlds — each generated with the [World Labs Marble API](https://worldlabs.ai).

## What it is

Five AI-generated 3D environments (forest, steampunk, cyberpunk, Victorian, medieval) linked together by walk-through portals. Built with physics-based collision, post-processing, and real-time portal rendering.

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- A [World Labs API key](https://worldlabs.ai) (to generate new worlds)

## Setup

```bash
cd portal-worlds
npm install
```

Set your API key:

```bash
export WLT_API_KEY=your_key_here
```

## Generate worlds

The `public/worlds/` assets are not included in the repo (they're large binary files). Generate and download them:

```bash
# Generate all 5 worlds via the Marble API (~5 min, uses Marble 0.1-plus)
node scripts/generate-worlds.js

# Or faster/cheaper with the mini model:
node scripts/generate-worlds.js --mini

# Generate a single world:
node scripts/generate-worlds.js --world forest

# Download the .spz and .glb files locally:
node scripts/download-assets.js
```

## Run

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## Generate a world from your own text prompt

```bash
python generate-world-from-text.py "a misty mountain temple at sunrise"

# Higher quality (slower):
python generate-world-from-text.py "a misty mountain temple at sunrise" --plus
```

This prints the world ID and asset URLs. You can then add the world to `src/config.js` and download its assets.

## Project structure

```
portal-worlds/
  src/           # Three.js app source
  scripts/       # World generation and asset download scripts
  public/worlds/ # Downloaded .spz and .glb files (gitignored)
generate-world-from-text.py  # Standalone CLI for ad-hoc world generation
```
