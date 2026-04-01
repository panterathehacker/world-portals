import * as THREE from "three";
import { portalVertexShader, portalFragmentShader } from "./portalShader.js";
import { WORLD_CONFIG } from "./config.js";

const W = 0.7;  // portal width
const H = 1.4;  // portal height

class Portal {
  constructor({ position, rotation, targetWorld, targetSpawn, color }) {
    this.targetWorld = targetWorld;
    this.targetSpawn = targetSpawn;
    this._active = true;

    const portalColor = color instanceof THREE.Color ? color : new THREE.Color(color || 0x4444ff);

    // Center the portal at the given coordinate (bottom sits slightly in the floor, natural look)
    const meshPos = position.clone();

    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(W, H),
      new THREE.ShaderMaterial({
        uniforms: {
          uTime:  { value: 0 },
          uColor: { value: portalColor.clone() },
        },
        vertexShader: portalVertexShader,
        fragmentShader: portalFragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.mesh.renderOrder = 10;
    this.mesh.position.copy(meshPos);
    if (rotation) this.mesh.rotation.copy(rotation);

    // Point light at the portal center
    this.light = new THREE.PointLight(portalColor.getHex(), 3, 8);
    this.light.position.copy(meshPos);

    // Trigger box centered on the mesh
    this.triggerBox = new THREE.Box3().setFromCenterAndSize(
      meshPos.clone(),
      new THREE.Vector3(W + 0.4, H + 0.4, 1.2)
    );
  }

  update(time) {
    this.mesh.material.uniforms.uTime.value = time;
  }

  checkPlayerCollision(playerPosition) {
    if (!this._active) return false;
    return this.triggerBox.containsPoint(playerPosition);
  }

  addToScene(scene) {
    scene.add(this.mesh);
    scene.add(this.light);
  }

  removeFromScene(scene) {
    scene.remove(this.mesh);
    scene.remove(this.light);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export class PortalSystem {
  constructor(scene) {
    this.scene = scene;
    this.portals = [];
    this._cooldown = false;
  }

  setupPortals(worldKey) {
    this.clearPortals();
    const config = WORLD_CONFIG[worldKey];
    if (!config) return;
    for (const cfg of config.portals) {
      const portal = new Portal(cfg);
      portal.addToScene(this.scene);
      this.portals.push(portal);
    }
  }

  clearPortals() {
    for (const portal of this.portals) {
      portal.removeFromScene(this.scene);
      portal.dispose();
    }
    this.portals = [];
    this._cooldown = false;
  }

  update(time) {
    for (const portal of this.portals) portal.update(time);
  }

  checkCollisions(playerPosition) {
    if (this._cooldown) return null;
    for (const portal of this.portals) {
      if (portal.checkPlayerCollision(playerPosition)) {
        this._cooldown = true;
        setTimeout(() => { this._cooldown = false; }, 2000);
        return portal;
      }
    }
    return null;
  }
}
