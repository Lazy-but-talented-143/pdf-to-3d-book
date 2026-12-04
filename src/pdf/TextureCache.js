/**
 * Reference-aware LRU Texture Cache with Promise Deduplication.
 * Eliminates concurrent render race conditions and avoids disposing active textures.
 */
export class TextureCache {
  constructor(maxSize = 24) {
    this.maxSize = maxSize;
    this.cache = new Map(); // pageNum -> { texture, refCount, lastUsed }
    this.pending = new Map(); // pageNum -> Promise<THREE.Texture>
  }

  /**
   * Request a texture. If cached, marks used and returns.
   * If currently rendering, waits for existing promise.
   * Otherwise, calls renderFn() and caches the result.
   */
  async get(pageNum, renderFn) {
    // 1. In cache?
    if (this.cache.has(pageNum)) {
      const entry = this.cache.get(pageNum);
      entry.lastUsed = Date.now();
      return entry.texture;
    }

    // 2. Already rendering? Wait for existing promise
    if (this.pending.has(pageNum)) {
      return await this.pending.get(pageNum);
    }

    // 3. Kick off rendering and store shared promise
    const promise = (async () => {
      try {
        const texture = await renderFn(pageNum);
        if (texture) {
          this.set(pageNum, texture);
        }
        return texture;
      } finally {
        this.pending.delete(pageNum);
      }
    })();

    this.pending.set(pageNum, promise);
    return await promise;
  }

  set(pageNum, texture) {
    if (this.cache.has(pageNum)) {
      const entry = this.cache.get(pageNum);
      entry.texture = texture;
      entry.lastUsed = Date.now();
      return;
    }

    // Evict least-recently-used texture with refCount == 0
    if (this.cache.size >= this.maxSize) {
      this.evictOne();
    }

    this.cache.set(pageNum, {
      texture,
      refCount: 0,
      lastUsed: Date.now()
    });
  }

  retain(pageNum) {
    if (this.cache.has(pageNum)) {
      this.cache.get(pageNum).refCount++;
    }
  }

  release(pageNum) {
    if (this.cache.has(pageNum)) {
      const entry = this.cache.get(pageNum);
      entry.refCount = Math.max(0, entry.refCount - 1);
    }
  }

  evictOne() {
    let oldestKey = null;
    let oldestTime = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.refCount === 0 && entry.lastUsed < oldestTime) {
        oldestTime = entry.lastUsed;
        oldestKey = key;
      }
    }

    if (oldestKey !== null) {
      const entry = this.cache.get(oldestKey);
      if (entry.texture && typeof entry.texture.dispose === 'function') {
        entry.texture.dispose();
      }
      this.cache.delete(oldestKey);
    }
  }

  has(pageNum) {
    return this.cache.has(pageNum);
  }

  clear() {
    for (const entry of this.cache.values()) {
      if (entry.texture && typeof entry.texture.dispose === 'function') {
        entry.texture.dispose();
      }
    }
    this.cache.clear();
    this.pending.clear();
  }
}

