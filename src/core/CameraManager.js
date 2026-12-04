import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Camera & Controls Manager with Smooth Transitions, Zoom & Fixed Angle Reading Pan
 */
export class CameraManager {
  constructor(rendererDomElement) {
    this.domElement = rendererDomElement;

    this.camera = new THREE.PerspectiveCamera(
      38,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );

    this.defaultPos = new THREE.Vector3(0, 4.4, 6.4);
    this.defaultTarget = new THREE.Vector3(0, 0.25, 0);

    this.camera.position.copy(this.defaultPos);

    this.controls = new OrbitControls(this.camera, this.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 14;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.target.copy(this.defaultTarget);
    this.controls.screenSpacePanning = true;

    this.camLerpTarget = null;
    this.onZoomChangeCallback = null;
    this.lastZoomPct = 100;
    this.isAngleLocked = false;
  }

  resetView() {
    this.camLerpTarget = {
      pos: this.defaultPos.clone(),
      target: this.defaultTarget.clone()
    };
  }

  topDownReadingView() {
    this.camLerpTarget = {
      pos: new THREE.Vector3(0, 5.0, 3.2),
      target: new THREE.Vector3(0, 0.2, 0)
    };
  }

  setAngleLock(locked) {
    this.isAngleLocked = locked;
    if (locked) {
      // Transition smoothly into straight, comfortable reading view
      this.topDownReadingView();
      this.controls.enableRotate = false;
      this.controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      if (this.controls.touches) {
        this.controls.touches.ONE = THREE.TOUCH.PAN;
      }
    } else {
      this.controls.enableRotate = true;
      this.controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      if (this.controls.touches) {
        this.controls.touches.ONE = THREE.TOUCH.ROTATE;
      }
    }
    return this.isAngleLocked;
  }

  toggleAngleLock() {
    return this.setAngleLock(!this.isAngleLocked);
  }

  moveVertical(screenDeltaY) {
    // Screen-space vertical shift (moves camera and target in lockstep)
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
    const shift = up.multiplyScalar(screenDeltaY);
    this.camera.position.add(shift);
    this.controls.target.add(shift);
  }

  moveUp(amount = 0.45) {
    this.moveVertical(amount);
  }

  moveDown(amount = 0.45) {
    this.moveVertical(-amount);
  }

  zoomIn(factor = 0.8) {
    const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target);
    const currentDist = dir.length();
    const newDist = Math.max(this.controls.minDistance, currentDist * factor);
    dir.setLength(newDist);
    this.camLerpTarget = {
      pos: new THREE.Vector3().addVectors(this.controls.target, dir),
      target: this.controls.target.clone()
    };
  }

  zoomOut(factor = 1.25) {
    const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target);
    const currentDist = dir.length();
    const newDist = Math.min(this.controls.maxDistance, currentDist * factor);
    dir.setLength(newDist);
    this.camLerpTarget = {
      pos: new THREE.Vector3().addVectors(this.controls.target, dir),
      target: this.controls.target.clone()
    };
  }

  getZoomPercent() {
    const defaultDist = this.defaultPos.distanceTo(this.defaultTarget);
    const currentDist = this.camera.position.distanceTo(this.controls.target);
    if (currentDist <= 0.001) return 100;
    return Math.round((defaultDist / currentDist) * 100);
  }

  cancelTransition() {
    this.camLerpTarget = null;
  }

  resize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    if (this.camLerpTarget) {
      this.camera.position.lerp(this.camLerpTarget.pos, Math.min(1, dt * 5));
      this.controls.target.lerp(this.camLerpTarget.target, Math.min(1, dt * 5));
      if (this.camera.position.distanceTo(this.camLerpTarget.pos) < 0.02) {
        this.camLerpTarget = null;
      }
    }

    this.controls.update();

    const currentZoom = this.getZoomPercent();
    if (Math.abs(currentZoom - this.lastZoomPct) >= 1) {
      this.lastZoomPct = currentZoom;
      if (this.onZoomChangeCallback) {
        this.onZoomChangeCallback(currentZoom);
      }
    }
  }

  getCamera() {
    return this.camera;
  }

  getControls() {
    return this.controls;
  }
}
