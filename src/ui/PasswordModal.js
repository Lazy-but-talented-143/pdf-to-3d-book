/**
 * Password Prompt Modal for Encrypted PDFs
 */
export class PasswordModal {
  constructor(onSubmit, onCancel) {
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;

    this.backdrop = document.getElementById('password-modal');
    this.input = document.getElementById('password-input');
    this.errorMsg = document.getElementById('password-error');
    this.btnSubmit = document.getElementById('password-submit');
    this.btnCancel = document.getElementById('password-cancel');

    this.initEvents();
  }

  initEvents() {
    if (!this.backdrop) return;

    this.btnSubmit?.addEventListener('click', () => {
      const val = this.input.value;
      if (this.onSubmit) this.onSubmit(val);
    });

    this.input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = this.input.value;
        if (this.onSubmit) this.onSubmit(val);
      }
    });

    this.btnCancel?.addEventListener('click', () => {
      this.hide();
      if (this.onCancel) this.onCancel();
    });
  }

  show(errorMessage = '') {
    if (!this.backdrop) return;
    this.input.value = '';
    if (this.errorMsg) {
      this.errorMsg.textContent = errorMessage;
      this.errorMsg.style.display = errorMessage ? 'block' : 'none';
    }
    this.backdrop.classList.add('open');
    this.input.focus();
  }

  hide() {
    if (this.backdrop) {
      this.backdrop.classList.remove('open');
    }
  }
}

