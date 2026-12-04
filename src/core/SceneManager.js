import * as THREE from 'three';
import { RendererManager } from './Renderer.js';
import { CameraManager } from './CameraManager.js';
import { LightingManager } from './LightingManager.js';
import { BookMaterials } from '../book/BookMaterials.js';

/**
 * Master Scene Manager for the 3D Studio Environment
 */
export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();

    this.rendererManager = new RendererManager(this.container);
    this.cameraManager = new CameraManager(this.rendererManager.getDomElement());
    this.lightingManager = new LightingManager(this.scene);

    this.deskMat = null;
    this.deskMesh = null;
    this.initDesk();

    this.clock = new THREE.Clock();
    this.book = null;

    this.isRunning = false;
    this.onTickCallbacks = [];

    window.addEventListener('resize', () => this.onResize());
  }

  initDesk() {
    const currentTheme = this.lightingManager.getCurrentPreset();
    this.deskMat = new THREE.MeshStandardMaterial({
      map: BookMaterials.createDeskTexture(),
      color: new THREE.Color(currentTheme.deskColor),
      roughness: 0.72,
      metalness: 0.08
    });

    this.deskMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 0.4, 64),
      this.deskMat
    );
    this.deskMesh.position.y = -0.21;
    this.deskMesh.receiveShadow = true;
    this.scene.add(this.deskMesh);
  }

  setDeskColor(hexColor) {
    if (this.deskMat) {
      this.deskMat.color.setHex(hexColor);
    }
  }

  setBook(bookInstance) {
    this.book = bookInstance;
  }

  onResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.cameraManager.resize(width, height);
    this.rendererManager.resize(width, height);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.animate();
  }

  animate() {
    if (!this.isRunning) return;
    requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    if (this.book) {
      this.book.update(dt);
    }

    this.cameraManager.update(dt);
    this.lightingManager.update(elapsed);

    for (const cb of this.onTickCallbacks) {
      cb(dt, elapsed);
    }

    this.rendererManager.render(this.scene, this.cameraManager.getCamera());
  }

  registerTick(callback) {
    this.onTickCallbacks.push(callback);
  }

  getScene() {
    return this.scene;
  }

  getCameraManager() {
    return this.cameraManager;
  }

  getLightingManager() {
    return this.lightingManager;
  }

  getRendererManager() {
    return this.rendererManager;
  }
}

