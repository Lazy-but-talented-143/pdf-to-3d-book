/**
 * Auto-Flip Playback Controller
 */
export class AutoFlip {
  constructor(navigation, onPlayStateChange) {
    this.nav = navigation;
    this.onPlayStateChange = onPlayStateChange;

    this.isPlaying = false;
    this.timer = null;
    this.intervalMs = 2000;
    this.loop = true;
  }

  setSpeed(seconds) {
    this.intervalMs = Math.max(800, seconds * 1000);
    if (this.isPlaying) {
      this.stop();
      this.play();
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.play();
    }
  }

  play() {
    if (this.isPlaying) return;
    this.isPlaying = true;

    const maxState = this.nav.book.totalSheets + 2;
    // If at back cover, loop back to front cover immediately
    if (this.nav.book.state >= maxState) {
      this.nav.first();
    }

    this.timer = setInterval(() => {
      const max = this.nav.book.totalSheets + 2;
      if (this.nav.book.state < max) {
        this.nav.next();
      } else {
        if (this.loop) {
          this.nav.first();
        } else {
          this.stop();
        }
      }
    }, this.intervalMs);

    if (this.onPlayStateChange) {
      this.onPlayStateChange(true);
    }
  }

  stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.onPlayStateChange) {
      this.onPlayStateChange(false);
    }
  }
}

