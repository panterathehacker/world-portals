import { SplatMesh } from "@sparkjsdev/spark";
import { WORLD_CONFIG } from "./config.js";

export class WorldManager {
  constructor(scene, physicsManager, portalSystem, uiManager) {
    this.scene = scene;
    this.physics = physicsManager;
    this.portals = portalSystem;
    this.ui = uiManager;
    this.cache = new Map(); // worldKey -> { splatMesh }
    this.currentKey = null;
    this.isTransitioning = false;
  }

  async loadWorld(key) {
    if (this.cache.has(key)) return this.cache.get(key);

    const config = WORLD_CONFIG[key];
    if (!config) throw new Error(`Unknown world: ${key}`);

    const splatMesh = new SplatMesh({
      url: config.splatUrl,
      lod: true,
      onProgress: (p) => {
        if (this.ui) this.ui.setLoadingProgress(p);
        console.log(`Loading ${config.name}: ${(p * 100).toFixed(0)}%`);
      },
      onLoad: () => {
        console.log(`${config.name} splat loaded`);
      },
    });

    // Marble splats use Y-down convention; flip to match Three.js Y-up
    splatMesh.rotation.x = Math.PI;

    const worldData = { splatMesh, config };
    this.cache.set(key, worldData);

    // Wait for splat to be ready before returning
    await splatMesh.initialized;
    return worldData;
  }

  async switchWorld(targetKey, spawnPoint) {
    if (this.isTransitioning) return null;
    this.isTransitioning = true;

    const config = WORLD_CONFIG[targetKey];
    if (!config) {
      this.isTransitioning = false;
      return null;
    }

    // Show loading UI
    if (this.ui) {
      this.ui.showLoading(config.name);
      await this.ui.fadeOut();
    }

    // Remove current world from scene
    if (this.currentKey) {
      const current = this.cache.get(this.currentKey);
      if (current) this.scene.remove(current.splatMesh);
      this.portals.clearPortals();
    }

    // Load (or retrieve cached) target world
    const world = await this.loadWorld(targetKey);
    this.scene.add(world.splatMesh);

    // Update physics colliders
    await this.physics.setColliderMesh(config.colliderUrl);

    // Place portals
    this.portals.setupPortals(targetKey);

    this.currentKey = targetKey;
    this.isTransitioning = false;

    // Update HUD
    if (this.ui) {
      this.ui.setWorldName(config.name);
      this.ui.hideLoading();
      await this.ui.fadeIn();
    }

    return spawnPoint || config.spawnPoint;
  }

  // Start preloading adjacent worlds in the background
  preloadAdjacent() {
    if (!this.currentKey) return;
    const config = WORLD_CONFIG[this.currentKey];
    for (const portal of config.portals) {
      const key = portal.targetWorld;
      if (!this.cache.has(key)) {
        this.loadWorld(key).catch((e) => console.warn(`Preload ${key} failed:`, e));
      }
    }
  }
}
