/**
 * Top & Bottom Toolbar Controller with Zoom & Fixed Angle Controls
 */
export class Toolbar {
  constructor(options) {
    this.book = options.book;
    this.nav = options.navigation;
    this.autoFlip = options.autoFlip;
    this.cameraManager = options.cameraManager;
    this.lightingManager = options.lightingManager;
    this.notifications = options.notifications;

    this.onOpenFile = options.onOpenFile;
    this.onToggleThumbnails = options.onToggleThumbnails;
    this.onToggleInfo = options.onToggleInfo;
    this.onToggleSettings = options.onToggleSettings;
    this.onModeChange = options.onModeChange;

    // DOM Elements - Top Bar
    this.bookNameEl = document.getElementById('book-name');
    this.btnMode3D = document.getElementById('btn-mode-3d');
    this.btnModeFlat = document.getElementById('btn-mode-flat');
    this.btnFullscreen = document.getElementById('btn-fullscreen');
    this.btnThumbs = document.getElementById('btn-thumbnails');
    this.btnInfo = document.getElementById('btn-info');
    this.btnSettings = document.getElementById('btn-settings');
    this.btnTheme = document.getElementById('btn-theme');
    this.btnResetCam = document.getElementById('btn-reset-cam');
    this.pdfInput = document.getElementById('pdf-input');

    // Zoom & Angle Controls
    this.btnZoomIn = document.getElementById('btn-zoom-in');
    this.btnZoomOut = document.getElementById('btn-zoom-out');
    this.btnZoomReset = document.getElementById('btn-zoom-reset');
    this.zoomLevelText = document.getElementById('zoom-level-text');

    this.btnFixAngle = document.getElementById('btn-fix-angle');
    this.btnMoveUp = document.getElementById('btn-move-up');
    this.btnMoveDown = document.getElementById('btn-move-down');

    // Bottom Bar
    this.btnFirst = document.getElementById('btn-first');
    this.btnPrev = document.getElementById('btn-prev');
    this.btnNext = document.getElementById('btn-next');
    this.btnLast = document.getElementById('btn-last');
    this.btnAuto = document.getElementById('btn-auto');
    this.slider = document.getElementById('page-slider');
    this.indicator = document.getElementById('page-indicator');
    this.hintPill = document.getElementById('hint-pill');

    this.initEvents();
  }

  initEvents() {
    // Mode toggles
    this.btnMode3D?.addEventListener('click', () => {
      this.setMode('3d');
    });
    this.btnModeFlat?.addEventListener('click', () => {
      this.setMode('flat');
    });

    // Zoom Controls
    this.btnZoomIn?.addEventListener('click', () => {
      this.cameraManager.zoomIn();
    });
    this.btnZoomOut?.addEventListener('click', () => {
      this.cameraManager.zoomOut();
    });
    this.btnZoomReset?.addEventListener('click', () => {
      this.cameraManager.resetView();
    });

    // Fixed Angle Reading Mode (Pan Up/Down without tilting)
    this.btnFixAngle?.addEventListener('click', () => {
      const locked = this.cameraManager.toggleAngleLock();
      if (locked) {
        this.btnFixAngle.classList.add('active');
        this.btnFixAngle.title = 'Unlock 3D Orbit (Reading Angle is Currently Fixed)';
        this.notifications.show('Reading Angle Fixed: Drag to Move Book Up/Down', false, 2400);
      } else {
        this.btnFixAngle.classList.remove('active');
        this.btnFixAngle.title = 'Fix Reading Angle (Drag to Move Book Up/Down without tilting)';
        this.notifications.show('Free 3D Orbit Mode Restored', false, 2000);
      }
    });

    // Move Up & Down Controls
    this.btnMoveUp?.addEventListener('click', () => {
      this.cameraManager.moveUp(0.45);
    });
    this.btnMoveDown?.addEventListener('click', () => {
      this.cameraManager.moveDown(0.45);
    });

    if (this.cameraManager) {
      this.cameraManager.onZoomChangeCallback = (pct) => {
        this.updateZoomLevel(pct);
      };
    }

    // Fullscreen toggle
    this.btnFullscreen?.addEventListener('click', () => {
      this.toggleFullscreen();
    });

    // Drawer & Modal triggers
    this.btnThumbs?.addEventListener('click', () => this.onToggleThumbnails?.());
    this.btnInfo?.addEventListener('click', () => this.onToggleInfo?.());
    this.btnSettings?.addEventListener('click', () => this.onToggleSettings?.());

    // Theme switcher
    this.btnTheme?.addEventListener('click', () => {
      const preset = this.lightingManager.nextPreset();
      this.notifications.show(`Lighting: ${preset.name}`, false, 1600);
    });

    // Reset Camera
    this.btnResetCam?.addEventListener('click', () => {
      if (this.btnFixAngle && this.cameraManager.isAngleLocked) {
        this.cameraManager.setAngleLock(false);
        this.btnFixAngle.classList.remove('active');
      }
      this.cameraManager.resetView();
    });

    // File Input
    this.pdfInput?.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        this.onOpenFile?.(e.target.files[0]);
        e.target.value = '';
      }
    });

    // Bottom Navigation
    this.btnFirst?.addEventListener('click', () => {
      this.dismissHint();
      this.nav.first();
    });
    this.btnPrev?.addEventListener('click', () => {
      this.dismissHint();
      this.nav.prev();
    });
    this.btnNext?.addEventListener('click', () => {
      this.dismissHint();
      this.nav.next();
    });
    this.btnLast?.addEventListener('click', () => {
      this.dismissHint();
      this.nav.last();
    });

    this.slider?.addEventListener('input', (e) => {
      this.dismissHint();
      this.nav.jumpToState(parseInt(e.target.value, 10));
    });

    this.btnAuto?.addEventListener('click', () => {
      this.dismissHint();
      this.autoFlip.toggle();
    });
  }

  updateZoomLevel(percent) {
    if (this.zoomLevelText) {
      this.zoomLevelText.textContent = `${percent}%`;
    }
  }

  setMode(mode) {
    if (mode === '3d') {
      this.btnMode3D?.classList.add('active');
      this.btnModeFlat?.classList.remove('active');
    } else {
      this.btnModeFlat?.classList.add('active');
      this.btnMode3D?.classList.remove('active');
    }
    this.onModeChange?.(mode);
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      this.btnFullscreen?.classList.add('active');
    } else {
      document.exitFullscreen().catch(() => {});
      this.btnFullscreen?.classList.remove('active');
    }
  }

  updateBookTitle(title, pageCount = null) {
    if (this.bookNameEl) {
      this.bookNameEl.textContent = pageCount ? `${title} (${pageCount} pages)` : title;
    }
  }

  updateNavigation(state, maxState) {
    if (this.slider) {
      this.slider.max = maxState;
      this.slider.value = state;
    }
    if (this.indicator) {
      this.indicator.textContent = this.nav.getLabel();
    }
  }

  updateAutoFlipState(isPlaying) {
    if (this.btnAuto) {
      if (isPlaying) {
        this.btnAuto.classList.add('active');
        this.btnAuto.innerHTML = `<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
      } else {
        this.btnAuto.classList.remove('active');
        this.btnAuto.innerHTML = `<svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
      }
    }
  }

  dismissHint() {
    if (this.hintPill) {
      this.hintPill.style.opacity = '0';
    }
  }
}
