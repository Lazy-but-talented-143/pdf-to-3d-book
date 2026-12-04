import * as THREE from 'three';
import { BookCover } from './BookCover.js';
import { PageStack } from './PageStack.js';
import { PageFlipEngine } from './PageFlipEngine.js';
import { BookMaterials } from './BookMaterials.js';

/**
 * 3D Hardcover Book Master Class
 */
export class Book3D {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    // Book geometry parameters
    this.pageW = 2.45;
    this.pageH = 3.35;
    this.coverThick = 0.055;
    this.stackThick = 0.24;
    this.totalSheets = 3;

    // State: 0 = Closed Front, 1..S+1 = Open Spreads, S+2 = Closed Back
    this.state = 0;
    this.frontProgress = 0;
    this.backProgress = 0;

    // Theme customization
    this.leatherColor = '#18283b';
    this.foilColor = 0xdfb56b;
    this.gildedEdges = false;

    // Shared procedural textures
    this.leatherTex = BookMaterials.createLeatherTexture(this.leatherColor);
    this.pageEdgeTex = BookMaterials.createPageEdgesTexture(this.gildedEdges);
    this.endpaperTex = BookMaterials.createEndpaperTexture();

    this.frontCoverTex = BookMaterials.createSampleCoverTexture(false, 'CODEX ARCHITECTURA', this.leatherColor);
    this.backCoverTex = BookMaterials.createSampleCoverTexture(true, 'CODEX ARCHITECTURA', this.leatherColor);

    // Sub-components
    this.cover = null;
    this.stack = null;
    this.flipEngine = null;
    this.sheetsGroup = new THREE.Group();
    this.root.add(this.sheetsGroup);

    // Content provider
    this.pdfManager = null;
    this.isSample = true;

    this.sampleCache = new Map();
    this.onStateChangeCallback = null;

    this.rebuildBook();
  }

  rebuildBook() {
    if (this.cover) this.cover.dispose();
    if (this.stack) this.stack.dispose();
    if (this.flipEngine) this.flipEngine.dispose();

    const config = {
      pageW: this.pageW,
      pageH: this.pageH,
      coverThick: this.coverThick,
      stackThick: this.stackThick,
      totalSheets: this.totalSheets,
      leatherColor: this.leatherColor,
      foilColor: this.foilColor,
      leatherTex: this.leatherTex,
      pageEdgeTex: this.pageEdgeTex,
      endpaperTex: this.endpaperTex,
      frontCoverTex: this.frontCoverTex,
      backCoverTex: this.backCoverTex
    };

    this.cover = new BookCover(this.root, config);
    this.stack = new PageStack(this.root, config);
    this.flipEngine = new PageFlipEngine(this.sheetsGroup, config);

    this.syncVisibleSheets();
  }

  loadSampleBook() {
    this.isSample = true;
    this.pdfManager = null;
    this.pageW = 2.45;
    this.pageH = 3.35;
    this.totalSheets = 3;
    this.stackThick = 0.22;
    this.state = 0;
    this.frontProgress = 0;
    this.backProgress = 0;

    this.frontCoverTex = BookMaterials.createSampleCoverTexture(false, 'CODEX ARCHITECTURA', this.leatherColor);
    this.backCoverTex = BookMaterials.createSampleCoverTexture(true, 'CODEX ARCHITECTURA', this.leatherColor);

    this.rebuildBook();
  }

  async loadPDF(pdfManager) {
    this.isSample = false;
    this.pdfManager = pdfManager;

    const dims = pdfManager.getBookDimensions();
    this.pageW = dims.pageW;
    this.pageH = dims.pageH;
    this.totalSheets = dims.totalSheets;
    this.stackThick = dims.stackThick;

    this.state = 0;
    this.frontProgress = 0;
    this.backProgress = 0;

    // Placeholder front and back covers while rendering
    this.frontCoverTex = BookMaterials.createSampleCoverTexture(false, pdfManager.fileName, this.leatherColor);
    this.backCoverTex = BookMaterials.createSampleCoverTexture(true, pdfManager.fileName, this.leatherColor);

    this.rebuildBook();

    // 1. Render Page 1 onto Front Hardcover
    if (pdfManager.useFirstPageAsCover) {
      pdfManager.getPageTexture(1, this.frontCoverTex).then(coverTex => {
        if (coverTex && this.cover) {
          this.frontCoverTex = coverTex;
          this.cover.setFrontCoverTexture(coverTex);
        }
      });
    }

    // 2. Render Last Page onto Back Hardcover
    const backPageNum = pdfManager.getBackCoverPageNum();
    if (backPageNum) {
      pdfManager.getPageTexture(backPageNum, this.backCoverTex).then(backTex => {
        if (backTex && this.cover) {
          this.backCoverTex = backTex;
          this.cover.setBackCoverTexture(backTex);
        }
      });
    }
  }

  setState(newState) {
    const maxState = this.totalSheets + 2;
    const clamped = Math.max(0, Math.min(maxState, newState));
    if (clamped === this.state) return;

    const dir = clamped > this.state ? 1 : -1;
    this.state = clamped;

    const turnedCount = Math.max(0, Math.min(this.totalSheets, this.state - 1));

    for (let i = 0; i < this.totalSheets; i++) {
      const target = i < turnedCount ? 1 : 0;
      let sheet = this.flipEngine.sheets.get(i);

      if (sheet) {
        if (sheet.target !== target) {
          sheet.dir = target > sheet.progress ? 1 : -1;
          sheet.target = target;
        }
      } else if (
        i === turnedCount - 1 ||
        i === turnedCount ||
        (dir > 0 && i === turnedCount - 1) ||
        (dir < 0 && i === turnedCount)
      ) {
        sheet = this.createAndBindSheet(i);
        if (dir > 0 && i === turnedCount - 1) {
          sheet.progress = 0;
          sheet.target = 1;
          sheet.dir = 1;
        } else if (dir < 0 && i === turnedCount) {
          sheet.progress = 1;
          sheet.target = 0;
          sheet.dir = -1;
        }
      }
    }

    this.syncVisibleSheets();
    if (this.onStateChangeCallback) {
      this.onStateChangeCallback(this.state, maxState);
    }
  }

  createAndBindSheet(sheetIndex) {
    const turnedCount = Math.max(0, Math.min(this.totalSheets, this.state - 1));
    const initialProgress = sheetIndex < turnedCount ? 1 : 0;
    const sheet = this.flipEngine.createSheet(sheetIndex, initialProgress);

    if (this.isSample) {
      const p1 = sheetIndex * 2 + 1;
      const p2 = sheetIndex * 2 + 2;
      sheet.frontMat.map = this.getSampleTexture(p1);
      sheet.backMat.map = this.getSampleTexture(p2);
      sheet.frontMat.needsUpdate = true;
      sheet.backMat.needsUpdate = true;
    } else if (this.pdfManager) {
      const pFront = this.pdfManager.mapSheetToPageNum(sheetIndex, 'front');
      const pBack = this.pdfManager.mapSheetToPageNum(sheetIndex, 'back');

      if (pFront) {
        this.pdfManager.getPageTexture(pFront, this.endpaperTex).then(tex => {
          if (sheet.frontMat) {
            sheet.frontMat.map = tex;
            sheet.frontMat.needsUpdate = true;
          }
        });
      } else {
        sheet.frontMat.map = this.endpaperTex;
        sheet.frontMat.needsUpdate = true;
      }

      if (pBack) {
        this.pdfManager.getPageTexture(pBack, this.endpaperTex).then(tex => {
          if (sheet.backMat) {
            sheet.backMat.map = tex;
            sheet.backMat.needsUpdate = true;
          }
        });
      } else {
        sheet.backMat.map = this.endpaperTex;
        sheet.backMat.needsUpdate = true;
      }
    }

    return sheet;
  }

  getSampleTexture(pageNum) {
    if (!this.sampleCache.has(pageNum)) {
      this.sampleCache.set(pageNum, BookMaterials.createSamplePageTexture(pageNum));
    }
    return this.sampleCache.get(pageNum);
  }

  syncVisibleSheets() {
    const turnedCount = Math.max(0, Math.min(this.totalSheets, this.state - 1));

    if (turnedCount > 0 && !this.flipEngine.sheets.has(turnedCount - 1)) {
      const s = this.createAndBindSheet(turnedCount - 1);
      s.progress = 1;
      s.target = 1;
    }
    if (turnedCount < this.totalSheets && !this.flipEngine.sheets.has(turnedCount)) {
      const s = this.createAndBindSheet(turnedCount);
      s.progress = 0;
      s.target = 0;
    }

    if (!this.isSample && this.pdfManager) {
      this.pdfManager.prefetchSurroundingPages(turnedCount);
    }
  }

  update(dt) {
    const speed = Math.min(1, dt * 6.5);

    const targetFront = this.state >= 1 ? 1 : 0;
    const targetBack = this.state === this.totalSheets + 2 ? 1 : 0;

    this.frontProgress = THREE.MathUtils.lerp(this.frontProgress, targetFront, speed);
    this.backProgress = THREE.MathUtils.lerp(this.backProgress, targetBack, speed);

    if (Math.abs(this.frontProgress - targetFront) < 0.001) this.frontProgress = targetFront;
    if (Math.abs(this.backProgress - targetBack) < 0.001) this.backProgress = targetBack;

    const openFactor = this.frontProgress * (1 - this.backProgress);

    // Book center position
    const targetX = (-this.pageW / 2) * (1 - this.frontProgress) + (this.pageW / 2) * this.backProgress;
    this.root.position.x = targetX;

    if (this.cover) {
      this.cover.update(this.frontProgress, this.backProgress, openFactor);
    }

    let turnedExact = Math.max(0, Math.min(this.totalSheets, this.state - 1));
    for (const sheet of this.flipEngine.sheets.values()) {
      if (sheet.target === 1 && sheet.progress < 1) turnedExact -= (1 - sheet.progress);
      if (sheet.target === 0 && sheet.progress > 0) turnedExact += sheet.progress;
    }

    const leftFrac = THREE.MathUtils.clamp(turnedExact / Math.max(1, this.totalSheets), 0, 1);
    if (this.stack) {
      this.stack.update(leftFrac);
    }

    if (this.flipEngine) {
      this.flipEngine.update(dt, openFactor, this.frontProgress, this.backProgress);
      const turnedCount = Math.max(0, Math.min(this.totalSheets, this.state - 1));
      this.flipEngine.pruneInactive(turnedCount);
    }
  }

  setCoverColor(hexColor) {
    this.leatherColor = hexColor;
    this.leatherTex = BookMaterials.createLeatherTexture(this.leatherColor);

    const title = this.pdfManager ? this.pdfManager.fileName : 'CODEX ARCHITECTURA';

    if (this.isSample) {
      this.frontCoverTex = BookMaterials.createSampleCoverTexture(false, title, this.leatherColor);
      this.backCoverTex = BookMaterials.createSampleCoverTexture(true, title, this.leatherColor);
    } else {
      // Re-create leather texture for back cover if not using PDF page, or apply tint
      const backPageNum = this.pdfManager.getBackCoverPageNum();
      if (!backPageNum) {
        this.backCoverTex = BookMaterials.createSampleCoverTexture(true, title, this.leatherColor);
      }
    }

    this.rebuildBook();

    // Re-bind PDF textures if loaded
    if (!this.isSample && this.pdfManager) {
      if (this.pdfManager.useFirstPageAsCover) {
        this.pdfManager.getPageTexture(1, this.frontCoverTex).then(tex => {
          if (tex && this.cover) this.cover.setFrontCoverTexture(tex);
        });
      }
      const backPageNum = this.pdfManager.getBackCoverPageNum();
      if (backPageNum) {
        this.pdfManager.getPageTexture(backPageNum, this.backCoverTex).then(tex => {
          if (tex && this.cover) this.cover.setBackCoverTexture(tex);
        });
      }
    }
  }

  setFoilColor(hex) {
    this.foilColor = hex;
    this.rebuildBook();
  }

  dispose() {
    if (this.cover) this.cover.dispose();
    if (this.stack) this.stack.dispose();
    if (this.flipEngine) this.flipEngine.dispose();
    if (this.root && this.root.parent) {
      this.root.parent.remove(this.root);
    }
  }
}
