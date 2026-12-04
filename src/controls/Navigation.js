/**
 * Navigation Manager & Keyboard Shortcuts
 */
export class Navigation {
  constructor(book, cameraManager, onStateChange, onToggleAutoFlip) {
    this.book = book;
    this.cameraManager = cameraManager;
    this.onStateChange = onStateChange;
    this.onToggleAutoFlip = onToggleAutoFlip;

    this.initKeyboard();
  }

  initKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.prev();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.cameraManager?.moveUp();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.cameraManager?.moveDown();
      } else if (e.key === 'Home') {
        e.preventDefault();
        this.first();
      } else if (e.key === 'End') {
        e.preventDefault();
        this.last();
      } else if (e.key === ' ') {
        e.preventDefault();
        if (this.onToggleAutoFlip) {
          this.onToggleAutoFlip();
        }
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        this.cameraManager?.zoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        this.cameraManager?.zoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        this.cameraManager?.resetView();
      }
    });
  }

  next() {
    this.book.setState(this.book.state + 1);
  }

  prev() {
    this.book.setState(this.book.state - 1);
  }

  first() {
    this.book.setState(0);
  }

  last() {
    this.book.setState(this.book.totalSheets + 2);
  }

  jumpToState(state) {
    this.book.setState(state);
  }

  jumpToPDFPage(pageNum) {
    if (!this.book.pdfManager) {
      const sheetIndex = Math.floor((pageNum - 1) / 2);
      this.book.setState(sheetIndex + 1);
      return;
    }

    const numPages = this.book.pdfManager.numPages;
    const clampedPage = Math.max(1, Math.min(numPages, pageNum));

    if (clampedPage === 1 && this.book.pdfManager.useFirstPageAsCover) {
      this.book.setState(0);
      return;
    }

    if (clampedPage === numPages && this.book.pdfManager.getBackCoverPageNum() === numPages) {
      this.book.setState(this.book.totalSheets + 2);
      return;
    }

    let targetSheet;
    if (this.book.pdfManager.useFirstPageAsCover) {
      targetSheet = Math.floor((clampedPage - 2) / 2);
    } else {
      targetSheet = Math.floor((clampedPage - 1) / 2);
    }

    this.book.setState(targetSheet + 1);
  }

  getLabel() {
    const maxState = this.book.totalSheets + 2;
    const s = this.book.state;

    if (s === 0) {
      return this.book.pdfManager ? 'Front Cover (Page 1)' : 'Front Cover';
    }

    if (s === maxState) {
      return this.book.pdfManager ? `Back Cover (Page ${this.book.pdfManager.numPages})` : 'Back Cover';
    }

    const turned = s - 1;
    if (!this.book.isSample && this.book.pdfManager) {
      const numPages = this.book.pdfManager.numPages;
      const pLeft = this.book.pdfManager.mapSheetToPageNum(turned - 1, 'back');
      const pRight = this.book.pdfManager.mapSheetToPageNum(turned, 'front');

      if (pLeft && pRight) return `Pages ${pLeft}–${pRight}`;
      if (pRight) return `Page ${pRight} of ${numPages}`;
      if (pLeft) return `Page ${pLeft} of ${numPages}`;
      return `Spread ${turned}`;
    }

    const totalInner = this.book.totalSheets * 2;
    if (turned === 0) return `Page 1 / ${totalInner}`;
    if (turned === this.book.totalSheets) return `Page ${totalInner} / ${totalInner}`;
    return `Pages ${turned * 2}–${turned * 2 + 1}`;
  }

  getProgressFraction() {
    const maxState = this.book.totalSheets + 2;
    if (maxState <= 0) return 0;
    return Math.max(0, Math.min(1, this.book.state / maxState));
  }
}
