/**
 * Non-blocking Glassmorphic Toast Notifications
 */
export class Notifications {
  constructor() {
    this.toastEl = document.getElementById('toast');
    this.textEl = document.getElementById('toast-text');
    this.spinnerEl = document.getElementById('toast-spinner');
    this.dismissTimeout = null;
  }

  show(message, loading = false, durationMs = 0, isError = false) {
    if (!this.toastEl || !this.textEl) return;

    if (this.dismissTimeout) {
      clearTimeout(this.dismissTimeout);
      this.dismissTimeout = null;
    }

    this.textEl.textContent = message;
    if (this.spinnerEl) {
      this.spinnerEl.style.display = loading ? 'block' : 'none';
    }

    if (isError) {
      this.toastEl.classList.add('error');
    } else {
      this.toastEl.classList.remove('error');
    }

    this.toastEl.classList.add('visible');

    if (durationMs > 0) {
      this.dismissTimeout = setTimeout(() => {
        this.hide();
      }, durationMs);
    }
  }

  hide() {
    if (this.toastEl) {
      this.toastEl.classList.remove('visible');
    }
  }
}

