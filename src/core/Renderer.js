import * as THREE from 'three';

/**
 * Three.js WebGLRenderer Manager with ACES Tone Mapping & PCF Soft Shadows
 */
export class RendererManager {
  constructor(container) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });

    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // Shadow mapping
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // ACES Filmic Tone Mapping for rich paper & leather contrasts
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.container.appendChild(this.renderer.domElement);
  }

  resize(width, height) {
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  getDomElement() {
    return this.renderer.domElement;
  }

  getThreeRenderer() {
    return this.renderer;
  }

  render(scene, camera) {
    this.renderer.render(scene, camera);
  }

  dispose() {
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}

