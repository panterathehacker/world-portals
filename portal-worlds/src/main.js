import * as THREE from "three";
import { SparkRenderer } from "@sparkjsdev/spark";
import { WorldManager } from "./WorldManager.js";
import { PhysicsManager } from "./PhysicsManager.js";
import { PortalSystem } from "./PortalSystem.js";
import { PlayerController } from "./PlayerController.js";
import { ShootingSystem } from "./ShootingSystem.js";
import { UIManager } from "./UIManager.js";
import { WORLD_CONFIG } from "./config.js";

async function main() {
  // ── Three.js Setup ──────────────────────────────────────────────
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);

  // ── Spark Setup (REQUIRED for splat rendering) ──────────────────
  // SparkRenderer is a THREE.Mesh that must be added to the scene.
  // autoUpdate:true (default) hooks into Three.js's onBeforeRender.
  const spark = new SparkRenderer({
    renderer,
    enableLod: true,
    lodSplatCount: 2500000,   // 2.5M splat budget for recording quality
    outsideFoveate: 1.0,      // Full quality everywhere (1.0 = no reduction)
    behindFoveate: 0.2,       // Keep default behind-camera budget
    autoUpdate: true,
  });
  scene.add(spark);

  // ── Lighting (for non-splat objects: portals, projectile balls) ─
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
  dirLight.position.set(5, 10, 5);
  scene.add(dirLight);
  const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x362d1b, 0.4);
  scene.add(hemiLight);

  // ── Systems ─────────────────────────────────────────────────────
  const ui = new UIManager();

  const physics = new PhysicsManager();
  await physics.init();

  const portals = new PortalSystem(scene);
  const worlds = new WorldManager(scene, physics, portals, ui);
  const player = new PlayerController(camera, renderer.domElement);
  const shooting = new ShootingSystem(scene, physics.world);

  // ── Shoot on left-click ─────────────────────────────────────────
  renderer.domElement.addEventListener("mousedown", (e) => {
    if (e.button === 0 && player.isLocked) {
      shooting.shoot(camera);
    }
  });

  // ── Resize handler ───────────────────────────────────────────────
  window.addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  // ── Load first world (Enchanted Forest) ──────────────────────────
  ui.showLoading("Enchanted Forest");
  const spawn = await worlds.switchWorld("forest");
  player.teleport(spawn);

  // Preload adjacent worlds 3 seconds after start
  setTimeout(() => worlds.preloadAdjacent(), 3000);

  // ── Animation Loop ───────────────────────────────────────────────
  let lastTime = 0;
  let transitioning = false;

  function animate(time) {
    requestAnimationFrame(animate);
    const dt = Math.min((time - lastTime) / 1000, 0.05); // cap at 50ms
    lastTime = time;

    player.update(dt);
    ui.updateCoords(player.position.x, player.position.y, player.position.z);
    physics.step(dt);
    shooting.update();
    portals.update(time / 1000);

    // Proximity preload: start loading next world when player approaches portal
    if (worlds.currentKey && !transitioning) {
      for (const portal of portals.portals) {
        const dist = player.position.distanceTo(portal.mesh.position);
        if (dist < 15 && !worlds.cache.has(portal.targetWorld)) {
          worlds.loadWorld(portal.targetWorld).catch(() => {});
        }
      }
    }

    // Check portal collisions
    if (!transitioning && player.isLocked) {
      const hitPortal = portals.checkCollisions(player.position);
      if (hitPortal) {
        transitioning = true;
        shooting.clearAll();
        worlds.switchWorld(hitPortal.targetWorld, hitPortal.targetSpawn)
          .then((newSpawn) => {
            if (newSpawn) player.teleport(newSpawn);
            worlds.preloadAdjacent();
            transitioning = false;
          })
          .catch((e) => {
            console.error("World switch failed:", e);
            transitioning = false;
          });
      }
    }

    renderer.render(scene, camera);
  }

  animate(0);
  console.log("Portal Worlds initialized");
}

main().catch((e) => {
  console.error("Fatal error:", e);
  document.body.innerHTML = `<div style="color:white;padding:40px;font:16px monospace;background:#111;min-height:100vh">
    <h2>Portal Worlds — Fatal Error</h2><pre>${e.stack || e.message}</pre>
  </div>`;
});
