# PDF to Realistic 3D Book Studio

An interactive, high-fidelity WebGL application that transforms PDF documents into realistic 3D hardcover books with natural paper physics, physically-based materials, and responsive desktop and mobile controls.

---

## 📖 Key Upgrades & Features

### 1. Realistic Hardcover & Dynamic Spine
- **Physically Convincing Hardcover**: Realistic thickness, outer overhangs, and corner metal protectors (gold or silver).
- **Correct Back Cover Orientation**: Face 3 UVs are inverted so the back cover is right-side up and readable from left to right when closed.
- **Dynamic PDF Back Cover Binding**: For multi-page PDFs ($N \ge 2$), the actual last page of the PDF is rendered in high resolution and bound to the back cover.
- **Dynamic Curved Spine**: Replaced the previous flat box with a rounded curved cylindrical spine mesh that adapts in real time, rotating and lowering as the book opens.
- **Embossed Spine Ribs**: Gold and silver decorative foil bands along the spine catch specular highlights.
- **Inside Endpapers**: High-resolution Florentine patterned archival endpaper with gradient spine shading.

### 2. Upgraded Aerodynamic Page Deformation
- **60 FPS Vertex Matrix Engine**: 32x12 subdivided grid computed with natural aerodynamic trailing wave and non-linear paper lag.
- **Z-Fighting Elimination**: Dual-side plane geometries with normal-direction micro-separation ($\epsilon = 0.0016$).
- **Gull-Wing Resting Curve**: Realistic open-book rest curvature with spine anchoring.
- **Dual-Sided Pages**: Back geometry UVs are automatically inverted so text on the verso page reads legibly.

### 3. Ergonomic Reading Controls: Zoom & Fixed Angle Pan
- **Top Bar Zoom Controller**:
  - `Zoom Out (-)`: Smoothly dollies the camera out.
  - `Zoom Level (100%)`: Live percentage readout; click to reset zoom.
  - `Zoom In (+)`: Smoothly dollies the camera closer for reading fine text.
- **Fix Reading Angle Mode (`🔒`)**:
  - Aligns the camera into a straight-on, ergonomic reading view.
  - Locks rotation (`controls.enableRotate = false`) so dragging with mouse/finger pans the book smoothly up and down across the desk without tilting or changing the angle.
- **Move Book Up (`↑`) & Down (`↓`)**:
  - Dedicated buttons in the top bar to nudge reading position.
  - Keyboard shortcuts: `Arrow Up` and `Arrow Down` nudge view up/down.

### 4. Advanced PDF Engine & Concurrency Fixes
- **Concurrent Request Deduplication**: Shared promises eliminate previous race conditions where multiple requests targeting the same page lost callbacks.
- **Reference-Aware LRU Texture Cache**: Active, visible textures on screen have an active reference count and are never evicted or prematurely disposed by the LRU manager.
- **Aspect Ratio Detection**: Automatically calculates physical book width and height to fit portrait, landscape, and square documents without distortion.
- **Password Protected PDF Handling**: Built-in glassmorphic password modal to unlock encrypted documents.
- **Single, Odd & Even Page PDF Handling**: Clean page-to-physical mapping prevents skipped or duplicated sheets.

### 5. Reading Modes & Interface
- **3D Book Mode**: Full interactive 3D hardcover book on an archival studio desk.
- **2D Flat PDF Mode**: Distraction-free, vector-crisp 2D document viewer with zoom in/out/100% and synchronized page tracking.
- **Fullscreen Mode**: One-click distraction-free reading.
- **Thumbnail Panel**: Left drawer with progressive preview cards and direct jump navigation.
- **Document Properties Drawer**: Inspect title, filename, dimensions, file size, page count, and real-time reading progress percentage.
- **Customization Modal**:
  - 5 Leather presets (*Midnight Blue*, *Classic Leather*, *Vintage Brown*, *Modern Black*, *Elegant Burgundy*) plus custom color picker.
  - Foil accent selector (*Gold*, *Silver*, *Bronze*).
  - 5 Studio environment lighting moods (*Warm Library*, *Bright Studio*, *Midnight Desk*, *Minimal White Studio*, *Vintage Reading Room*).
  - Adjustable auto-flip interval (1.0s to 5.0s).

---

## 📁 Modular Project Architecture

```text
pdf-to-3d-book/
│
├── index.html                  # Main application markup & import map
├── package.json                # Dependencies and scripts (Vite, Three.js)
├── vite.config.js              # Bundler configuration
├── README.md                   # Complete documentation
│
├── public/
│   └── tests/                  # Automated test PDFs (1-page, 2-page, odd, landscape, etc.)
│
└── src/
    ├── main.js                 # App orchestrator & event bus
    │
    ├── core/
    │   ├── SceneManager.js     # Three.js scene, desk mesh & 60fps loop
    │   ├── CameraManager.js    # PerspectiveCamera, zoom, angle lock & framing
    │   ├── LightingManager.js  # Key light (PCF shadows), rim light, hemi light & dust
    │   └── Renderer.js         # WebGLRenderer, ACES tone mapping & shadow maps
    │
    ├── book/
    │   ├── Book3D.js           # Book master class, coordinates state & components
    │   ├── BookCover.js        # Hardcover boards, metal corner guards & dynamic spine
    │   ├── BookMaterials.js    # Procedural PBR leather, paper edges, desk & sample art
    │   ├── PageFlipEngine.js   # Real-time aerodynamic mesh deformation & sheet pooling
    │   └── PageStack.js        # Left & right paper stack thickness blocks
    │
    ├── pdf/
    │   ├── PDFManager.js       # Lifecycle, metadata, page mapping & prefetching
    │   ├── PDFRenderer.js      # PDF.js rasterization, spine shading & thumbnails
    │   ├── TextureCache.js     # Reference-aware LRU cache & promise deduplication
    │   └── PDFValidator.js     # File integrity checks & error parsing
    │
    ├── controls/
    │   ├── Navigation.js       # Next/prev/first/last, page jump & keyboard shortcuts
    │   ├── CameraControls.js   # OrbitControls & raycasting click-to-turn separation
    │   └── AutoFlip.js         # Autoplay state machine & configurable intervals
    │
    ├── ui/
    │   ├── Toolbar.js          # Top & bottom glassmorphic navigation HUD
    │   ├── ThumbnailPanel.js   # Lazy-loading thumbnail preview sidebar
    │   ├── BookInfo.js         # Document properties & reading progress
    │   ├── SettingsModal.js    # Presets, color pickers, foil & speed controls
    │   ├── FlatViewer.js       # Synchronized 2D reader overlay with zoom
    │   ├── PasswordModal.js    # Password prompt for encrypted files
    │   └── Notifications.js    # Glassmorphic toast notification manager
    │
    └── styles/
        ├── main.css            # Design tokens, variables & typography
        ├── components.css      # Glassmorphic panels, drawers & modals
        └── responsive.css      # Mobile & tablet touch adaptations
```

---

## 🚀 Getting Started

### Installation
```bash
npm install
```

### Running Locally (Development Server)
```bash
npm run dev
```
Open your browser at `http://localhost:3000`.

### Building for Production
```bash
npm run build
npm run preview
```

### Running Without Node.js (Direct Static Server)
```bash
# Python 3
python -m http.server 8000
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| **Right Arrow (`→`)** | Turn to Next Page / Spread |
| **Left Arrow (`←`)** | Turn to Previous Page / Spread |
| **Up Arrow (`↑`)** | Move Book Up (without tilting) |
| **Down Arrow (`↓`)** | Move Book Down (without tilting) |
| **`+` or `=`** | Zoom In |
| **`-` or `_`** | Zoom Out |
| **`0`** | Reset Zoom & Framing (100%) |
| **Home** | Jump to Front Hardcover |
| **End** | Jump to Back Hardcover |
| **Spacebar** | Toggle Auto-Flip Play / Pause |
| **Esc** | Close active modals & drawers |
