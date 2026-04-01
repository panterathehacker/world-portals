import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";

export class ShootingSystem {
  static BALL_RADIUS = 0.035;
  static RESTITUTION = 0.25;
  static FRICTION = 0.9;
  static DENSITY = 1.5;
  static LAUNCH_SPEED = 5;
  static LIFETIME = 10000;
  static MAX_PROJECTILES = 20;

  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.projectiles = [];

    // Shared geometry/material for all projectiles
    this.ballGeometry = new THREE.SphereGeometry(ShootingSystem.BALL_RADIUS, 12, 12);
    this.ballMaterial = new THREE.MeshStandardMaterial({
      color: 0xff3333,
      roughness: 0.3,
      metalness: 0.7,
      emissive: new THREE.Color(0xff1111),
      emissiveIntensity: 0.3,
    });
  }

  shoot(camera) {
    // Remove oldest projectile if at limit
    if (this.projectiles.length >= ShootingSystem.MAX_PROJECTILES) {
      this._removeProjectile(0);
    }

    // 1. Visual mesh
    const mesh = new THREE.Mesh(this.ballGeometry, this.ballMaterial);
    mesh.castShadow = true;
    this.scene.add(mesh);

    // 2. Rapier rigid body — spawn 0.5m in front of camera to avoid self-collision
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const spawnOffset = dir.clone().multiplyScalar(0.5);
    const pos = camera.position.clone().add(spawnOffset);
    const rigidBodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(0.4)
      .setAngularDamping(0.6)
      .setCcdEnabled(true); // CRITICAL: prevents tunneling!
    const rigidBody = this.physicsWorld.createRigidBody(rigidBodyDesc);

    // 3. Sphere collider matching visual radius
    const colliderDesc = RAPIER.ColliderDesc.ball(ShootingSystem.BALL_RADIUS)
      .setRestitution(ShootingSystem.RESTITUTION)
      .setFriction(ShootingSystem.FRICTION)
      .setDensity(ShootingSystem.DENSITY);
    this.physicsWorld.createCollider(colliderDesc, rigidBody);

    // 4. Launch in camera facing direction
    const speed = ShootingSystem.LAUNCH_SPEED;
    rigidBody.applyImpulse({ x: dir.x * speed, y: dir.y * speed, z: dir.z * speed }, true);

    this.projectiles.push({ mesh, rigidBody, createdAt: performance.now() });
  }

  update() {
    const now = performance.now();
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];

      // Sync visual to physics
      const pos = proj.rigidBody.translation();
      proj.mesh.position.set(pos.x, pos.y, pos.z);
      const rot = proj.rigidBody.rotation();
      proj.mesh.quaternion.set(rot.x, rot.y, rot.z, rot.w);

      // Auto-cleanup after lifetime
      if (now - proj.createdAt > ShootingSystem.LIFETIME) {
        this._removeProjectile(i);
      }
    }
  }

  _removeProjectile(index) {
    const proj = this.projectiles[index];
    this.scene.remove(proj.mesh);
    this.physicsWorld.removeRigidBody(proj.rigidBody);
    this.projectiles.splice(index, 1);
  }

  clearAll() {
    while (this.projectiles.length > 0) {
      this._removeProjectile(0);
    }
  }

  dispose() {
    this.clearAll();
    this.ballGeometry.dispose();
    this.ballMaterial.dispose();
  }
}
