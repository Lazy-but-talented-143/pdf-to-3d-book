/**
 * Book & Environment Customization Modal
 */
export class SettingsModal {
  static PRESETS = [
    { name: 'Midnight Blue', color: '#18283b', foil: 0xdfb56b },
    { name: 'Classic Leather', color: '#3d2516', foil: 0xdfb56b },
    { name: 'Vintage Brown', color: '#4a2f1b', foil: 0xdfb56b },
    { name: 'Modern Black', color: '#16171a', foil: 0xd8dbe2 },
    { name: 'Elegant Burgundy', color: '#3f181c', foil: 0xdfb56b }
  ];

  constructor(book, lightingManager, autoFlip) {
    this.book = book;
    this.lighting = lightingManager;
    this.autoFlip = autoFlip;

    this.modal = document.getElementById('settings-modal');
    this.btnClose = document.getElementById('btn-close-settings');
    this.presetsContainer = document.getElementById('cover-presets-container');
    this.customColorInput = document.getElementById('cover-custom-color');
    this.foilSelect = document.getElementById('foil-select');
    this.envSelect = document.getElementById('env-select');
    this.speedSlider = document.getElementById('flip-speed-slider');
    this.speedLabel = document.getElementById('flip-speed-label');

    this.initEvents();
  }

  initEvents() {
    this.btnClose?.addEventListener('click', () => this.hide());
    this.modal?.addEventListener('click', (e) => {
      if (e.target === this.modal) this.hide();
    });

    // Populate cover presets
    if (this.presetsContainer) {
      this.presetsContainer.innerHTML = '';
      SettingsModal.PRESETS.forEach(preset => {
        const chip = document.createElement('button');
        chip.className = 'preset-chip';
        chip.innerHTML = `<span class="color-dot" style="background:${preset.color}"></span>${preset.name}`;
        chip.addEventListener('click', () => {
          this.applyCoverPreset(preset);
        });
        this.presetsContainer.appendChild(chip);
      });
    }

    // Custom color picker
    this.customColorInput?.addEventListener('input', (e) => {
      this.book.setCoverColor(e.target.value);
    });

    // Gold / Silver Foil
    this.foilSelect?.addEventListener('change', (e) => {
      const hex = parseInt(e.target.value, 16);
      this.book.setFoilColor(hex);
    });

    // Environment Lighting Preset
    this.envSelect?.addEventListener('change', (e) => {
      const idx = parseInt(e.target.value, 10);
      this.lighting.applyPreset(idx);
    });

    // Flip speed slider
    this.speedSlider?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      if (this.speedLabel) this.speedLabel.textContent = `${val.toFixed(1)}s`;
      this.autoFlip.setSpeed(val);
    });
  }

  applyCoverPreset(preset) {
    this.book.setCoverColor(preset.color);
    this.book.setFoilColor(preset.foil);
    if (this.customColorInput) this.customColorInput.value = preset.color;
    if (this.foilSelect) this.foilSelect.value = '0x' + preset.foil.toString(16);
  }

  show() {
    this.modal?.classList.add('open');
  }

  hide() {
    this.modal?.classList.remove('open');
  }

  toggle() {
    this.modal?.classList.toggle('open');
  }
}

