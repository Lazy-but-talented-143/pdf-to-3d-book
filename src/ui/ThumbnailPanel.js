/**
 * Thumbnail Preview Drawer with Progressive Lazy Loading & Direct Page Jumping
 */
export class ThumbnailPanel {
  constructor(onSelectPage) {
    this.onSelectPage = onSelectPage;
    this.drawer = document.getElementById('thumbnail-drawer');
    this.grid = document.getElementById('thumbnail-grid');
    this.btnClose = document.getElementById('btn-close-thumbs');

    this.pdfDoc = null;
    this.numPages = 0;
    this.currentPage = 1;
    this.cards = [];
    this.renderer = null;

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

  loadPDF(pdfDoc, pdfRenderer) {
    this.pdfDoc = pdfDoc;
    this.renderer = pdfRenderer;
    this.numPages = pdfDoc.numPages;
    this.cards = [];

    if (!this.grid) return;
    this.grid.innerHTML = '';

    for (let p = 1; p <= this.numPages; p++) {
      const card = document.createElement('div');
      card.className = 'thumb-card';
      card.dataset.page = p;

      const preview = document.createElement('div');
      preview.className = 'thumb-preview';
      preview.textContent = `Page ${p}`;

      const label = document.createElement('span');
      label.className = 'thumb-label';

      if (p === 1) {
        label.textContent = '1 (Front)';
      } else if (p === this.numPages && this.numPages >= 2) {
        label.textContent = `${p} (Back)`;
      } else {
        label.textContent = `${p}`;
      }

      card.appendChild(preview);
      card.appendChild(label);

      card.addEventListener('click', () => {
        if (this.onSelectPage) {
          this.onSelectPage(p);
        }
      });

      this.grid.appendChild(card);
      this.cards.push({ pageNum: p, card, preview, loaded: false });
    }

    this.renderNextBatch(0, 12);
  }

  async renderNextBatch(startIndex, count) {
    if (!this.pdfDoc || !this.renderer) return;

    const batch = this.cards.slice(startIndex, startIndex + count);
    for (const item of batch) {
      if (!item.loaded) {
        const thumbUrl = await this.renderer.renderThumbnail(this.pdfDoc, item.pageNum);
        if (thumbUrl) {
          item.preview.innerHTML = `<img src="${thumbUrl}" alt="Page ${item.pageNum}" loading="lazy" />`;
          item.loaded = true;
        }
      }
    }

    if (startIndex + count < this.cards.length) {
      setTimeout(() => {
        this.renderNextBatch(startIndex + count, count);
      }, 50);
    }
  }

  highlightPage(pageNum) {
    this.currentPage = pageNum;
    for (const item of this.cards) {
      if (item.pageNum === pageNum) {
        item.card.classList.add('active');
        item.card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        item.card.classList.remove('active');
      }
    }
  }

  clear() {
    if (this.grid) this.grid.innerHTML = '';
    this.cards = [];
    this.pdfDoc = null;
  }
}
