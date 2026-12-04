import * as THREE from 'three';

/**
 * Realistic 3D Hardcover with Dynamic Curved Spine & Corner Protectors
 */
export class BookCover {
  constructor(bookGroup, config = {}) {
    this.root = bookGroup;
    this.pageW = config.pageW || 2.45;
    this.pageH = config.pageH || 3.35;
    this.coverOverhang = 0.08;
    this.coverThick = 0.055;
    this.stackThick = config.stackThick || 0.24;

    this.foilColor = config.foilColor || 0xdfb56b;
    this.leatherColor = config.leatherColor || '#18283b';

    this.frontCoverPivot = null;
    this.backCoverPivot = null;
    this.frontCoverMesh = null;
    this.backCoverMesh = null;
    this.frontArtMat = null;
    this.backArtMat = null;
    this.spineGroup = null;
    this.spineMesh = null;

    this.initCovers(config);
  }

  initCovers(config) {
    const cw = this.pageW + this.coverOverhang;
    const ch = this.pageH + this.coverOverhang * 2;
    const ct = this.coverThick;

    // Materials
    const leatherMat = new THREE.MeshStandardMaterial({
      map: config.leatherTex,
      roughness: 0.58,
      metalness: 0.12
    });

    const endpaperMat = new THREE.MeshStandardMaterial({
      map: config.endpaperTex,
      roughness: 0.85,
      metalness: 0.02
    });

    this.frontArtMat = new THREE.MeshStandardMaterial({
      map: config.frontCoverTex,
      roughness: 0.45,
      metalness: 0.1
    });

    this.backArtMat = new THREE.MeshStandardMaterial({
      map: config.backCoverTex,
      roughness: 0.45,
      metalness: 0.1
    });

    const metalMat = new THREE.MeshStandardMaterial({
      color: this.foilColor,
      roughness: 0.32,
      metalness: 0.85
    });

    // --- FRONT COVER ---
    this.frontCoverPivot = new THREE.Group();
    const frontCoverGeo = new THREE.BoxGeometry(cw, ct, ch);
    const frontMats = [
      leatherMat, leatherMat,
      this.frontArtMat, endpaperMat,
      leatherMat, leatherMat
    ];
    this.frontCoverMesh = new THREE.Mesh(frontCoverGeo, frontMats);
    this.frontCoverMesh.position.set(cw / 2, 0, 0);
    this.frontCoverMesh.castShadow = true;
    this.frontCoverMesh.receiveShadow = true;
    this.frontCoverPivot.add(this.frontCoverMesh);

    // Front Metal Corners
    const cornerSize = 0.16;
    const cornerThick = ct * 1.12;
    const fCorner1 = new THREE.Mesh(new THREE.BoxGeometry(cornerSize, cornerThick, cornerSize), metalMat);
    fCorner1.position.set(cw / 2 - cornerSize / 2, 0, ch / 2 - cornerSize / 2);
    this.frontCoverMesh.add(fCorner1);

    const fCorner2 = new THREE.Mesh(new THREE.BoxGeometry(cornerSize, cornerThick, cornerSize), metalMat);
    fCorner2.position.set(cw / 2 - cornerSize / 2, 0, -ch / 2 + cornerSize / 2);
    this.frontCoverMesh.add(fCorner2);

    this.root.add(this.frontCoverPivot);

    // --- BACK COVER ---
    this.backCoverPivot = new THREE.Group();
    const backCoverGeo = new THREE.BoxGeometry(cw, ct, ch);

    // Invert U & V on Face 3 (-y) so when back cover rotates 180 deg (PI) around Z,
    // the back cover texture is correctly upright and reads naturally from left to right!
    const backUV = backCoverGeo.attributes.uv;
    for (let i = 12; i <= 15; i++) {
      backUV.setX(i, 1 - backUV.getX(i));
      backUV.setY(i, 1 - backUV.getY(i));
    }
    backUV.needsUpdate = true;

    const backMats = [
      leatherMat, leatherMat,
      endpaperMat, this.backArtMat,
      leatherMat, leatherMat
    ];
    this.backCoverMesh = new THREE.Mesh(backCoverGeo, backMats);
    this.backCoverMesh.position.set(cw / 2, 0, 0);
    this.backCoverMesh.castShadow = true;
    this.backCoverMesh.receiveShadow = true;
    this.backCoverPivot.add(this.backCoverMesh);

    const bCorner1 = new THREE.Mesh(new THREE.BoxGeometry(cornerSize, cornerThick, cornerSize), metalMat);
    bCorner1.position.set(cw / 2 - cornerSize / 2, 0, ch / 2 - cornerSize / 2);
    this.backCoverMesh.add(bCorner1);

    const bCorner2 = new THREE.Mesh(new THREE.BoxGeometry(cornerSize, cornerThick, cornerSize), metalMat);
    bCorner2.position.set(cw / 2 - cornerSize / 2, 0, -ch / 2 + cornerSize / 2);
    this.backCoverMesh.add(bCorner2);

    this.root.add(this.backCoverPivot);

    // --- DYNAMIC CURVED SPINE ---
    this.spineGroup = new THREE.Group();
    const spineRadius = (this.stackThick + ct * 2.1) / 2;
    const spineGeo = new THREE.CylinderGeometry(spineRadius, spineRadius, ch, 32, 1, false, -Math.PI / 2, Math.PI);
    this.spineMesh = new THREE.Mesh(spineGeo, leatherMat);
    this.spineMesh.rotation.x = Math.PI / 2;
    this.spineMesh.castShadow = true;
    this.spineMesh.receiveShadow = true;
    this.spineGroup.add(this.spineMesh);

    const bandCount = 4;
    for (let i = 0; i < bandCount; i++) {
      const zFrac = (i / (bandCount - 1) - 0.5) * 0.72;
      const bandRadius = spineRadius * 1.03;
      const bandGeo = new THREE.CylinderGeometry(bandRadius, bandRadius, 0.05, 32, 1, false, -Math.PI / 2, Math.PI);
      const bandMesh = new THREE.Mesh(bandGeo, metalMat);
      bandMesh.position.y = zFrac * ch;
      this.spineMesh.add(bandMesh);
    }

    this.root.add(this.spineGroup);
  }

  update(frontProgress, backProgress, openFactor) {
    const frontAngle = frontProgress * Math.PI;
    const frontY = THREE.MathUtils.lerp(
      this.coverThick * 1.5 + this.stackThick,
      this.coverThick * 0.5,
      frontProgress
    );
    this.frontCoverPivot.position.y = frontY;
    this.frontCoverPivot.rotation.z = frontAngle;

    const backAngle = backProgress * Math.PI;
    const backY = THREE.MathUtils.lerp(
      this.coverThick * 0.5,
      this.coverThick * 1.5 + this.stackThick,
      backProgress
    );
    this.backCoverPivot.position.y = backY;
    this.backCoverPivot.rotation.z = backAngle;

    const spineY = THREE.MathUtils.lerp(
      this.coverThick + this.stackThick * 0.5,
      this.coverThick * 0.45,
      openFactor
    );
    this.spineGroup.position.set(0, spineY, 0);
    this.spineGroup.rotation.z = THREE.MathUtils.lerp(0, Math.PI * 0.5, openFactor);
  }

  setFrontCoverTexture(texture) {
    if (this.frontArtMat) {
      this.frontArtMat.map = texture;
      this.frontArtMat.needsUpdate = true;
    }
  }

  setBackCoverTexture(texture) {
    if (this.backArtMat) {
      this.backArtMat.map = texture;
      this.backArtMat.needsUpdate = true;
    }
  }

  dispose() {
    if (this.frontCoverMesh) {
      this.frontCoverMesh.geometry.dispose();
      this.frontCoverMesh.traverse(child => {
        if (child.geometry) child.geometry.dispose();
      });
    }
    if (this.backCoverMesh) {
      this.backCoverMesh.geometry.dispose();
      this.backCoverMesh.traverse(child => {
        if (child.geometry) child.geometry.dispose();
      });
    }
    if (this.spineMesh) {
      this.spineMesh.geometry.dispose();
      this.spineMesh.traverse(child => {
        if (child.geometry) child.geometry.dispose();
      });
    }
    if (this.frontCoverPivot && this.frontCoverPivot.parent) {
      this.frontCoverPivot.parent.remove(this.frontCoverPivot);
    }
    if (this.backCoverPivot && this.backCoverPivot.parent) {
      this.backCoverPivot.parent.remove(this.backCoverPivot);
    }
    if (this.spineGroup && this.spineGroup.parent) {
      this.spineGroup.parent.remove(this.spineGroup);
    }
  }
}
