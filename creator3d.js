/**
 * Sztuka Dekoracji — Silnik Kreatora 3D Dekoracji
 * Obsługuje dwa tryby:
 * 1. Three.js WebGL PBR (gdy dostępna biblioteka THREE i WebGL)
 * 2. Wbudowany silnik 3D Canvas 2D (działa w 100% offline i bez WebGL)
 */
(function () {
  'use strict';

  function hexToRgb(hex) {
    const clean = String(hex || '#EDE6DA').replace('#', '').trim();
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, 'E').slice(0, 6);
    const num = parseInt(full, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function rgbToHex(r, g, b) {
    const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
    return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  function shadeHex(hex, factor) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHex(r * factor, g * factor, b * factor);
  }

  function getMoodPalette(lighting, surface) {
    if (lighting === 'wieczor') {
      return {
        bgTop: '#241E1A',
        bgBottom: '#3A3028',
        floor: surface === 'dab' ? '#4C3625' : surface === 'len' ? '#6D6458' : '#3E3630',
        ambient: 0.42,
        keyColor: '#FFDCB0',
        keyInt: 1.05,
        rimColor: '#BFA176',
        rimInt: 0.55,
        candleBoost: 1.45,
        fog: '#2B231D'
      };
    }
    if (lighting === 'galeria') {
      return {
        bgTop: '#E7DDD0',
        bgBottom: '#D6C6B2',
        floor: surface === 'dab' ? '#8B6849' : surface === 'len' ? '#CFC5B6' : '#DDD2C2',
        ambient: 0.58,
        keyColor: '#FFF1DB',
        keyInt: 1.28,
        rimColor: '#E5CFAF',
        rimInt: 0.48,
        candleBoost: 1.15,
        fog: '#DFD2C0'
      };
    }
    // studio
    return {
      bgTop: '#F3EFE9',
      bgBottom: '#E3DCD1',
      floor: surface === 'dab' ? '#A37F5C' : surface === 'len' ? '#DDD6C9' : '#EAE4DA',
      ambient: 0.72,
      keyColor: '#FFFBF3',
      keyInt: 1.18,
      rimColor: '#F5EFE4',
      rimInt: 0.45,
      candleBoost: 0.9,
      fog: '#EAE4DA'
    };
  }

  // =========================================================================
  // Wspólne profile brył obrotowych (Lathe profiles) — używane przez oba silniki
  // =========================================================================
  function getProfile(shapeId) {
    switch (shapeId) {
      case 'amfora':
        return [
          [0.0, 0.0],
          [0.24, 0.0],
          [0.27, 0.05],
          [0.22, 0.14],
          [0.34, 0.36],
          [0.43, 0.62],
          [0.38, 0.88],
          [0.20, 1.08],
          [0.18, 1.22],
          [0.27, 1.32],
          [0.23, 1.34],
          [0.15, 1.22]
        ];
      case 'kolumna':
        return [
          [0.0, 0.0],
          [0.35, 0.0],
          [0.37, 0.06],
          [0.32, 0.11],
          [0.31, 0.70],
          [0.32, 1.34],
          [0.36, 1.40],
          [0.34, 1.43],
          [0.26, 1.41],
          [0.25, 1.24]
        ];
      case 'kula':
        return [
          [0.0, 0.0],
          [0.28, 0.0],
          [0.46, 0.14],
          [0.57, 0.38],
          [0.56, 0.62],
          [0.42, 0.81],
          [0.23, 0.89],
          [0.26, 0.96],
          [0.21, 0.97],
          [0.18, 0.86]
        ];
      case 'misa':
        return [
          [0.0, 0.0],
          [0.32, 0.0],
          [0.30, 0.07],
          [0.22, 0.18],
          [0.24, 0.25],
          [0.58, 0.36],
          [0.77, 0.49],
          [0.78, 0.56],
          [0.71, 0.57],
          [0.52, 0.43],
          [0.20, 0.35],
          [0.0, 0.34]
        ];
      default:
        return [
          [0.0, 0.0],
          [0.28, 0.0],
          [0.3, 0.8],
          [0.22, 1.0]
        ];
    }
  }

  function getPedestalHeight(pedestalId) {
    if (pedestalId === 'orzech') return 0.11;
    if (pedestalId === 'marmur') return 0.24;
    if (pedestalId === 'pierscien') return 0.06;
    return 0;
  }

  function getShapeRim(shapeId) {
    if (shapeId === 'amfora') return { y: 1.24, r: 0.14 };
    if (shapeId === 'kolumna') return { y: 1.30, r: 0.23 };
    if (shapeId === 'kula') return { y: 0.88, r: 0.17 };
    if (shapeId === 'misa') return { y: 0.38, r: 0.46 };
    if (shapeId === 'swieczniki') return { y: 0.92, r: 0.12 };
    return { y: 0.14, r: 0.18 };
  }

  // =========================================================================
  // Generator proceduralnych tekstur Canvas (dla Three.js)
  // =========================================================================
  function createProceduralBump(kind) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);

    if (kind === 'travertine' || kind === 'stone') {
      for (let i = 0; i < 90; i++) {
        const y = Math.random() * 256;
        const h = 1 + Math.random() * 4;
        const v = kind === 'travertine' ? 95 + Math.random() * 75 : 105 + Math.random() * 55;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.globalAlpha = 0.22;
        ctx.fillRect(0, y, 256, h);
      }
      for (let i = 0; i < 1200; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const v = 55 + Math.random() * 140;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(x, y, kind === 'travertine' ? 2 + Math.random() * 5 : 2, 1.5);
      }
    } else if (kind === 'brushed') {
      for (let y = 0; y < 256; y++) {
        const v = 105 + Math.random() * 48;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(0, y, 256, 1);
      }
    } else if (kind === 'clay' || kind === 'speckle') {
      for (let y = 0; y < 256; y += 3) {
        const v = 115 + Math.sin(y * 0.22) * 14;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.globalAlpha = kind === 'clay' ? 0.35 : 0.14;
        ctx.fillRect(0, y, 256, 2);
      }
      for (let i = 0; i < 1800; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const v = 70 + Math.random() * 120;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.globalAlpha = 0.32;
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
    ctx.globalAlpha = 1;
    return c;
  }

  function createSurfaceTexture(kind) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    if (kind === 'dab' || kind === 'orzech') {
      const base = kind === 'orzech' ? '#5B3D28' : '#B4916D';
      const dark = kind === 'orzech' ? '#3B2516' : '#8A6746';
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 160; i++) {
        const y = (i / 160) * 512;
        ctx.strokeStyle = dark;
        ctx.globalAlpha = 0.1 + Math.random() * 0.22;
        ctx.lineWidth = 1 + Math.random() * 3.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= 512; x += 64) {
          ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 0.3) * 4);
        }
        ctx.stroke();
      }
    } else if (kind === 'len') {
      ctx.fillStyle = '#DBD3C6';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#C4B9A9';
      ctx.lineWidth = 1;
      for (let i = 0; i < 512; i += 4) {
        ctx.globalAlpha = 0.18 + (i % 8 === 0 ? 0.1 : 0);
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    } else if (kind === 'marmur') {
      ctx.fillStyle = '#DDD3C3';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 36; i++) {
        ctx.strokeStyle = i % 3 === 0 ? '#A99C8A' : '#C9BCA9';
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 1 + Math.random() * 4;
        ctx.beginPath();
        let y = Math.random() * 512;
        ctx.moveTo(0, y);
        for (let x = 32; x <= 512; x += 32) {
          y += (Math.random() - 0.5) * 26;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#EAE4DA';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#DFD8CC' : '#F4F0E9';
        ctx.globalAlpha = 0.25;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
      }
    }
    ctx.globalAlpha = 1;
    return c;
  }

  function createPlaqueCanvas(text) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 140;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 512, 140);
    grad.addColorStop(0, '#CFAF74');
    grad.addColorStop(0.5, '#B58F50');
    grad.addColorStop(1, '#8F6D36');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 140);

    // Subtelny szlif metalu
    for (let y = 0; y < 140; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, 512, 1);
    }

    // Ramka
    ctx.strokeStyle = 'rgba(42, 30, 14, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 484, 112);

    // Nity
    ctx.fillStyle = '#6D5126';
    [32, 480].forEach(x => {
      ctx.beginPath();
      ctx.arc(x, 70, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Tekst graweru
    ctx.fillStyle = '#2B1F0E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = text.length > 18 ? 30 : text.length > 12 ? 36 : 42;
    ctx.font = `italic 600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(text, 256, 72);

    return c;
  }

  // =========================================================================
  // SILNIK 1: Three.js WebGL PBR
  // =========================================================================
  class ThreeStudioEngine {
    constructor(host, initialConfig) {
      this.host = host;
      this.config = Object.assign({}, initialConfig);
      this.disposed = false;
      this.autoRotate = true;
      this.isDragging = false;
      this.pointerStart = { x: 0, y: 0 };
      this.spherical = { theta: 0.58, phi: 1.20, radius: 5.05 };
      this.targetSpherical = { theta: 0.58, phi: 1.20, radius: 5.05 };
      this.lookTarget = new THREE.Vector3(0, 0.90, 0);
      this.flameMeshes = [];
      this.candleLights = [];
      this.swayGroup = null;
      this.rafId = null;
      this.clock = new THREE.Clock();

      this.initRenderer();
      this.initScene();
      this.bindEvents();
      this.updateConfig(this.config);
      this.animate();
    }

    initRenderer() {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.06;
      }
      if (THREE.sRGBEncoding) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }
      this.host.innerHTML = '';
      this.host.appendChild(this.renderer.domElement);
      this.resize();
    }

    initScene() {
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);

      // Oświetlenie
      this.hemiLight = new THREE.HemisphereLight('#FFFDF8', '#A99C8A', 0.85);
      this.scene.add(this.hemiLight);

      this.keyLight = new THREE.DirectionalLight('#FFFBF3', 1.25);
      this.keyLight.position.set(4.5, 6.2, 4.2);
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.width = 1024;
      this.keyLight.shadow.mapSize.height = 1024;
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 16;
      const d = 2.6;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.scene.add(this.keyLight);

      this.rimLight = new THREE.DirectionalLight('#F2E6D0', 0.55);
      this.rimLight.position.set(-4.0, 3.2, -3.5);
      this.scene.add(this.rimLight);

      // Blat / scena
      const floorGeo = new THREE.CylinderGeometry(4.8, 4.8, 0.18, 64);
      this.floorMat = new THREE.MeshStandardMaterial({
        color: '#EAE4DA',
        roughness: 0.88,
        metalness: 0.02
      });
      this.floorMesh = new THREE.Mesh(floorGeo, this.floorMat);
      this.floorMesh.position.y = -0.09;
      this.floorMesh.receiveShadow = true;
      this.scene.add(this.floorMesh);

      // Miękkie tło studyjne (kopuła z gradientem)
      this.backdropCanvas = document.createElement('canvas');
      this.backdropCanvas.width = 2;
      this.backdropCanvas.height = 256;
      this.backdropTex = new THREE.CanvasTexture(this.backdropCanvas);
      this.scene.background = this.backdropTex;

      this.productRoot = new THREE.Group();
      this.scene.add(this.productRoot);
    }

    updateBackdrop(topHex, bottomHex) {
      const ctx = this.backdropCanvas.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, topHex);
      g.addColorStop(0.65, bottomHex);
      g.addColorStop(1, shadeHex(bottomHex, 0.92));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 2, 256);
      this.backdropTex.needsUpdate = true;
    }

    clearGroup(group) {
      while (group.children.length > 0) {
        const obj = group.children[0];
        group.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
        if (obj.children && obj.children.length) this.clearGroup(obj);
      }
    }

    buildMaterial(config) {
      const matData = (window.SD_DATA.materials.find(m => m.id === config.material)) || window.SD_DATA.materials[0];
      const opts = {
        color: new THREE.Color(config.color || matData.defaultColor),
        roughness: matData.roughness,
        metalness: matData.metalness
      };
      if (matData.bump && matData.bump !== 'smooth') {
        const bumpCanvas = createProceduralBump(matData.bump);
        const tex = new THREE.CanvasTexture(bumpCanvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 2);
        opts.bumpMap = tex;
        opts.bumpScale = matData.bump === 'travertine' ? 0.028 : matData.bump === 'brushed' ? 0.008 : 0.014;
      }
      return new THREE.MeshStandardMaterial(opts);
    }

    buildPedestal(pedestalId, scale) {
      const group = new THREE.Group();
      const baseR = 0.72 * scale;
      if (pedestalId === 'orzech') {
        const tex = new THREE.CanvasTexture(createSurfaceTexture('orzech'));
        const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.04 });
        const tray = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 1.18, baseR * 1.12, 0.08, 48), mat);
        tray.position.y = 0.04;
        tray.castShadow = true;
        tray.receiveShadow = true;
        group.add(tray);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(baseR * 1.15, 0.032, 16, 48), mat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.08;
        rim.castShadow = true;
        group.add(rim);
      } else if (pedestalId === 'marmur') {
        const tex = new THREE.CanvasTexture(createSurfaceTexture('marmur'));
        const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0.04 });
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(baseR * 1.9, 0.24, baseR * 1.9), mat);
        plinth.position.y = 0.12;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        group.add(plinth);
      } else if (pedestalId === 'pierscien') {
        const mat = new THREE.MeshStandardMaterial({ color: '#C29D5B', roughness: 0.28, metalness: 0.88 });
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 1.12, baseR * 1.14, 0.045, 56), mat);
        disc.position.y = 0.0225;
        disc.castShadow = true;
        disc.receiveShadow = true;
        group.add(disc);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(baseR * 1.13, 0.018, 12, 56), mat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.05;
        group.add(ring);
      }
      return group;
    }

    buildShape(shapeId, mat) {
      const group = new THREE.Group();

      if (shapeId === 'amfora') {
        const pts = getProfile('amfora').map(([x, y]) => new THREE.Vector2(x, y));
        const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), mat);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        // Uchwyty amfory
        [-1, 1].forEach(side => {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.17, 1.16, 0),
            new THREE.Vector3(side * 0.42, 1.10, 0),
            new THREE.Vector3(side * 0.50, 0.86, 0),
            new THREE.Vector3(side * 0.37, 0.72, 0)
          ]);
          const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032, 12, false), mat);
          handle.castShadow = true;
          group.add(handle);
        });
      } else if (shapeId === 'kolumna') {
        const pts = getProfile('kolumna').map(([x, y]) => new THREE.Vector2(x, y));
        const geo = new THREE.LatheGeometry(pts, 96);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          if (y > 0.16 && y < 1.32) {
            const angle = Math.atan2(z, x);
            const r = Math.hypot(x, z);
            const flute = Math.cos(angle * 20) * 0.018;
            const nr = r + flute;
            const ratio = r > 0.001 ? nr / r : 1;
            pos.setX(i, x * ratio);
            pos.setZ(i, z * ratio);
          }
        }
        geo.computeVertexNormals();
        const body = new THREE.Mesh(geo, mat);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
      } else if (shapeId === 'kula' || shapeId === 'misa') {
        const pts = getProfile(shapeId).map(([x, y]) => new THREE.Vector2(x, y));
        const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 56), mat);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
      } else if (shapeId === 'swieczniki') {
        const positions = [
          { x: -0.34, z: 0.08, h: 0.68 },
          { x: 0.0, z: -0.14, h: 1.02 },
          { x: 0.34, z: 0.10, h: 0.82 }
        ];
        const brassMat = new THREE.MeshStandardMaterial({ color: '#C5A264', roughness: 0.28, metalness: 0.85 });
        positions.forEach(p => {
          const pts = [
            new THREE.Vector2(0, 0),
            new THREE.Vector2(0.15, 0),
            new THREE.Vector2(0.14, 0.05),
            new THREE.Vector2(0.06, 0.15),
            new THREE.Vector2(0.085, p.h * 0.45),
            new THREE.Vector2(0.048, p.h * 0.80),
            new THREE.Vector2(0.11, p.h * 0.94),
            new THREE.Vector2(0.11, p.h),
            new THREE.Vector2(0.075, p.h)
          ];
          const holder = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), mat);
          holder.position.set(p.x, 0, p.z);
          holder.castShadow = true;
          holder.receiveShadow = true;
          group.add(holder);

          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.024, 24), brassMat);
          collar.position.set(p.x, p.h + 0.008, p.z);
          group.add(collar);
        });
      } else if (shapeId === 'luk') {
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.13, 0.44), mat);
        base.position.y = 0.065;
        base.castShadow = true;
        base.receiveShadow = true;
        group.add(base);

        const archShape = new THREE.Shape();
        archShape.absarc(0, 0.62, 0.46, 0, Math.PI, false);
        archShape.lineTo(-0.46, 0);
        archShape.lineTo(-0.24, 0);
        archShape.lineTo(-0.24, 0.62);
        archShape.absarc(0, 0.62, 0.24, Math.PI, 0, true);
        archShape.lineTo(0.24, 0);
        archShape.lineTo(0.46, 0);
        archShape.closePath();

        const archGeo = new THREE.ExtrudeGeometry(archShape, {
          depth: 0.24,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.02,
          bevelSegments: 4,
          curveSegments: 32
        });
        archGeo.translate(0, 0.12, -0.12);
        const arch = new THREE.Mesh(archGeo, mat);
        arch.castShadow = true;
        arch.receiveShadow = true;
        group.add(arch);
      }

      return group;
    }

    addCandle(parent, x, y, z, height, radius, mood) {
      const waxMat = new THREE.MeshStandardMaterial({ color: '#F5EFE2', roughness: 0.68, metalness: 0.0 });
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, height, 20), waxMat);
      candle.position.set(x, y + height / 2, z);
      candle.castShadow = true;
      parent.add(candle);

      const wick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.04, 6),
        new THREE.MeshBasicMaterial({ color: '#1F1B16' })
      );
      wick.position.set(x, y + height + 0.015, z);
      parent.add(wick);

      const flameMat = new THREE.MeshBasicMaterial({ color: '#FFCF6E' });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.62, 0.13, 12), flameMat);
      flame.position.set(x, y + height + 0.075, z);
      flame.userData = { baseY: flame.position.y, phase: Math.random() * 6.28 };
      parent.add(flame);
      this.flameMeshes.push(flame);

      const light = new THREE.PointLight('#FFBD6A', 0.55 * mood.candleBoost, 3.6);
      light.position.set(x, y + height + 0.14, z);
      light.userData = { baseInt: light.intensity, phase: flame.userData.phase };
      parent.add(light);
      this.candleLights.push(light);
    }

    buildAddon(addonId, shapeId, mood) {
      const group = new THREE.Group();
      this.swayGroup = null;
      const rim = getShapeRim(shapeId);

      if (addonId === 'brak') return group;

      if (addonId === 'pampas') {
        const sway = new THREE.Group();
        sway.position.set(0, rim.y, 0);
        const stemMat = new THREE.MeshStandardMaterial({ color: '#B79C79', roughness: 0.9 });
        const plumeColors = ['#EFE4D1', '#E5D3B8', '#D9C2A1'];
        const count = shapeId === 'misa' ? 7 : 6;
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + 0.25;
          const spread = (shapeId === 'misa' ? 0.34 : 0.26) + (i % 2) * 0.1;
          const h = 0.68 + (i % 3) * 0.16;
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(angle) * 0.04, -0.08, Math.sin(angle) * 0.04),
            new THREE.Vector3(Math.cos(angle) * spread * 0.55, h * 0.52, Math.sin(angle) * spread * 0.55),
            new THREE.Vector3(Math.cos(angle) * spread, h, Math.sin(angle) * spread)
          ]);
          const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.011, 6, false), stemMat);
          sway.add(stem);

          const plumeMat = new THREE.MeshStandardMaterial({
            color: plumeColors[i % plumeColors.length],
            roughness: 0.96
          });
          for (let k = 0; k < 5; k++) {
            const puff = new THREE.Mesh(
              new THREE.SphereGeometry(0.068 - k * 0.008, 10, 10),
              plumeMat
            );
            const t = 0.68 + k * 0.075;
            const pt = curve.getPoint(Math.min(0.99, t));
            puff.position.copy(pt);
            puff.scale.set(0.85, 1.5, 0.85);
            sway.add(puff);
          }
        }
        group.add(sway);
        this.swayGroup = sway;
      } else if (addonId === 'eukaliptus') {
        const sway = new THREE.Group();
        sway.position.set(0, rim.y, 0);
        const stemMat = new THREE.MeshStandardMaterial({ color: '#615644', roughness: 0.9 });
        const leafColors = ['#6D7A62', '#7E8A73', '#5C6952'];
        const count = 6;
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + 0.1;
          const spread = (shapeId === 'misa' ? 0.42 : 0.36) + (i % 2) * 0.08;
          const h = 0.58 + (i % 3) * 0.14;
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(angle) * 0.04, -0.1, Math.sin(angle) * 0.04),
            new THREE.Vector3(Math.cos(angle) * spread * 0.5, h * 0.55, Math.sin(angle) * spread * 0.5),
            new THREE.Vector3(Math.cos(angle) * spread * 1.15, h, Math.sin(angle) * spread * 1.15)
          ]);
          sway.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.01, 6, false), stemMat));
          for (let j = 2; j <= 6; j++) {
            const pt = curve.getPoint(j / 7);
            const leafMat = new THREE.MeshStandardMaterial({
              color: leafColors[(i + j) % leafColors.length],
              roughness: 0.72,
              side: THREE.DoubleSide
            });
            [-1, 1].forEach(side => {
              const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.008, 12), leafMat);
              leaf.position.set(
                pt.x + side * 0.048 * Math.cos(angle + 0.8),
                pt.y + 0.02,
                pt.z + side * 0.048 * Math.sin(angle + 0.8)
              );
              leaf.rotation.set(0.6 + side * 0.3, angle, 0.45 * side);
              sway.add(leaf);
            });
          }
        }
        group.add(sway);
        this.swayGroup = sway;
      } else if (addonId === 'swiece') {
        if (shapeId === 'swieczniki') {
          this.addCandle(group, -0.34, 0.68, 0.08, 0.40, 0.036, mood);
          this.addCandle(group, 0.0, 1.02, -0.14, 0.46, 0.036, mood);
          this.addCandle(group, 0.34, 0.82, 0.10, 0.38, 0.036, mood);
        } else if (shapeId === 'misa') {
          this.addCandle(group, -0.18, 0.35, 0.06, 0.28, 0.065, mood);
          this.addCandle(group, 0.17, 0.35, -0.05, 0.22, 0.058, mood);
          this.addCandle(group, 0.02, 0.35, 0.18, 0.16, 0.05, mood);
        } else if (shapeId === 'luk') {
          this.addCandle(group, -0.06, 0.13, 0.02, 0.24, 0.056, mood);
          this.addCandle(group, 0.11, 0.13, -0.02, 0.17, 0.048, mood);
        } else {
          // Obok wazonu
          this.addCandle(group, 0.56, 0.0, 0.16, 0.32, 0.068, mood);
          this.addCandle(group, 0.38, 0.0, 0.34, 0.21, 0.056, mood);
        }
      } else if (addonId === 'kamienie') {
        const stoneCols = ['#D7CBB9', '#8E887E', '#B5A896', '#5F5A52'];
        const items = shapeId === 'misa'
          ? [
              { x: -0.22, y: 0.46, z: 0.1, r: 0.13 },
              { x: 0.16, y: 0.48, z: -0.08, r: 0.15 },
              { x: 0.04, y: 0.43, z: 0.22, r: 0.11 },
              { x: -0.04, y: 0.56, z: -0.15, r: 0.095 }
            ]
          : [
              { x: 0.48, y: 0.09, z: 0.18, r: 0.11 },
              { x: 0.33, y: 0.075, z: 0.34, r: 0.085 },
              { x: -0.45, y: 0.08, z: 0.22, r: 0.095 }
            ];
        items.forEach((it, idx) => {
          const mat = new THREE.MeshStandardMaterial({
            color: stoneCols[idx % stoneCols.length],
            roughness: 0.84,
            metalness: 0.02
          });
          const sph = new THREE.Mesh(new THREE.SphereGeometry(it.r, 24, 20), mat);
          sph.position.set(it.x, it.y, it.z);
          sph.scale.set(1.12, 0.86, 1.0);
          sph.castShadow = true;
          sph.receiveShadow = true;
          group.add(sph);
        });
      } else if (addonId === 'lampion') {
        const glassMat = new THREE.MeshStandardMaterial({
          color: '#E7E1D7',
          transparent: true,
          opacity: 0.28,
          roughness: 0.12,
          metalness: 0.15,
          depthWrite: false
        });
        const rimMat = new THREE.MeshStandardMaterial({ color: '#B59052', roughness: 0.32, metalness: 0.85 });
        const gx = shapeId === 'misa' ? 0 : shapeId === 'luk' ? 0 : 0.56;
        const gz = shapeId === 'misa' ? 0 : shapeId === 'luk' ? 0 : 0.18;
        const gy = shapeId === 'misa' ? 0.35 : shapeId === 'luk' ? 0.13 : 0.0;
        const h = 0.44;
        const r = 0.155;
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32, 1, true), glassMat);
        glass.position.set(gx, gy + h / 2, gz);
        group.add(glass);

        const bottomRim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 12, 32), rimMat);
        bottomRim.rotation.x = Math.PI / 2;
        bottomRim.position.set(gx, gy + 0.012, gz);
        group.add(bottomRim);

        const topRim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 12, 32), rimMat);
        topRim.rotation.x = Math.PI / 2;
        topRim.position.set(gx, gy + h, gz);
        group.add(topRim);

        this.addCandle(group, gx, gy, gz, 0.20, 0.068, mood);
      }

      return group;
    }

    buildPlaque(text, yOffset, scale) {
      const clean = (text || '').trim();
      if (!clean) return null;
      const group = new THREE.Group();
      const canvas = createPlaqueCanvas(clean);
      const tex = new THREE.CanvasTexture(canvas);
      const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.72 });
      const backMat = new THREE.MeshStandardMaterial({ color: '#9D7A41', roughness: 0.36, metalness: 0.85 });

      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.18, 0.025),
        [backMat, backMat, backMat, backMat, frontMat, backMat]
      );
      plaque.position.set(0, 0.085, 0.62 * scale + (yOffset > 0 ? 0.12 : 0.02));
      plaque.rotation.x = -0.26;
      plaque.castShadow = true;
      group.add(plaque);
      return group;
    }

    updateConfig(newConfig) {
      this.config = Object.assign({}, this.config, newConfig);
      const cfg = this.config;
      const mood = getMoodPalette(cfg.lighting, cfg.surface);
      const sizeObj = window.SD_DATA.sizes.find(s => s.id === cfg.size) || window.SD_DATA.sizes[1];
      const scale = sizeObj.scale;

      // Środowisko
      this.updateBackdrop(mood.bgTop, mood.bgBottom);
      this.hemiLight.intensity = mood.ambient * 1.15;
      this.keyLight.color.set(mood.keyColor);
      this.keyLight.intensity = mood.keyInt;
      this.rimLight.color.set(mood.rimColor);
      this.rimLight.intensity = mood.rimInt;

      const floorTex = new THREE.CanvasTexture(createSurfaceTexture(cfg.surface));
      floorTex.wrapS = THREE.RepeatWrapping;
      floorTex.wrapT = THREE.RepeatWrapping;
      floorTex.repeat.set(2, 2);
      if (this.floorMat.map) this.floorMat.map.dispose();
      this.floorMat.map = floorTex;
      this.floorMat.color.set(cfg.lighting === 'wieczor' ? '#4F453D' : cfg.lighting === 'galeria' ? '#F0E4D2' : '#FFFFFF');
      this.floorMat.roughness = cfg.surface === 'len' ? 0.96 : cfg.surface === 'dab' ? 0.72 : 0.88;
      this.floorMat.needsUpdate = true;

      // Przebudowa obiektu
      this.clearGroup(this.productRoot);
      this.flameMeshes = [];
      this.candleLights = [];

      const pedestalY = getPedestalHeight(cfg.pedestal);
      if (cfg.pedestal && cfg.pedestal !== 'brak') {
        const ped = this.buildPedestal(cfg.pedestal, scale);
        this.productRoot.add(ped);
      }

      const heroGroup = new THREE.Group();
      heroGroup.position.y = pedestalY;
      heroGroup.scale.setScalar(scale);

      const mainMat = this.buildMaterial(cfg);
      heroGroup.add(this.buildShape(cfg.shape, mainMat));
      heroGroup.add(this.buildAddon(cfg.addon, cfg.shape, mood));
      this.productRoot.add(heroGroup);

      const plaque = this.buildPlaque(cfg.engraving, pedestalY, scale);
      if (plaque) this.productRoot.add(plaque);

      // Ustawienie środka kamery
      const hasTallAddon = cfg.addon === 'pampas' || cfg.addon === 'eukaliptus';
      const baseFocus = cfg.shape === 'misa' ? (hasTallAddon ? 0.72 : 0.40) : (hasTallAddon ? 1.02 : 0.76);
      const focusY = pedestalY + baseFocus * scale;
      this.lookTarget.set(0, focusY, 0);
    }

    setCameraPreset(preset) {
      if (preset === 'front') {
        this.targetSpherical = { theta: 0.0, phi: 1.32, radius: 4.95 };
      } else if (preset === 'top') {
        this.targetSpherical = { theta: 0.35, phi: 0.44, radius: 5.15 };
      } else if (preset === 'detail') {
        this.targetSpherical = { theta: 0.45, phi: 1.14, radius: 2.95 };
      } else {
        this.targetSpherical = { theta: 0.58, phi: 1.20, radius: 5.05 };
      }
    }

    setAutoRotate(enabled) {
      this.autoRotate = !!enabled;
    }

    bindEvents() {
      const dom = this.renderer.domElement;
      const onDown = (x, y) => {
        this.isDragging = true;
        this.pointerStart = { x, y };
      };
      const onMove = (x, y) => {
        if (!this.isDragging) return;
        const dx = x - this.pointerStart.x;
        const dy = y - this.pointerStart.y;
        this.pointerStart = { x, y };
        this.targetSpherical.theta -= dx * 0.008;
        this.targetSpherical.phi = Math.max(0.28, Math.min(1.5, this.targetSpherical.phi - dy * 0.007));
      };
      const onUp = () => { this.isDragging = false; };

      dom.addEventListener('pointerdown', e => {
        dom.setPointerCapture(e.pointerId);
        onDown(e.clientX, e.clientY);
      });
      dom.addEventListener('pointermove', e => onMove(e.clientX, e.clientY));
      dom.addEventListener('pointerup', onUp);
      dom.addEventListener('pointercancel', onUp);

      dom.addEventListener('wheel', e => {
        e.preventDefault();
        this.targetSpherical.radius = Math.max(2.1, Math.min(6.4, this.targetSpherical.radius + e.deltaY * 0.003));
      }, { passive: false });

      this._onResize = () => this.resize();
      window.addEventListener('resize', this._onResize);
    }

    resize() {
      if (this.disposed) return;
      const w = Math.max(200, this.host.clientWidth);
      const h = Math.max(200, this.host.clientHeight);
      this.renderer.setSize(w, h);
      if (this.camera) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
      }
    }

    animate() {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(() => this.animate());

      const t = this.clock.getElapsedTime();
      if (this.autoRotate && !this.isDragging) {
        this.targetSpherical.theta += 0.0038;
      }

      this.spherical.theta += (this.targetSpherical.theta - this.spherical.theta) * 0.1;
      this.spherical.phi += (this.targetSpherical.phi - this.spherical.phi) * 0.1;
      this.spherical.radius += (this.targetSpherical.radius - this.spherical.radius) * 0.1;

      const r = this.spherical.radius;
      const sinPhi = Math.sin(this.spherical.phi);
      this.camera.position.set(
        this.lookTarget.x + r * sinPhi * Math.sin(this.spherical.theta),
        this.lookTarget.y + r * Math.cos(this.spherical.phi),
        this.lookTarget.z + r * sinPhi * Math.cos(this.spherical.theta)
      );
      this.camera.lookAt(this.lookTarget);

      // Delikatne poruszenie roślin
      if (this.swayGroup) {
        this.swayGroup.rotation.z = Math.sin(t * 0.9) * 0.018;
        this.swayGroup.rotation.x = Math.cos(t * 0.7) * 0.012;
      }

      // Migotanie świec
      this.flameMeshes.forEach(f => {
        const flick = Math.sin(t * 10 + f.userData.phase) * 0.08 + Math.sin(t * 23 + f.userData.phase) * 0.04;
        f.scale.set(1 - flick * 0.5, 1 + flick * 1.4, 1 - flick * 0.5);
        f.position.y = f.userData.baseY + flick * 0.025;
      });
      this.candleLights.forEach(l => {
        l.intensity = l.userData.baseInt * (0.9 + Math.sin(t * 11 + l.userData.phase) * 0.12);
      });

      this.renderer.render(this.scene, this.camera);
    }

    captureSnapshot() {
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/png');
    }

    dispose() {
      this.disposed = true;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      window.removeEventListener('resize', this._onResize);
      this.renderer.dispose();
    }
  }

  // =========================================================================
  // SILNIK 2: Wbudowany silnik 3D Canvas (zero zależności, 100% offline)
  // Używany również do szybkich miniaturek katalogowych!
  // =========================================================================
  function buildSoftwareMeshList(config) {
    const tris = [];
    const flames = [];
    const sizeObj = window.SD_DATA.sizes.find(s => s.id === config.size) || window.SD_DATA.sizes[1];
    const matData = window.SD_DATA.materials.find(m => m.id === config.material) || window.SD_DATA.materials[0];
    const sc = sizeObj.scale;
    const pedY = getPedestalHeight(config.pedestal);
    const mainColor = config.color || matData.defaultColor;

    function pushTri(a, b, c, color, opts) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-6) return;
      nx /= nl; ny /= nl; nz /= nl;
      tris.push({
        a, b, c,
        n: [nx, ny, nz],
        color,
        metal: (opts && opts.metal) || 0,
        rough: (opts && opts.rough !== undefined) ? opts.rough : 0.78,
        alpha: (opts && opts.alpha !== undefined) ? opts.alpha : 1,
        emissive: (opts && opts.emissive) || false,
        doubleSide: (opts && opts.doubleSide) || false
      });
    }

    function addLathe(profile, segs, ox, oy, oz, scale, color, opts) {
      const fluteAmt = (opts && opts.flute) || 0;
      const ringPts = [];
      for (let i = 0; i < profile.length; i++) {
        const r = profile[i][0] * scale;
        const y = profile[i][1] * scale + oy;
        const ring = [];
        for (let s = 0; s < segs; s++) {
          const ang = (s / segs) * Math.PI * 2;
          const fl = (fluteAmt && profile[i][1] > 0.14 && profile[i][1] < 1.33)
            ? Math.cos(ang * 16) * fluteAmt * scale
            : 0;
          const rr = Math.max(0.001, r + fl);
          ring.push([ox + Math.cos(ang) * rr, y, oz + Math.sin(ang) * rr]);
        }
        ringPts.push(ring);
      }
      for (let i = 0; i < ringPts.length - 1; i++) {
        for (let s = 0; s < segs; s++) {
          const sn = (s + 1) % segs;
          const p0 = ringPts[i][s];
          const p1 = ringPts[i][sn];
          const p2 = ringPts[i + 1][sn];
          const p3 = ringPts[i + 1][s];
          pushTri(p0, p2, p1, color, opts);
          pushTri(p0, p3, p2, color, opts);
        }
      }
    }

    function addCylinder(ox, oy, oz, rBot, rTop, h, segs, color, opts) {
      const prof = [
        [0, 0],
        [rBot, 0],
        [rTop, h],
        [0, h]
      ];
      addLathe(prof, segs, ox, oy, oz, 1, color, opts);
    }

    function addBox(ox, oy, oz, w, h, d, color, opts) {
      const x0 = ox - w / 2, x1 = ox + w / 2;
      const y0 = oy, y1 = oy + h;
      const z0 = oz - d / 2, z1 = oz + d / 2;
      const v = [
        [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
        [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]
      ];
      const f = [
        [0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7],
        [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]
      ];
      f.forEach(([a, b, c, d2]) => {
        pushTri(v[a], v[b], v[c], color, opts);
        pushTri(v[a], v[c], v[d2], color, opts);
      });
    }

    function addSphere(ox, oy, oz, rx, ry, rz, color, opts, latSegs = 8, lonSegs = 12) {
      const grid = [];
      for (let i = 0; i <= latSegs; i++) {
        const theta = (i / latSegs) * Math.PI;
        const row = [];
        for (let j = 0; j < lonSegs; j++) {
          const phi = (j / lonSegs) * Math.PI * 2;
          row.push([
            ox + rx * Math.sin(theta) * Math.cos(phi),
            oy + ry * Math.cos(theta),
            oz + rz * Math.sin(theta) * Math.sin(phi)
          ]);
        }
        grid.push(row);
      }
      for (let i = 0; i < latSegs; i++) {
        for (let j = 0; j < lonSegs; j++) {
          const jn = (j + 1) % lonSegs;
          pushTri(grid[i][j], grid[i][jn], grid[i + 1][jn], color, opts);
          pushTri(grid[i][j], grid[i + 1][jn], grid[i + 1][j], color, opts);
        }
      }
    }

    function addTube(points, radius, segs, color, opts) {
      const rings = [];
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const prev = points[Math.max(0, i - 1)];
        const next = points[Math.min(points.length - 1, i + 1)];
        let tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
        const tl = Math.hypot(tx, ty, tz) || 1;
        tx /= tl; ty /= tl; tz /= tl;
        // Prostopadła baza
        let ux = -tz, uy = 0, uz = tx;
        if (Math.hypot(ux, uz) < 0.01) { ux = 1; uy = 0; uz = 0; }
        const ul = Math.hypot(ux, uy, uz) || 1;
        ux /= ul; uy /= ul; uz /= ul;
        const vx = ty * uz - tz * uy;
        const vy = tz * ux - tx * uz;
        const vz = tx * uy - ty * ux;
        const ring = [];
        for (let s = 0; s < segs; s++) {
          const ang = (s / segs) * Math.PI * 2;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          ring.push([
            p[0] + (ux * ca + vx * sa) * radius,
            p[1] + (uy * ca + vy * sa) * radius,
            p[2] + (uz * ca + vz * sa) * radius
          ]);
        }
        rings.push(ring);
      }
      for (let i = 0; i < rings.length - 1; i++) {
        for (let s = 0; s < segs; s++) {
          const sn = (s + 1) % segs;
          pushTri(rings[i][s], rings[i][sn], rings[i + 1][sn], color, opts);
          pushTri(rings[i][s], rings[i + 1][sn], rings[i + 1][s], color, opts);
        }
      }
    }

    // Podstawa
    if (config.pedestal === 'orzech') {
      addCylinder(0, 0, 0, 0.80 * sc, 0.84 * sc, 0.11, 28, '#5E402B', { rough: 0.65 });
    } else if (config.pedestal === 'marmur') {
      addBox(0, 0, 0, 1.38 * sc, 0.24, 1.38 * sc, '#DCD2C2', { rough: 0.72 });
    } else if (config.pedestal === 'pierscien') {
      addCylinder(0, 0, 0, 0.81 * sc, 0.80 * sc, 0.06, 28, '#C09A58', { metal: 0.86, rough: 0.28 });
    }

    const mainOpts = { metal: matData.metalness, rough: matData.roughness };

    // Główna forma
    if (config.shape === 'amfora') {
      addLathe(getProfile('amfora'), 44, 0, pedY, 0, sc, mainColor, mainOpts);
      [-1, 1].forEach(side => {
        const pts = [
          [side * 0.18 * sc, pedY + 1.15 * sc, 0],
          [side * 0.42 * sc, pedY + 1.10 * sc, 0],
          [side * 0.50 * sc, pedY + 0.88 * sc, 0],
          [side * 0.37 * sc, pedY + 0.72 * sc, 0]
        ];
        addTube(pts, 0.032 * sc, 10, mainColor, mainOpts);
      });
    } else if (config.shape === 'kolumna') {
      addLathe(getProfile('kolumna'), 48, 0, pedY, 0, sc, mainColor, Object.assign({ flute: 0.018 }, mainOpts));
    } else if (config.shape === 'kula' || config.shape === 'misa') {
      addLathe(getProfile(config.shape), 44, 0, pedY, 0, sc, mainColor, mainOpts);
    } else if (config.shape === 'swieczniki') {
      const holders = [
        { x: -0.34 * sc, z: 0.08 * sc, h: 0.68 * sc },
        { x: 0, z: -0.14 * sc, h: 1.02 * sc },
        { x: 0.34 * sc, z: 0.1 * sc, h: 0.82 * sc }
      ];
      holders.forEach(p => {
        const prof = [
          [0, 0], [0.15, 0], [0.14, 0.05], [0.06, 0.16],
          [0.085, (p.h / sc) * 0.45], [0.048, (p.h / sc) * 0.82],
          [0.11, (p.h / sc) * 0.94], [0.11, p.h / sc], [0, p.h / sc]
        ];
        addLathe(prof, 18, p.x, pedY, p.z, sc, mainColor, mainOpts);
        addCylinder(p.x, pedY + p.h, p.z, 0.082 * sc, 0.082 * sc, 0.025 * sc, 16, '#C4A05D', { metal: 0.85, rough: 0.3 });
      });
    } else if (config.shape === 'luk') {
      addBox(0, pedY, 0, 1.12 * sc, 0.13 * sc, 0.44 * sc, mainColor, mainOpts);
      const archSegs = 18;
      const archPts = [];
      archPts.push([-0.35 * sc, pedY + 0.12 * sc, 0]);
      archPts.push([-0.35 * sc, pedY + 0.68 * sc, 0]);
      for (let i = 0; i <= archSegs; i++) {
        const ang = Math.PI - (i / archSegs) * Math.PI;
        archPts.push([
          Math.cos(ang) * 0.35 * sc,
          pedY + (0.68 + Math.sin(ang) * 0.35) * sc,
          0
        ]);
      }
      archPts.push([0.35 * sc, pedY + 0.68 * sc, 0]);
      archPts.push([0.35 * sc, pedY + 0.12 * sc, 0]);
      addTube(archPts, 0.115 * sc, 12, mainColor, mainOpts);
    }

    // Dodatki 3D
    const rim = getShapeRim(config.shape);
    const addCandleSoft = (x, y, z, h, r) => {
      addCylinder(x, y, z, r * 1.03, r, h, 14, '#F4EDE0', { rough: 0.72 });
      flames.push({ x, y: y + h + 0.075 * sc, z, r: r * 0.72 });
    };

    if (config.addon === 'pampas') {
      const cols = ['#EDE2CE', '#E2D0B4', '#D7C09D'];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.3;
        const sp = (config.shape === 'misa' ? 0.34 : 0.28) * sc;
        const hh = (0.68 + (i % 3) * 0.15) * sc;
        const baseY = pedY + rim.y * sc;
        addTube([
          [Math.cos(ang) * 0.04 * sc, baseY - 0.05 * sc, Math.sin(ang) * 0.04 * sc],
          [Math.cos(ang) * sp * 0.55, baseY + hh * 0.55, Math.sin(ang) * sp * 0.55],
          [Math.cos(ang) * sp, baseY + hh, Math.sin(ang) * sp]
        ], 0.011 * sc, 6, '#B49874', { rough: 0.9 });
        for (let k = 0; k < 3; k++) {
          const t = 0.72 + k * 0.13;
          addSphere(
            Math.cos(ang) * sp * t,
            baseY + hh * t,
            Math.sin(ang) * sp * t,
            0.058 * sc, 0.105 * sc, 0.058 * sc,
            cols[(i + k) % cols.length],
            { rough: 0.95 }, 6, 8
          );
        }
      }
    } else if (config.addon === 'eukaliptus') {
      const leafCols = ['#6E7C62', '#818D75', '#5C6952'];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.15;
        const sp = (config.shape === 'misa' ? 0.44 : 0.36) * sc;
        const hh = (0.58 + (i % 3) * 0.14) * sc;
        const baseY = pedY + rim.y * sc;
        addTube([
          [Math.cos(ang) * 0.04 * sc, baseY - 0.05 * sc, Math.sin(ang) * 0.04 * sc],
          [Math.cos(ang) * sp * 0.5, baseY + hh * 0.55, Math.sin(ang) * sp * 0.5],
          [Math.cos(ang) * sp * 1.1, baseY + hh, Math.sin(ang) * sp * 1.1]
        ], 0.01 * sc, 5, '#5D5240', { rough: 0.9 });
        for (let j = 1; j <= 4; j++) {
          const t = 0.35 + j * 0.16;
          addSphere(
            Math.cos(ang) * sp * t + Math.sin(ang) * (j % 2 === 0 ? 0.045 : -0.045) * sc,
            baseY + hh * t,
            Math.sin(ang) * sp * t - Math.cos(ang) * (j % 2 === 0 ? 0.045 : -0.045) * sc,
            0.055 * sc, 0.028 * sc, 0.055 * sc,
            leafCols[(i + j) % leafCols.length],
            { rough: 0.72 }, 5, 7
          );
        }
      }
    } else if (config.addon === 'swiece') {
      if (config.shape === 'swieczniki') {
        addCandleSoft(-0.34 * sc, pedY + 0.68 * sc, 0.08 * sc, 0.38 * sc, 0.036 * sc);
        addCandleSoft(0, pedY + 1.02 * sc, -0.14 * sc, 0.44 * sc, 0.036 * sc);
        addCandleSoft(0.34 * sc, pedY + 0.82 * sc, 0.10 * sc, 0.36 * sc, 0.036 * sc);
      } else if (config.shape === 'misa') {
        addCandleSoft(-0.18 * sc, pedY + 0.35 * sc, 0.06 * sc, 0.28 * sc, 0.065 * sc);
        addCandleSoft(0.17 * sc, pedY + 0.35 * sc, -0.05 * sc, 0.21 * sc, 0.055 * sc);
      } else if (config.shape === 'luk') {
        addCandleSoft(-0.06 * sc, pedY + 0.13 * sc, 0.02 * sc, 0.25 * sc, 0.056 * sc);
        addCandleSoft(0.11 * sc, pedY + 0.13 * sc, -0.02 * sc, 0.18 * sc, 0.048 * sc);
      } else {
        addCandleSoft(0.56 * sc, pedY, 0.16 * sc, 0.32 * sc, 0.068 * sc);
        addCandleSoft(0.38 * sc, pedY, 0.34 * sc, 0.21 * sc, 0.054 * sc);
      }
    } else if (config.addon === 'kamienie') {
      const cols = ['#D7CBB9', '#8E887E', '#B5A896', '#5E5951'];
      const stones = config.shape === 'misa'
        ? [
            [-0.22 * sc, pedY + 0.46 * sc, 0.10 * sc, 0.13 * sc],
            [0.16 * sc, pedY + 0.48 * sc, -0.08 * sc, 0.145 * sc],
            [0.04 * sc, pedY + 0.43 * sc, 0.22 * sc, 0.11 * sc]
          ]
        : [
            [0.48 * sc, pedY + 0.08 * sc, 0.18 * sc, 0.11 * sc],
            [0.33 * sc, pedY + 0.065 * sc, 0.34 * sc, 0.085 * sc],
            [-0.45 * sc, pedY + 0.075 * sc, 0.22 * sc, 0.095 * sc]
          ];
      stones.forEach((s, i) => addSphere(s[0], s[1], s[2], s[3] * 1.12, s[3] * 0.85, s[3], cols[i % cols.length], { rough: 0.86 }, 7, 10));
    } else if (config.addon === 'lampion') {
      const gx = (config.shape === 'misa' || config.shape === 'luk') ? 0 : 0.56 * sc;
      const gz = (config.shape === 'misa' || config.shape === 'luk') ? 0 : 0.18 * sc;
      const gy = config.shape === 'misa' ? pedY + 0.35 * sc : config.shape === 'luk' ? pedY + 0.13 * sc : pedY;
      addCandleSoft(gx, gy, gz, 0.20 * sc, 0.066 * sc);
      addCylinder(gx, gy, gz, 0.155 * sc, 0.155 * sc, 0.44 * sc, 18, '#EFEAE2', { alpha: 0.26, rough: 0.12, metal: 0.1, doubleSide: true });
      addCylinder(gx, gy, gz, 0.16 * sc, 0.16 * sc, 0.025 * sc, 18, '#B89354', { metal: 0.86, rough: 0.3 });
    }

    const hasTall = config.addon === 'pampas' || config.addon === 'eukaliptus';
    return { tris, flames, focusY: pedY + (config.shape === 'misa' ? (hasTall ? 0.68 : 0.38) : (hasTall ? 0.98 : 0.74)) * sc };
  }

  function renderSoftwareFrame(ctx, w, h, sceneData, config, yaw, pitch, dist, timeSec) {
    const mood = getMoodPalette(config.lighting, config.surface);
    // Tło
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, mood.bgTop);
    bgGrad.addColorStop(0.68, mood.bgBottom);
    bgGrad.addColorStop(1, shadeHex(mood.bgBottom, 0.90));
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Delikatny blat / dysk podłogi
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const focusY = sceneData.focusY;
    const fov = Math.min(w, h) * 1.18;

    const project = (pt) => {
      const x = pt[0];
      const y = pt[1] - focusY;
      const z = pt[2];
      // Obrót wokół Y
      const rx = x * cy - z * sy;
      const rz0 = x * sy + z * cy;
      // Obrót wokół X
      const ry = y * cp - rz0 * sp;
      const rz = y * sp + rz0 * cp + dist;
      const persp = fov / Math.max(0.25, rz);
      return {
        sx: w * 0.5 + rx * persp,
        sy: h * 0.53 - ry * persp,
        z: rz
      };
    };

    // Podłoże eliptyczne + miękki cień kontaktowy
    const floorCenter = project([0, 0, 0]);
    const floorRx = fov * (1.85 / Math.max(1.2, floorCenter.z));
    const floorRy = floorRx * Math.max(0.22, Math.abs(Math.sin(pitch)) * 0.72 + 0.14);

    ctx.save();
    ctx.fillStyle = mood.floor;
    ctx.beginPath();
    ctx.ellipse(floorCenter.sx, floorCenter.sy, floorRx, floorRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,27,23,0.06)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const shGrad = ctx.createRadialGradient(
      floorCenter.sx + 8, floorCenter.sy + 4, 6,
      floorCenter.sx + 8, floorCenter.sy + 4, floorRx * 0.56
    );
    shGrad.addColorStop(0, 'rgba(20, 16, 12, 0.34)');
    shGrad.addColorStop(0.55, 'rgba(20, 16, 12, 0.12)');
    shGrad.addColorStop(1, 'rgba(20, 16, 12, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(floorCenter.sx + 8, floorCenter.sy + 4, floorRx * 0.56, floorRy * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Kierunki światła
    const lx = 0.55, ly = 0.72, lz = 0.42;
    const rx = -0.62, ry = 0.38, rz = -0.68;

    const projected = [];
    for (let i = 0; i < sceneData.tris.length; i++) {
      const t = sceneData.tris[i];
      const pa = project(t.a);
      const pb = project(t.b);
      const pc = project(t.c);

      // Backface culling w przestrzeni ekranu
      const cross = (pb.sx - pa.sx) * (pc.sy - pa.sy) - (pb.sy - pa.sy) * (pc.sx - pa.sx);
      if (!t.doubleSide && cross > 0) continue;

      const avgZ = (pa.z + pb.z + pc.z) / 3;
      const n = t.n;
      const diff = Math.max(0, n[0] * lx + n[1] * ly + n[2] * lz);
      const rim = Math.max(0, n[0] * rx + n[1] * ry + n[2] * rz);
      // Normalna w przestrzeni kamery dla dynamicznego bliku przy obrocie
      const vnx = n[0] * cy - n[2] * sy;
      const vnz0 = n[0] * sy + n[2] * cy;
      const vny = n[1] * cp - vnz0 * sp;
      const vnz = n[1] * sp + vnz0 * cp;
      const specBase = Math.max(0, vnx * 0.34 + vny * 0.42 + vnz * 0.84);
      const specPow = t.metal > 0.5 ? 20 : t.rough < 0.35 ? 16 : 6;
      const specInt = (t.metal > 0.5 ? 0.55 : t.rough < 0.35 ? 0.30 : 0.07) * Math.pow(specBase, specPow);

      const lightMult = mood.ambient * 0.78 + diff * mood.keyInt * 0.58 + rim * mood.rimInt * 0.35;
      const base = hexToRgb(t.color);
      const rCol = Math.min(255, base.r * lightMult + 255 * specInt);
      const gCol = Math.min(255, base.g * lightMult + 246 * specInt);
      const bCol = Math.min(255, base.b * lightMult + 230 * specInt);

      projected.push({
        pa, pb, pc, avgZ,
        fill: `rgba(${Math.round(rCol)},${Math.round(gCol)},${Math.round(bCol)},${t.alpha})`,
        alpha: t.alpha
      });
    }

    projected.sort((u, v) => v.avgZ - u.avgZ);

    for (let i = 0; i < projected.length; i++) {
      const f = projected[i];
      ctx.fillStyle = f.fill;
      ctx.beginPath();
      ctx.moveTo(f.pa.sx, f.pa.sy);
      ctx.lineTo(f.pb.sx, f.pb.sy);
      ctx.lineTo(f.pc.sx, f.pc.sy);
      ctx.closePath();
      ctx.fill();
      if (f.alpha > 0.95) {
        ctx.strokeStyle = f.fill;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }

    // Płomienie świec (z ciepłą poświatą!)
    sceneData.flames.forEach((fl, idx) => {
      const p = project([fl.x, fl.y, fl.z]);
      const flick = Math.sin(timeSec * 10 + idx * 1.9) * 0.14;
      const sz = Math.max(6, (fl.r * fov) / Math.max(0.5, p.z)) * (1 + flick * 0.3);

      const glow = ctx.createRadialGradient(p.sx, p.sy, 1, p.sx, p.sy, sz * 4.4);
      glow.addColorStop(0, `rgba(255, 210, 120, ${0.52 * mood.candleBoost * 0.8})`);
      glow.addColorStop(0.5, `rgba(255, 168, 72, ${0.18 * mood.candleBoost * 0.8})`);
      glow.addColorStop(1, 'rgba(255, 168, 72, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, sz * 4.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFE49C';
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, sz * 0.45, sz * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Mosiężna tabliczka z grawerem
    const eng = (config.engraving || '').trim();
    if (eng) {
      const pedY = getPedestalHeight(config.pedestal);
      const sc = (window.SD_DATA.sizes.find(s => s.id === config.size) || window.SD_DATA.sizes[1]).scale;
      const pl = project([0, 0.08, 0.65 * sc + (pedY > 0 ? 0.12 : 0.02)]);
      const pw = Math.max(82, Math.min(180, (fov * 0.56) / Math.max(1.2, pl.z)));
      const ph = pw * 0.27;
      ctx.save();
      const grad = ctx.createLinearGradient(pl.sx - pw / 2, pl.sy - ph / 2, pl.sx + pw / 2, pl.sy + ph / 2);
      grad.addColorStop(0, '#D4B577');
      grad.addColorStop(0.5, '#B58E4E');
      grad.addColorStop(1, '#8A6732');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(pl.sx - pw / 2, pl.sy - ph / 2, pw, ph, 4) : ctx.rect(pl.sx - pw / 2, pl.sy - ph / 2, pw, ph);
      ctx.fill();
      ctx.strokeStyle = 'rgba(42,30,14,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#2B1F0E';
      ctx.font = `italic 600 ${Math.max(9, ph * 0.4)}px "Cormorant Garamond", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(eng, pl.sx, pl.sy + 0.5);
      ctx.restore();
    }
  }

  class SoftwareStudioEngine {
    constructor(host, initialConfig) {
      this.host = host;
      this.config = Object.assign({}, initialConfig);
      this.disposed = false;
      this.autoRotate = true;
      this.isDragging = false;
      this.pointerStart = { x: 0, y: 0 };
      this.yaw = 0.52;
      this.pitch = 0.28;
      this.dist = 3.85;
      this.targetYaw = 0.52;
      this.targetPitch = 0.28;
      this.targetDist = 3.85;
      this.startTime = performance.now();

      this.canvas = document.createElement('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.host.innerHTML = '';
      this.host.appendChild(this.canvas);

      this.sceneData = buildSoftwareMeshList(this.config);
      this.resize();
      this.bindEvents();
      this.animate();
    }

    updateConfig(newConfig) {
      this.config = Object.assign({}, this.config, newConfig);
      this.sceneData = buildSoftwareMeshList(this.config);
    }

    setCameraPreset(preset) {
      if (preset === 'front') {
        this.targetYaw = 0; this.targetPitch = 0.16; this.targetDist = 3.8;
      } else if (preset === 'top') {
        this.targetYaw = 0.3; this.targetPitch = 1.02; this.targetDist = 4.1;
      } else if (preset === 'detail') {
        this.targetYaw = 0.45; this.targetPitch = 0.26; this.targetDist = 2.6;
      } else {
        this.targetYaw = 0.52; this.targetPitch = 0.28; this.targetDist = 3.85;
      }
    }

    setAutoRotate(enabled) {
      this.autoRotate = !!enabled;
    }

    bindEvents() {
      const dom = this.canvas;
      dom.addEventListener('pointerdown', e => {
        dom.setPointerCapture(e.pointerId);
        this.isDragging = true;
        this.pointerStart = { x: e.clientX, y: e.clientY };
      });
      dom.addEventListener('pointermove', e => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.pointerStart.x;
        const dy = e.clientY - this.pointerStart.y;
        this.pointerStart = { x: e.clientX, y: e.clientY };
        this.targetYaw += dx * 0.009;
        this.targetPitch = Math.max(0.06, Math.min(1.18, this.targetPitch + dy * 0.007));
      });
      const stop = () => { this.isDragging = false; };
      dom.addEventListener('pointerup', stop);
      dom.addEventListener('pointercancel', stop);
      dom.addEventListener('wheel', e => {
        e.preventDefault();
        this.targetDist = Math.max(2.15, Math.min(5.8, this.targetDist + e.deltaY * 0.003));
      }, { passive: false });

      this._onResize = () => this.resize();
      window.addEventListener('resize', this._onResize);
    }

    resize() {
      if (this.disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(220, this.host.clientWidth);
      const h = Math.max(220, this.host.clientHeight);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.width = w;
      this.height = h;
      this.dpr = dpr;
    }

    animate() {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(() => this.animate());
      if (this.autoRotate && !this.isDragging) {
        this.targetYaw += 0.0042;
      }
      this.yaw += (this.targetYaw - this.yaw) * 0.12;
      this.pitch += (this.targetPitch - this.pitch) * 0.12;
      this.dist += (this.targetDist - this.dist) * 0.12;

      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      renderSoftwareFrame(
        this.ctx,
        this.width,
        this.height,
        this.sceneData,
        this.config,
        this.yaw,
        this.pitch,
        this.dist,
        (performance.now() - this.startTime) / 1000
      );
    }

    captureSnapshot() {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      renderSoftwareFrame(
        this.ctx,
        this.width,
        this.height,
        this.sceneData,
        this.config,
        this.yaw,
        this.pitch,
        this.dist,
        (performance.now() - this.startTime) / 1000
      );
      return this.canvas.toDataURL('image/png');
    }

    dispose() {
      this.disposed = true;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      window.removeEventListener('resize', this._onResize);
    }
  }

  // Publiczne API
  function canUseWebGL() {
    if (typeof window.THREE === 'undefined') return false;
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (_) {
      return false;
    }
  }

  window.Creator3D = {
    create(host, initialConfig) {
      if (canUseWebGL()) {
        try {
          return new ThreeStudioEngine(host, initialConfig);
        } catch (err) {
          console.warn('Przełączono na wbudowany silnik 3D:', err);
        }
      }
      return new SoftwareStudioEngine(host, initialConfig);
    },

    renderThumbnail(config, width = 360, height = 380) {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const ctx = c.getContext('2d');
      const data = buildSoftwareMeshList(config);
      renderSoftwareFrame(ctx, width, height, data, config, 0.48, 0.25, 4.45, 0.5);
      return c.toDataURL('image/png');
    }
  };
})();
