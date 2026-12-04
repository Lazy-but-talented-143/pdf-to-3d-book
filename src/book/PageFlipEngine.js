import * as THREE from 'three';

/**
 * 60 FPS Real-time Aerodynamic Page Deformation Engine
 */
export class PageFlipEngine {
  constructor(sheetsGroup, config = {}) {
    this.sheetsGroup = sheetsGroup;
    this.pageW = config.pageW || 2.45;
    this.pageH = config.pageH || 3.35;
    this.coverThick = config.coverThick || 0.055;
    this.stackThick = config.stackThick || 0.24;
    this.totalSheets = config.totalSheets || 3;

    // Subdivisions: high density for smooth organic curve
    this.segX = 32;
    this.segY = 12;

    this.sheets = new Map(); // sheetIndex -> sheetObject
  }

  createSheet(sheetIndex, initialProgress = 0) {
    const group = new THREE.Group();
    const frontGeo = new THREE.PlaneGeometry(this.pageW, this.pageH, this.segX, this.segY);
    const backGeo = new THREE.PlaneGeometry(this.pageW, this.pageH, this.segX, this.segY);

    // Invert U coordinates on back geometry so PDF text/pages read naturally
    const backUV = backGeo.attributes.uv;
    for (let i = 0; i < backUV.count; i++) {
      backUV.setX(i, 1 - backUV.getX(i));
    }

    const frontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.FrontSide
    });

    const backMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.BackSide
    });

    const frontMesh = new THREE.Mesh(frontGeo, frontMat);
    frontMesh.castShadow = true;
    frontMesh.receiveShadow = true;

    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;

    group.add(frontMesh);
    group.add(backMesh);
    this.sheetsGroup.add(group);

    const sheetObj = {
      index: sheetIndex,
      group,
      frontGeo,
      backGeo,
      frontMat,
      backMat,
      progress: initialProgress,
      target: initialProgress,
      dir: 1,
      visible: true
    };

    this.sheets.set(sheetIndex, sheetObj);
    return sheetObj;
  }

  deformSheet(sheetObj, openFactor) {
    const t = sheetObj.progress;
    const w = this.pageW;
    const h = this.pageH;
    const segX = this.segX;
    const segY = this.segY;

    // Base resting stack height
    const rightY = this.coverThick + this.stackThick * (1 - (sheetObj.index + 0.5) / Math.max(1, this.totalSheets));
    const leftY = this.coverThick + this.stackThick * ((sheetObj.index + 0.5) / Math.max(1, this.totalSheets));
    const baseY = THREE.MathUtils.lerp(rightY, leftY, t);

    // Rotation angle: 0 (right resting) to PI (left resting)
    const theta = t * Math.PI;
    const flipBell = Math.sin(t * Math.PI); // 0 at rest, 1 at vertical zenith

    const frontPos = sheetObj.frontGeo.attributes.position;
    const backPos = sheetObj.backGeo.attributes.position;

    let idx = 0;
    for (let iy = 0; iy <= segY; iy++) {
      const v = iy / segY; // 0 (top) to 1 (bottom)
      const z = (v - 0.5) * h;

      for (let ix = 0; ix <= segX; ix++) {
        const u = ix / segX; // 0 (anchored spine) to 1 (free outer edge)
        const r = u * w;

        // Dynamic aerodynamic lag curve
        const lag = sheetObj.dir * flipBell * 0.42 * Math.pow(u, 1.35);

        // Organic corner curl (outer corners lift slightly earlier than center)
        const cornerPeel = flipBell * 0.07 * u * (v - 0.5);

        const localAngle = Math.max(-0.06, Math.min(Math.PI + 0.06, theta - lag + cornerPeel));

        // Classic open-book resting gull-wing arc
        const restCurve = Math.sin(u * Math.PI) * 0.13 * (1 - u * 0.35) * openFactor * (1 - flipBell * 0.85);

        // Gentle spine lift during movement
        const liftY = flipBell * 0.065 * Math.sin(u * Math.PI);

        const x = Math.cos(localAngle) * r;
        const y = baseY + Math.sin(localAngle) * r + restCurve + liftY;

        // Normal vector separation to guarantee 0 Z-fighting
        const nx = -Math.sin(localAngle);
        const ny = Math.cos(localAngle);
        const eps = 0.0016;

        frontPos.setXYZ(idx, x + nx * eps, y + ny * eps, z);
        backPos.setXYZ(idx, x - nx * eps, y - ny * eps, z);
        idx++;
      }
    }

    frontPos.needsUpdate = true;
    backPos.needsUpdate = true;
    sheetObj.frontGeo.computeVertexNormals();
    sheetObj.backGeo.computeVertexNormals();
  }

  update(dt, openFactor, frontProgress, backProgress) {
    const isClosed = frontProgress < 0.02 || backProgress > 0.98;

    for (const sheet of this.sheets.values()) {
      if (Math.abs(sheet.progress - sheet.target) > 0.001) {
        const step = Math.min(1, dt * 6.2);
        sheet.progress = THREE.MathUtils.lerp(sheet.progress, sheet.target, step);
        if (Math.abs(sheet.progress - sheet.target) < 0.002) {
          sheet.progress = sheet.target;
        }
      }

      sheet.group.visible = !isClosed;
      if (!isClosed) {
        this.deformSheet(sheet, openFactor);
      }
    }
  }

  pruneInactive(turnedCount) {
    const toRemove = [];
    for (const [idx, sheet] of this.sheets.entries()) {
      const isAnimating = Math.abs(sheet.progress - sheet.target) > 0.002;
      const isTopLeft = idx === turnedCount - 1;
      const isTopRight = idx === turnedCount;

      if (!isAnimating && !isTopLeft && !isTopRight) {
        toRemove.push(idx);
      }
    }

    for (const idx of toRemove) {
      const s = this.sheets.get(idx);
      this.sheetsGroup.remove(s.group);
      s.frontGeo.dispose();
      s.backGeo.dispose();
      s.frontMat.dispose();
      s.backMat.dispose();
      this.sheets.delete(idx);
    }
  }

  dispose() {
    for (const s of this.sheets.values()) {
      this.sheetsGroup.remove(s.group);
      s.frontGeo.dispose();
      s.backGeo.dispose();
      s.frontMat.dispose();
      s.backMat.dispose();
    }
    this.sheets.clear();
  }
}

