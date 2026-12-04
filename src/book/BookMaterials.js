import * as THREE from 'three';

/**
 * Procedural PBR Textures & Materials for Realistic Hardcover & Paper
 */
export class BookMaterials {
  /**
   * Generates a high-resolution procedural leather texture
   */
  static createLeatherTexture(baseHex = '#1a2738', grainDensity = 7500) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');

    // Base tone
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle leather cell shading
    for (let i = 0; i < grainDensity; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const r = 0.8 + Math.random() * 2.2;
      const isLight = Math.random() > 0.45;
      ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.038)' : 'rgba(0, 0, 0, 0.065)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Micro wrinkle lines
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.035)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 400; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 40, x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 80);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  /**
   * Generates stacked paper edge texture with realistic stratification
   */
  static createPageEdgesTexture(gilded = false) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const baseColor = gilded ? '#d8b065' : '#ece5d8';
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 2) {
      if (gilded) {
        const shade = 180 + Math.floor(Math.random() * 45);
        ctx.fillStyle = `rgba(${shade + 20}, ${shade}, 70, 0.35)`;
      } else {
        const shade = 210 + Math.floor(Math.random() * 30);
        ctx.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade - 16})`;
      }
      ctx.fillRect(0, y, 512, 1.2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  /**
   * Generates classical marbled or geometric endpaper
   */
  static createEndpaperTexture() {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 1024;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#efe7d8';
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle Florentine diamond pattern
    ctx.strokeStyle = 'rgba(168, 134, 84, 0.18)';
    ctx.lineWidth = 1.3;
    const step = 44;
    for (let y = 0; y <= c.height + step; y += step) {
      for (let x = 0; x <= c.width + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + 16, y);
        ctx.lineTo(x, y + 16);
        ctx.lineTo(x - 16, y);
        ctx.closePath();
        ctx.stroke();
      }
    }

    // Spine gradient shadow
    const grad = ctx.createLinearGradient(0, 0, c.width, 0);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.1)');
    grad.addColorStop(0.12, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.88, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Generates desk wood texture
   */
  static createDeskTexture(woodHex = '#382a20') {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');

    ctx.fillStyle = woodHex;
    ctx.fillRect(0, 0, 1024, 1024);

    // Grain lines
    for (let i = 0; i < 460; i++) {
      const y = Math.random() * 1024;
      const h = 1 + Math.random() * 3.5;
      const alpha = 0.03 + Math.random() * 0.06;
      ctx.fillStyle = i % 2 === 0 ? `rgba(0,0,0,${alpha})` : `rgba(255,220,180,${alpha * 0.5})`;
      ctx.fillRect(0, y, 1024, h);
    }

    // Radial vignette
    const grad = ctx.createRadialGradient(512, 512, 120, 512, 512, 560);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  /**
   * Generates sample cover texture
   */
  static createSampleCoverTexture(isBack = false, title = 'CODEX ARCHITECTURA', leatherColor = '#18283b') {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 1200;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 900, 1200);
    bg.addColorStop(0, leatherColor);
    bg.addColorStop(1, '#0b111a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 900, 1200);

    // Subtle grain
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.026)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(Math.random() * 900, Math.random() * 1200, 2, 2);
    }

    // Gold foil border & corners
    ctx.strokeStyle = '#dfb56b';
    ctx.lineWidth = 4;
    ctx.strokeRect(54, 54, 792, 1092);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(72, 72, 756, 1056);

    const corners = [[72, 72], [828, 72], [72, 1128], [828, 1128]];
    ctx.fillStyle = '#dfb56b';
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    if (!isBack) {
      // Sacred geometry emblem
      ctx.save();
      ctx.translate(450, 540);
      ctx.strokeStyle = 'rgba(223, 181, 107, 0.85)';
      ctx.lineWidth = 2.4;
      for (const r of [180, 150, 95, 36]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 36, Math.sin(a) * 36);
        ctx.lineTo(Math.cos(a) * 180, Math.sin(a) * 180);
        ctx.strokeStyle = 'rgba(223, 181, 107, 0.35)';
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = '#f0cc86';
      ctx.textAlign = 'center';
      ctx.font = '600 22px Georgia, serif';
      ctx.fillText('EDITION IV  •  INTERACTIVE VOLUME', 450, 185);

      ctx.font = 'bold 58px Georgia, serif';
      ctx.fillText(title.length > 20 ? title.substring(0, 18) + '...' : title, 450, 280);

      ctx.font = 'italic 23px Georgia, serif';
      ctx.fillStyle = 'rgba(240, 204, 134, 0.88)';
      ctx.fillText('A Realistic 3D Hardcover Reading Experience', 450, 820);

      ctx.font = '500 17px -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillText('CLICK TO OPEN  •  OR DROP ANY PDF', 450, 1030);
    } else {
      ctx.fillStyle = 'rgba(223, 181, 107, 0.85)';
      ctx.textAlign = 'center';
      ctx.font = 'italic 24px Georgia, serif';
      ctx.fillText('“Books are a uniquely portable magic.”', 450, 480);
      ctx.font = '500 17px -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillText('PDF TO 3D BOOK ENGINE', 450, 1040);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Generates sample interior page texture
   */
  static createSamplePageTexture(pageNum) {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 1200;
    const ctx = c.getContext('2d');

    // Warm archival paper
    ctx.fillStyle = '#fbf7ef';
    ctx.fillRect(0, 0, 900, 1200);

    // Subtle paper fibers
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(130, 110, 80, 0.025)' : 'rgba(0, 0, 0, 0.015)';
      ctx.fillRect(Math.random() * 900, Math.random() * 1200, 3, 1);
    }

    // Spine shadow
    const isRightPage = pageNum % 2 === 1;
    const spineGrad = isRightPage
      ? ctx.createLinearGradient(0, 0, 110, 0)
      : ctx.createLinearGradient(900, 0, 790, 0);
    spineGrad.addColorStop(0, 'rgba(35, 25, 12, 0.16)');
    spineGrad.addColorStop(1, 'rgba(35, 25, 12, 0)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(0, 0, 900, 1200);

    // Rules
    ctx.strokeStyle = 'rgba(160, 130, 82, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(85, 105);
    ctx.lineTo(815, 105);
    ctx.moveTo(85, 1105);
    ctx.lineTo(815, 1105);
    ctx.stroke();

    ctx.fillStyle = '#8b7350';
    ctx.font = '600 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CODEX ARCHITECTURA', 450, 86);
    ctx.fillText(`—  ${pageNum}  —`, 450, 1142);

    const pagesData = [
      {
        kicker: 'CHAPTER I',
        title: 'The Tactile Illusion',
        lines: [
          'Digital documents often flatten the rich physicality of reading into an',
          'endless vertical scroll. Yet the human mind thrives on spatial anchors—the',
          'tactile curl of paper, the reassuring weight of turned leaves, and',
          'the soft fall of ambient light across archival fibers.',
          '',
          'Our realistic 3D engine reconstructs ordinary PDF documents into physically',
          'grounded hardcover volumes with real-time curvature, PCF soft shadows,',
          'and dual-sided PBR page rendering.'
        ]
      },
      {
        kicker: 'PLATE I',
        title: 'Aerodynamic Curvature',
        lines: [
          'A physical sheet of paper never behaves like a rigid planar polygon.',
          'As your fingers turn a page, tension creates an organic wave trailing',
          'toward the outer edge while the spine stays firmly bound.',
          '',
          'In this upgraded engine, high-density vertex matrices deform at 60 fps',
          'using continuous sinusoidal bell curves, non-linear paper lag, and',
          'micro-separation offsets that completely eliminate visual Z-fighting.'
        ]
      },
      {
        kicker: 'CHAPTER II',
        title: 'Drop Any PDF to Begin',
        lines: [
          'Transform your own PDFs into this tactile 3D reading experience.',
          'Click "Open PDF" in the top bar or drag and drop any PDF file onto the canvas.',
          '',
          '• Automatic aspect ratio calculation for portrait or landscape sheets',
          '• High-resolution vector-quality page rasterization via PDF.js',
          '• Reference-counted LRU texture caching for multi-hundred page documents',
          '• Interactive page slider, thumbnail previews, and auto-flip mode'
        ]
      },
      {
        kicker: 'COLOPHON',
        title: 'Production Architecture',
        lines: [
          'Engineered with modern Three.js, ES6 modules, and responsive controls.',
          'Features 5 lighting presets, customizable leather tones, gold foil trims,',
          '2D Flat Reading Mode, and touch gesture support.',
          '',
          'Enjoy reading in three dimensions.'
        ]
      }
    ];

    const data = pagesData[(pageNum - 1) % pagesData.length];

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9c783f';
    ctx.font = '700 17px -apple-system, sans-serif';
    ctx.fillText(data.kicker, 95, 185);

    ctx.fillStyle = '#1b222c';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText(data.title, 95, 240);

    ctx.fillStyle = '#2c3038';
    ctx.font = '24px Georgia, serif';
    let y = 330;
    for (const line of data.lines) {
      ctx.fillText(line, 95, y);
      y += 42;
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}

