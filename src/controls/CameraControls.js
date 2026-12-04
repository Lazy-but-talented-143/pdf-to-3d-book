import * as THREE from 'three';

/**
 * Click-to-turn raycaster & OrbitControls interaction separator
 */
export class CameraControls {
  constructor(domElement, camera, book, onPageAction) {
    this.domElement = domElement;
    this.camera = camera;
    this.book = book;
    this.onPageAction = onPageAction; // callback('next' | 'prev' | 'open')

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.downPos = { x: 0, y: 0 };
    this.downTime = 0;

    this.initEvents();
  }

  initEvents() {
    this.domElement.addEventListener('pointerdown', (e) => {
      this.downPos = { x: e.clientX, y: e.clientY };
      this.downTime = performance.now();
    });

    this.domElement.addEventListener('pointerup', (e) => {
      const dx = e.clientX - this.downPos.x;
      const dy = e.clientY - this.downPos.y;
      const dist = Math.hypot(dx, dy);
      const elapsed = performance.now() - this.downTime;

      // If user moved more than 7px or held mouse down for > 500ms, it's orbit/pan, not a click
      if (dist > 7 || elapsed > 500) return;

      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);

      if (!this.book || !this.book.root) return;

      const hits = this.raycaster.intersectObjects(this.book.root.children, true);
      if (hits.length > 0) {
        const hitPoint = hits[0].point;
        const localX = hitPoint.x - this.book.root.position.x;

        if (this.book.state === 0) {
          // Closed front: click opens the book
          this.onPageAction('open');
        } else if (this.book.state === this.book.totalSheets + 2) {
          // Closed back: click opens back
          this.onPageAction('prev');
        } else {
          // Open spread: right half moves forward, left half moves backward
          if (localX >= 0) {
            this.onPageAction('next');
          } else {
            this.onPageAction('prev');
          }
        }
      }
    });

    // Touch swipe support for mobile
    let touchStartX = 0;
    this.domElement.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
      }
    }, { passive: true });

    this.domElement.addEventListener('touchend', (e) => {
      if (e.changedTouches.length === 1) {
        const diffX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(diffX) > 60) {
          if (diffX < 0) {
            this.onPageAction('next');
          } else {
            this.onPageAction('prev');
          }
        }
      }
    }, { passive: true });
  }
}

