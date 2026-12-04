import * as THREE from 'three';

/**
 * High-fidelity PDF.js Page to Three.js CanvasTexture Renderer
 */
export class PDFRenderer {
  constructor(renderer) {
    this.threeRenderer = renderer;
    this.maxAnisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  }

  /**
   * Render a PDF page onto a THREE.CanvasTexture
   */
  async renderPageToTexture(pdfDoc, pageNum, maxDim = 1400) {
    const page = await pdfDoc.getPage(pageNum);
    const unscaledVp = page.getViewport({ scale: 1.0 });

    // Calculate scale to achieve crisp resolution without exhausting GPU memory
    const maxViewportDim = Math.max(unscaledVp.width, unscaledVp.height);
    const scale = Math.min(2.5, maxDim / maxViewportDim);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d', { alpha: false });

    // Archival crisp paper base
    ctx.fillStyle = '#fdfbf7';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Render actual PDF page content
    const renderContext = {
      canvasContext: ctx,
      viewport: viewport
    };

    await page.render(renderContext).promise;

    // Realistic spine shading:
    // Left pages (even page numbers) have spine on right edge
    // Right pages (odd page numbers) have spine on left edge
    const isRightPage = pageNum % 2 === 1;
    const spineWidth = Math.round(canvas.width * 0.12);

    const grad = isRightPage
      ? ctx.createLinearGradient(0, 0, spineWidth, 0)
      : ctx.createLinearGradient(canvas.width, 0, canvas.width - spineWidth, 0);

    grad.addColorStop(0, 'rgba(22, 16, 8, 0.18)');
    grad.addColorStop(0.35, 'rgba(22, 16, 8, 0.07)');
    grad.addColorStop(1, 'rgba(22, 16, 8, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle edge vignette
    const edgeGrad = ctx.createLinearGradient(
      isRightPage ? canvas.width - 24 : 0, 0,
      isRightPage ? canvas.width : 24, 0
    );
    edgeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0.05)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.maxAnisotropy;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;

    return texture;
  }

  /**
   * Render thumbnail image for fast drawer preview
   */
  async renderThumbnail(pdfDoc, pageNum, thumbWidth = 140) {
    try {
      const page = await pdfDoc.getPage(pageNum);
      const vp0 = page.getViewport({ scale: 1.0 });
      const scale = thumbWidth / vp0.width;
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
      return canvas.toDataURL('image/jpeg', 0.82);
    } catch (err) {
      console.warn(`Failed to render thumbnail for page ${pageNum}`, err);
      return null;
    }
  }
}

