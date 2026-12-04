/**
 * Book Information Side Drawer
 */
export class BookInfo {
  constructor() {
    this.drawer = document.getElementById('info-drawer');
    this.btnClose = document.getElementById('btn-close-info');

    this.valTitle = document.getElementById('info-title');
    this.valFilename = document.getElementById('info-filename');
    this.valPages = document.getElementById('info-pages');
    this.valCurrent = document.getElementById('info-current');
    this.valDims = document.getElementById('info-dims');
    this.valSize = document.getElementById('info-size');
    this.valProgress = document.getElementById('info-progress-text');
    this.progressFill = document.getElementById('info-progress-fill');

    this.initEvents();
  }

  initEvents() {
    this.btnClose?.addEventListener('click', () => this.close());
  }

  toggle() {
    this.drawer?.classList.toggle('open');
  }

  open() {
    this.drawer?.classList.add('open');
  }

  close() {
    this.drawer?.classList.remove('open');
  }

  update(pdfManager, nav) {
    if (!pdfManager || !pdfManager.pdfDoc) {
      if (this.valTitle) this.valTitle.textContent = 'Codex Architectura';
      if (this.valFilename) this.valFilename.textContent = 'Built-in Volume';
      if (this.valPages) this.valPages.textContent = '6 Pages (Sample)';
      if (this.valDims) this.valDims.textContent = '900 × 1200 px';
      if (this.valSize) this.valSize.textContent = 'Procedural WebGL';
    } else {
      if (this.valTitle) this.valTitle.textContent = pdfManager.fileName;
      if (this.valFilename) this.valFilename.textContent = pdfManager.fileName;
      if (this.valPages) this.valPages.textContent = `${pdfManager.numPages} Pages`;
      if (this.valDims) this.valDims.textContent = `${pdfManager.firstPageWidth} × ${pdfManager.firstPageHeight} pt`;
      if (this.valSize) {
        const mb = (pdfManager.fileSize / (1024 * 1024)).toFixed(2);
        this.valSize.textContent = `${mb} MB`;
      }
    }

    if (nav) {
      const label = nav.getLabel();
      const frac = nav.getProgressFraction();
      const pct = Math.round(frac * 100);

      if (this.valCurrent) this.valCurrent.textContent = label;
      if (this.valProgress) this.valProgress.textContent = `${pct}% Read`;
      if (this.progressFill) this.progressFill.style.width = `${pct}%`;
    }
  }
}

