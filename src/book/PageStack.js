import * as THREE from 'three';

/**
 * Dynamic Page Stacks (Left & Right) with Realistic Layered Paper Edges
 */
export class PageStack {
  constructor(rootGroup, config = {}) {
    this.root = rootGroup;
    this.pageW = config.pageW || 2.45;
    this.pageH = config.pageH || 3.35;
    this.stackThick = config.stackThick || 0.24;
    this.coverThick = config.coverThick || 0.055;

    this.edgeTex = config.edgeTex;
    this.leftStackMesh = null;
    this.rightStackMesh = null;

    this.initStacks();
  }

  initStacks() {
    const edgeMat = new THREE.MeshStandardMaterial({
      map: this.edgeTex,
      roughness: 0.85,
      metalness: 0.05
    });

    const topPaperMat = new THREE.MeshStandardMaterial({
      color: 0xf7f2e8,
      roughness: 0.92
    });

    // Box faces: 0:+x, 1:-x, 2:+y, 3:-y, 4:+z, 5:-z
    const stackMats = [edgeMat, edgeMat, topPaperMat, topPaperMat, edgeMat, edgeMat];

    const w = this.pageW - 0.03;
    const h = this.pageH - 0.02;

    this.rightStackMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 1, h), stackMats);
    this.rightStackMesh.castShadow = true;
    this.rightStackMesh.receiveShadow = true;
    this.root.add(this.rightStackMesh);

    this.leftStackMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 1, h), stackMats);
    this.leftStackMesh.castShadow = true;
    this.leftStackMesh.receiveShadow = true;
    this.root.add(this.leftStackMesh);
  }

  update(leftFrac) {
    const rightFrac = 1 - leftFrac;

    const rightH = Math.max(0.003, this.stackThick * rightFrac);
    const leftH = Math.max(0.003, this.stackThick * leftFrac);

    this.rightStackMesh.scale.y = rightH;
    this.rightStackMesh.position.set(this.pageW / 2 - 0.015, this.coverThick + rightH / 2, 0);
    this.rightStackMesh.visible = rightFrac > 0.015;

    this.leftStackMesh.scale.y = leftH;
    this.leftStackMesh.position.set(-this.pageW / 2 + 0.015, this.coverThick + leftH / 2, 0);
    this.leftStackMesh.visible = leftFrac > 0.015;
  }

  dispose() {
    if (this.rightStackMesh) {
      this.rightStackMesh.geometry.dispose();
      this.root.remove(this.rightStackMesh);
    }
    if (this.leftStackMesh) {
      this.leftStackMesh.geometry.dispose();
      this.root.remove(this.leftStackMesh);
    }
  }
}

