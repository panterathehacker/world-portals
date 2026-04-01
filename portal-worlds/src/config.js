import * as THREE from "three";

const COLORS = {
  forest:    new THREE.Color(0x00ff88),
  medieval:  new THREE.Color(0xffaa00),
  cyberpunk: new THREE.Color(0x00ccff),
  steampunk: new THREE.Color(0xff6600),
  victorian: new THREE.Color(0xcc44ff),
};

export const WORLD_CONFIG = {
  forest: {
    name: "Enchanted Forest",
    splatUrl: "./worlds/forest/forest.spz",
    colliderUrl: "./worlds/forest/forest-collider.glb",
    spawnPoint: { x: 4.56,  y: 0.27,  z: 0.68,  yaw:  Math.PI / 2 },      // 90° left
    color: COLORS.forest,
    portals: [
      {
        position:    new THREE.Vector3(-6.78, 0.27, -0.08),
        rotation:    new THREE.Euler(0, Math.PI / 2, 0),
        targetWorld: "steampunk",
        targetSpawn: { x: 1.96, y: -0.14, z: -2.17, yaw: Math.PI / 2 },   // 90° left
        color: COLORS.steampunk,
      },
    ],
  },

  steampunk: {
    name: "Steampunk Workshop",
    splatUrl: "./worlds/steampunk/steampunk.spz",
    colliderUrl: "./worlds/steampunk/steampunk-collider.glb",
    spawnPoint: { x: 1.96,  y: -0.14, z: -2.17, yaw:  Math.PI / 2 },      // 90° left
    color: COLORS.steampunk,
    portals: [
      {
        position:    new THREE.Vector3(-1.70, -0.14, 0.51),
        rotation:    new THREE.Euler(0, Math.PI / 2 + Math.PI / 4, 0),     // +45° from base
        targetWorld: "victorian",
        targetSpawn: { x: -0.12, y: -0.07, z: -0.96, yaw: Math.PI / 2 }, // 90° left
        color: COLORS.victorian,
      },
    ],
  },

  victorian: {
    name: "Victorian Parlor",
    splatUrl: "./worlds/victorian/victorian.spz",
    colliderUrl: "./worlds/victorian/victorian-collider.glb",
    spawnPoint: { x: -0.12, y: -0.07, z: -0.96, yaw:  Math.PI / 2 },      // 90° left
    color: COLORS.victorian,
    portals: [
      {
        position:    new THREE.Vector3(-0.14, -0.07, 5.02),
        rotation:    new THREE.Euler(0, Math.PI / 2 + Math.PI / 2, 0),     // +90° from base
        targetWorld: "cyberpunk",
        targetSpawn: { x: 1.49, y: 0.22, z: -4.10, yaw: -Math.PI / 4 },  // 45° right
        color: COLORS.cyberpunk,
      },
    ],
  },

  cyberpunk: {
    name: "Cyberpunk City",
    splatUrl: "./worlds/cyberpunk/cyberpunk.spz",
    colliderUrl: "./worlds/cyberpunk/cyberpunk-collider.glb",
    spawnPoint: { x: 1.49,  y: 0.22,  z: -4.10, yaw: -Math.PI / 4 },      // 45° right
    color: COLORS.cyberpunk,
    portals: [
      {
        position:    new THREE.Vector3(8.66, 0.22, 6.79),
        rotation:    new THREE.Euler(0, Math.PI / 2, 0),
        targetWorld: "medieval",
        targetSpawn: { x: 1.57, y: -0.12, z: 2.94, yaw: Math.PI / 4 },   // 45° left
        color: COLORS.medieval,
      },
    ],
  },

  medieval: {
    name: "Medieval Church",
    splatUrl: "./worlds/medieval/medieval.spz",
    colliderUrl: "./worlds/medieval/medieval-collider.glb",
    spawnPoint: { x: 1.57,  y: -0.12, z: 2.94,  yaw:  Math.PI / 4 },      // 45° left
    color: COLORS.medieval,
    portals: [
      {
        position:    new THREE.Vector3(-0.15, 0.22, -5.83),
        rotation:    new THREE.Euler(0, Math.PI / 2 + Math.PI / 2, 0),     // +90° from base
        targetWorld: "forest",
        targetSpawn: { x: 4.56, y: 0.27, z: 0.68, yaw: Math.PI / 2 },    // 90° left
        color: COLORS.forest,
      },
    ],
  },
};
