import * as THREE from 'three';

/**
 * Lighting & Environment Mood Manager
 */
export class LightingManager {
  static PRESETS = [
    {
      name: 'Warm Library',
      bg: 0x111319,
      fog: 0x111319,
      hemiSky: 0xffe8cc,
      hemiGround: 0x261d17,
      hemiInt: 0.75,
      keyColor: 0xfff3de,
      keyInt: 2.3,
      rimColor: 0x8fb6ff,
      rimInt: 0.7,
      deskColor: 0x2a1f19
    },
    {
      name: 'Bright Studio',
      bg: 0x1e2430,
      fog: 0x1e2430,
      hemiSky: 0xffffff,
      hemiGround: 0x4b5363,
      hemiInt: 1.05,
      keyColor: 0xffffff,
      keyInt: 2.4,
      rimColor: 0xdce8ff,
      rimInt: 0.9,
      deskColor: 0x353b47
    },
    {
      name: 'Midnight Desk',
      bg: 0x090b10,
      fog: 0x090b10,
      hemiSky: 0x9cb4e8,
      hemiGround: 0x141620,
      hemiInt: 0.55,
      keyColor: 0xffd59e,
      keyInt: 2.6,
      rimColor: 0x6282ff,
      rimInt: 1.1,
      deskColor: 0x181b24
    },
    {
      name: 'Minimal White Studio',
      bg: 0x2b2e38,
      fog: 0x2b2e38,
      hemiSky: 0xffffff,
      hemiGround: 0x6e7482,
      hemiInt: 1.2,
      keyColor: 0xffffff,
      keyInt: 2.2,
      rimColor: 0xb5c5e6,
      rimInt: 0.8,
      deskColor: 0x424754
    },
    {
      name: 'Vintage Reading Room',
      bg: 0x16120e,
      fog: 0x16120e,
      hemiSky: 0xfde4b8,
      hemiGround: 0x321e14,
      hemiInt: 0.82,
      keyColor: 0xffe0b5,
      keyInt: 2.5,
      rimColor: 0xde9b62,
      rimInt: 0.75,
      deskColor: 0x2f1d14
    }
  ];

  constructor(scene) {
    this.scene = scene;
    this.currentPresetIndex = 0;

    const p = LightingManager.PRESETS[0];

    // Background & Fog
    this.scene.background = new THREE.Color(p.bg);
    this.scene.fog = new THREE.FogExp2(p.fog, 0.042);

    // Hemisphere Light
    this.hemiLight = new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemiInt);
    this.scene.add(this.hemiLight);

    // Key Directional Light (Soft PCF shadows)
    this.keyLight = new THREE.DirectionalLight(p.keyColor, p.keyInt);
    this.keyLight.position.set(3.8, 8.5, 4.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 24;
    this.keyLight.shadow.camera.left = -5.8;
    this.keyLight.shadow.camera.right = 5.8;
    this.keyLight.shadow.camera.top = 5.8;
    this.keyLight.shadow.camera.bottom = -5.8;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    // Rim Light (Specularity & page contours)
    this.rimLight = new THREE.DirectionalLight(p.rimColor, p.rimInt);
    this.rimLight.position.set(-5.0, 4.0, -4.5);
    this.scene.add(this.rimLight);

    // Atmospheric Floating Dust Particles
    this.initDustParticles();
  }

  initDustParticles() {
    const particleCount = 100;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = 0.4 + Math.random() * 5.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xf4dca8,
      size: 0.032,
      transparent: true,
      opacity: 0.35,
      depthWrite: false
    });

    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  applyPreset(index) {
    this.currentPresetIndex = (index + LightingManager.PRESETS.length) % LightingManager.PRESETS.length;
    const p = LightingManager.PRESETS[this.currentPresetIndex];

    this.scene.background.setHex(p.bg);
    this.scene.fog.color.setHex(p.fog);

    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiInt;

    this.keyLight.color.setHex(p.keyColor);
    this.keyLight.intensity = p.keyInt;

    this.rimLight.color.setHex(p.rimColor);
    this.rimLight.intensity = p.rimInt;

    return p;
  }

  nextPreset() {
    return this.applyPreset(this.currentPresetIndex + 1);
  }

  update(elapsed) {
    if (this.dustPoints) {
      this.dustPoints.rotation.y = elapsed * 0.024;
      this.dustPoints.position.y = Math.sin(elapsed * 0.38) * 0.08;
    }
  }

  getCurrentPreset() {
    return LightingManager.PRESETS[this.currentPresetIndex];
  }
}

