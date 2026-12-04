import { PDFValidator } from './PDFValidator.js';
import { PDFRenderer } from './PDFRenderer.js';
import { TextureCache } from './TextureCache.js';

/**
 * Manages PDF document lifecycle, caching, and page extraction
 */
export class PDFManager {
  constructor(threeRenderer) {
    this.renderer = new PDFRenderer(threeRenderer);
    this.cache = new TextureCache(28);

    this.pdfDoc = null;
    this.rawBuffer = null;
    this.fileName = '';
    this.fileSize = 0;
    this.numPages = 0;
    this.aspectRatio = 0.73; // standard portrait aspect ratio default
    this.firstPageWidth = 595;
    this.firstPageHeight = 842;
    this.useFirstPageAsCover = true;
    this.useLastPageAsBackCover = true;
  }

  /**
   * Load PDF from File object or ArrayBuffer with password support
   */
  async loadDocument(fileOrBuffer, fileName = 'Document.pdf', password = null) {
    let arrayBuffer;
    if (fileOrBuffer instanceof File || fileOrBuffer instanceof Blob) {
      this.fileName = fileOrBuffer.name || fileName;
      this.fileSize = fileOrBuffer.size || 0;
      const fileValidation = PDFValidator.validateFile(fileOrBuffer);
      if (!fileValidation.valid) {
        throw new Error(fileValidation.error);
      }
      arrayBuffer = await fileOrBuffer.arrayBuffer();
    } else {
      arrayBuffer = fileOrBuffer;
      this.fileName = fileName;
      this.fileSize = arrayBuffer.byteLength;
    }

    const headerValidation = PDFValidator.validateHeader(arrayBuffer);
    if (!headerValidation.valid) {
      throw new Error(headerValidation.error);
    }

    this.rawBuffer = arrayBuffer;

    if (!window.pdfjsLib) {
      throw new Error('PDF.js library is not available. Check your internet connection or script tag.');
    }

    const loadingTask = window.pdfjsLib.getDocument({
      data: arrayBuffer,
      password: password || undefined
    });

    const pdfDoc = await loadingTask.promise;
    this.pdfDoc = pdfDoc;
    this.numPages = pdfDoc.numPages;

    const page1 = await pdfDoc.getPage(1);
    const vp = page1.getViewport({ scale: 1.0 });
    this.firstPageWidth = Math.round(vp.width);
    this.firstPageHeight = Math.round(vp.height);
    this.aspectRatio = vp.width / vp.height;

    this.cache.clear();

    return {
      pdfDoc,
      fileName: this.fileName,
      fileSize: this.fileSize,
      numPages: this.numPages,
      aspectRatio: this.aspectRatio,
      width: this.firstPageWidth,
      height: this.firstPageHeight
    };
  }

  /**
   * Calculate physical book geometry parameters based on aspect ratio
   */
  getBookDimensions() {
    const pageH = 3.35;
    const pageW = Math.max(1.85, Math.min(4.2, pageH * this.aspectRatio));

    let innerPagesCount;
    if (this.numPages <= 1) {
      innerPagesCount = 1;
    } else if (this.numPages === 2) {
      innerPagesCount = 1;
    } else if (this.useFirstPageAsCover && this.useLastPageAsBackCover) {
      // Page 1 = Front Cover, Page numPages = Back Cover
      innerPagesCount = Math.max(1, this.numPages - 2);
    } else if (this.useFirstPageAsCover) {
      innerPagesCount = this.numPages - 1;
    } else {
      innerPagesCount = this.numPages;
    }

    const totalSheets = Math.max(1, Math.ceil(innerPagesCount / 2));
    const stackThick = Math.max(0.12, Math.min(0.42, 0.08 + totalSheets * 0.012));

    return { pageW, pageH, totalSheets, stackThick };
  }

  getBackCoverPageNum() {
    if (!this.pdfDoc) return null;
    if (this.useLastPageAsBackCover && this.numPages >= 2) {
      return this.numPages;
    }
    return null;
  }

  /**
   * Map sheet index & side to exact PDF page number
   */
  mapSheetToPageNum(sheetIndex, side) {
    if (!this.pdfDoc) return null;

    if (this.numPages === 1) {
      return side === 'front' ? 1 : null;
    }

    if (this.numPages === 2) {
      return side === 'front' ? 1 : 2;
    }

    if (this.useFirstPageAsCover && this.useLastPageAsBackCover && this.numPages >= 3) {
      // Front cover is Page 1, Back cover is Page numPages
      // Inner sheets: Page 2 to Page (numPages - 1)
      const pageNum = side === 'front' ? sheetIndex * 2 + 2 : sheetIndex * 2 + 3;
      return pageNum < this.numPages ? pageNum : null;
    }

    if (this.useFirstPageAsCover) {
      const pageNum = side === 'front' ? sheetIndex * 2 + 2 : sheetIndex * 2 + 3;
      return pageNum <= this.numPages ? pageNum : null;
    }

    const pageNum = side === 'front' ? sheetIndex * 2 + 1 : sheetIndex * 2 + 2;
    return pageNum <= this.numPages ? pageNum : null;
  }

  async getPageTexture(pageNum, fallbackTex = null) {
    if (!this.pdfDoc || !pageNum || pageNum > this.numPages || pageNum < 1) {
      return fallbackTex;
    }

    return await this.cache.get(pageNum, async (p) => {
      return await this.renderer.renderPageToTexture(this.pdfDoc, p);
    });
  }

  prefetchSurroundingPages(currentSheetIndex) {
    if (!this.pdfDoc) return;
    for (let offset = -1; offset <= 2; offset++) {
      const s = currentSheetIndex + offset;
      if (s >= 0) {
        const pFront = this.mapSheetToPageNum(s, 'front');
        const pBack = this.mapSheetToPageNum(s, 'back');
        if (pFront && !this.cache.has(pFront)) {
          this.getPageTexture(pFront).catch(() => {});
        }
        if (pBack && !this.cache.has(pBack)) {
          this.getPageTexture(pBack).catch(() => {});
        }
      }
    }
  }

  dispose() {
    this.cache.clear();
    if (this.pdfDoc && typeof this.pdfDoc.destroy === 'function') {
      this.pdfDoc.destroy();
    }
    this.pdfDoc = null;
    this.rawBuffer = null;
  }
}
