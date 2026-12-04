import { SceneManager } from './core/SceneManager.js';
import { Book3D } from './book/Book3D.js';
import { PDFManager } from './pdf/PDFManager.js';
import { Navigation } from './controls/Navigation.js';
import { CameraControls } from './controls/CameraControls.js';
import { AutoFlip } from './controls/AutoFlip.js';
import { Toolbar } from './ui/Toolbar.js';
import { ThumbnailPanel } from './ui/ThumbnailPanel.js';
import { BookInfo } from './ui/BookInfo.js';
import { SettingsModal } from './ui/SettingsModal.js';
import { FlatViewer } from './ui/FlatViewer.js';
import { PasswordModal } from './ui/PasswordModal.js';
import { Notifications } from './ui/Notifications.js';

class App {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.notifications = new Notifications();

    // 1. Scene & 3D Core
    this.sceneManager = new SceneManager(this.container);
    this.book = new Book3D(this.sceneManager.getScene());
    this.sceneManager.setBook(this.book);

    // 2. PDF Engine
    this.pdfManager = new PDFManager(this.sceneManager.getRendererManager().getThreeRenderer());

    // 3. Navigation & Controls
    this.nav = new Navigation(
      this.book,
      this.sceneManager.getCameraManager(),
      (state, maxState) => this.onBookStateChange(state, maxState),
      () => this.autoFlip.toggle()
    );

    this.autoFlip = new AutoFlip(this.nav, (isPlaying) => {
      this.toolbar.updateAutoFlipState(isPlaying);
    });

    this.cameraControls = new CameraControls(
      this.sceneManager.getRendererManager().getDomElement(),
      this.sceneManager.getCameraManager().getCamera(),
      this.book,
      (action) => {
        this.toolbar.dismissHint();
        if (action === 'open') {
          this.nav.jumpToState(1);
        } else if (action === 'next') {
          this.nav.next();
        } else if (action === 'prev') {
          this.nav.prev();
        }
      }
    );

    // 4. UI Panels
    this.bookInfo = new BookInfo();

    this.thumbnailPanel = new ThumbnailPanel((pageNum) => {
      this.nav.jumpToPDFPage(pageNum);
      if (window.innerWidth < 720) {
        this.thumbnailPanel.close();
      }
    });

    this.flatViewer = new FlatViewer((pageNum) => {
      this.nav.jumpToPDFPage(pageNum);
    });

    this.passwordModal = new PasswordModal(
      (password) => this.retryWithPassword(password),
      () => this.notifications.show('PDF loading cancelled.', false, 2000)
    );

    this.settingsModal = new SettingsModal(
      this.book,
      this.sceneManager.getLightingManager(),
      this.autoFlip
    );

    // 5. Toolbar HUD
    this.toolbar = new Toolbar({
      book: this.book,
      navigation: this.nav,
      autoFlip: this.autoFlip,
      cameraManager: this.sceneManager.getCameraManager(),
      lightingManager: this.sceneManager.getLightingManager(),
      notifications: this.notifications,
      onOpenFile: (file) => this.handlePDFUpload(file),
      onToggleThumbnails: () => this.thumbnailPanel.toggle(),
      onToggleInfo: () => this.bookInfo.toggle(),
      onToggleSettings: () => this.settingsModal.toggle(),
      onModeChange: (mode) => {
        if (mode === 'flat') {
          const currentP = this.getCurrentPDFPage();
          this.flatViewer.show(currentP);
        } else {
          this.flatViewer.hide();
        }
      }
    });

    // Book state callback
    this.book.onStateChangeCallback = (state, maxState) => {
      this.onBookStateChange(state, maxState);
    };

    // Global Drag & Drop
    this.initDragAndDrop();

    // Pending upload cache in case of password prompt
    this.pendingFile = null;

    // Start 60fps render loop
    this.sceneManager.start();

    // Initial UI state
    this.onBookStateChange(0, this.book.totalSheets + 2);
    this.bookInfo.update(null, this.nav);
  }

  getCurrentPDFPage() {
    if (this.book.isSample || !this.pdfManager) return 1;
    const maxState = this.book.totalSheets + 2;
    if (this.book.state === 0) return 1;
    if (this.book.state === maxState) return this.pdfManager.numPages;

    const turned = Math.max(0, this.book.state - 1);
    const p = this.pdfManager.mapSheetToPageNum(turned, 'front');
    return p || 1;
  }

  onBookStateChange(state, maxState) {
    this.toolbar.updateNavigation(state, maxState);
    this.bookInfo.update(this.pdfManager, this.nav);

    const currentP = this.getCurrentPDFPage();
    this.thumbnailPanel.highlightPage(currentP);
    this.flatViewer.syncPage(currentP);
  }

  async handlePDFUpload(file, password = null) {
    this.pendingFile = file;
    this.autoFlip.stop();
    this.notifications.show(`Reading "${file.name}"...`, true);

    try {
      const docInfo = await this.pdfManager.loadDocument(file, file.name, password);
      this.passwordModal.hide();

      this.notifications.show(`Binding 3D hardcover for "${docInfo.fileName}"...`, true);

      await this.book.loadPDF(this.pdfManager);

      // Populate UI panels
      this.toolbar.updateBookTitle(docInfo.fileName, docInfo.numPages);
      this.thumbnailPanel.loadPDF(docInfo.pdfDoc, this.pdfManager.renderer);
      this.flatViewer.setDocument(docInfo.pdfDoc);
      this.bookInfo.update(this.pdfManager, this.nav);

      this.sceneManager.getCameraManager().resetView();

      this.notifications.hide();
      this.notifications.show(`Bound "${docInfo.fileName}" (${docInfo.numPages} pages) — Click to open!`, false, 3200);
    } catch (err) {
      console.error('PDF Load Error:', err);
      const isPassword = err.name === 'PasswordException' || err.message?.includes('password');

      if (isPassword) {
        this.notifications.hide();
        this.passwordModal.show('Password protected document. Please enter password:');
      } else {
        this.notifications.show(err.message || 'Could not load PDF document.', false, 4000, true);
      }
    }
  }

  retryWithPassword(password) {
    if (this.pendingFile) {
      this.handlePDFUpload(this.pendingFile, password);
    }
  }

  initDragAndDrop() {
    const overlay = document.getElementById('drop-overlay');
    let dragCounter = 0;

    window.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dragCounter++;
      overlay?.classList.add('visible');
    });

    window.addEventListener('dragover', (e) => {
      e.preventDefault();
    });

    window.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        overlay?.classList.remove('visible');
      }
    });

    window.addEventListener('drop', (e) => {
      e.preventDefault();
      dragCounter = 0;
      overlay?.classList.remove('visible');

      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        this.handlePDFUpload(e.dataTransfer.files[0]);
      }
    });
  }
}

// Initialize when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  new App();
});
