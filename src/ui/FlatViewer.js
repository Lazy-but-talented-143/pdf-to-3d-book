/**
 * 2D Flat PDF Reading Mode Overlay
 */
export class FlatViewer {
  constructor(onPageSync) {
    this.onPageSync = onPageSync; // callback(pageNum) to update 3D book
    this.overlay = document.getElementById('flat-viewer-overlay');
    this.canvasContainer = document.getElementById('flat-canvas-wrapper');
    this.label = document.getElementById('flat-page-indicator');

    this.btnPrev = document.getElementById('flat-btn-prev');
    this.btnNext = document.getElementById('flat-btn-next');
    this.btnZoomIn = document.getElementById('flat-btn-zoomin');
    this.btnZoomOut = document.getElementById('flat-btn-zoomout');
    this.btnZoomReset = document.getElementById('flat-btn-zoomreset');
    this.btnClose = document.getElementById('flat-btn-close');

    this.pdfDoc = null;
    this.currentPage = 1;
    this.zoomScale = 1.25;
    this.isActive = false;

    this.initEvents();
  }

  initEvents() {
    this.btnPrev?.addEventListener('click', () => this.prevPage());
    this.btnNext?.addEventListener('click', () => this.nextPage());

    this.btnZoomIn?.addEventListener('click', () => {
      this.zoomScale = Math.min(3.0, this.zoomScale + 0.25);
      this.renderCurrentPage();
    });

    this.btnZoomOut?.addEventListener('click', () => {
      this.zoomScale = Math.max(0.6, this.zoomScale - 0.25);
      this.renderCurrentPage();
    });

    this.btnZoomReset?.addEventListener('click', () => {
      this.zoomScale = 1.25;
      this.renderCurrentPage();
    });

    this.btnClose?.addEventListener('click', () => this.hide());
  }

  setDocument(pdfDoc) {
    this.pdfDoc = pdfDoc;
  }

  show(initialPage = 1) {
    this.isActive = true;
    this.currentPage = initialPage;
    this.overlay?.classList.add('active');
    this.renderCurrentPage();
  }

  hide() {
    this.isActive = false;
    this.overlay?.classList.remove('active');
    if (this.onPageSync) {
      this.onPageSync(this.currentPage);
    }
  }

  nextPage() {
    if (!this.pdfDoc || this.currentPage >= this.pdfDoc.numPages) return;
    this.currentPage++;
    this.renderCurrentPage();
    if (this.onPageSync) this.onPageSync(this.currentPage);
  }

  prevPage() {
    if (!this.pdfDoc || this.currentPage <= 1) return;
    this.currentPage--;
    this.renderCurrentPage();
    if (this.onPageSync) this.onPageSync(this.currentPage);
  }

  syncPage(pageNum) {
    this.currentPage = pageNum;
    if (this.isActive) {
      this.renderCurrentPage();
    }
  }

  async renderCurrentPage() {
    if (!this.pdfDoc || !this.canvasContainer) return;

    if (this.label) {
      this.label.textContent = `Page ${this.currentPage} of ${this.pdfDoc.numPages}`;
    }

    try {
      const page = await this.pdfDoc.getPage(this.currentPage);
      const viewport = page.getViewport({ scale: this.zoomScale });

      let canvas = this.canvasContainer.querySelector('canvas');
      if (!canvas) {
        canvas = document.createElement('canvas');
        this.canvasContainer.appendChild(canvas);
      }

      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
    } catch (err) {
      console.error('Flat viewer render error:', err);
    }
  }
}

