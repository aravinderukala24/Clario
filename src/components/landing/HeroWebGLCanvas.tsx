import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useTheme } from '../../contexts/ThemeContext';

const CODE_GLYPHS = ['{ }', ';', '[ ]', '=>', '</>', '( )', '!=', 'fn'];

function createGlyphTexture(text: string, colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.font = '600 44px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 14;
    ctx.fillStyle = colorHex;
    ctx.fillText(text, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function HeroWebGLCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const { theme, reducedMotion } = useTheme();
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader/llvmpipe) to pace frames properly without starving the browser
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile = width < 768;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 100);
    camera.position.set(0, 0, 16);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // Subtle glowing grid resolving from chaos
    const gridGroup = new THREE.Group();
    const gridMaterial = new THREE.LineBasicMaterial({
      color: themeRef.current === 'dark' ? 0x38bdf8 : 0x4f46e5,
      transparent: true,
      opacity: themeRef.current === 'dark' ? 0.14 : 0.1,
    });
    const cols = isMobile ? 8 : 14;
    const rows = isMobile ? 6 : 9;
    const spacing = 1.8;
    const gridGeo = new THREE.BufferGeometry();
    const gridPoints: number[] = [];

    for (let r = 0; r < rows; r++) {
      const y = (r - (rows - 1) / 2) * spacing;
      gridPoints.push(-((cols - 1) / 2) * spacing, y, -3, ((cols - 1) / 2) * spacing, y, -3);
    }
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * spacing;
      gridPoints.push(x, -((rows - 1) / 2) * spacing, -3, x, ((rows - 1) / 2) * spacing, -3);
    }
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
    const gridLines = new THREE.LineSegments(gridGeo, gridMaterial);
    gridGroup.add(gridLines);
    scene.add(gridGroup);

    // Floating glowing code symbol sprites
    const count = isMobile ? 28 : 54;
    const textures = CODE_GLYPHS.map((g, i) => {
      const colors = ['#818CF8', '#22D3EE', '#F59E0B', '#34D399'];
      return createGlyphTexture(g, colors[i % colors.length]);
    });

    interface SymbolNode {
      sprite: THREE.Sprite;
      chaosPos: THREE.Vector3;
      gridPos: THREE.Vector3;
      phase: number;
      speed: number;
    }

    const nodes: SymbolNode[] = [];
    const spriteGroup = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const tex = textures[i % textures.length];
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const scale = 0.65 + (i % 4) * 0.16;
      sprite.scale.set(scale, scale, 1);

      const chaosPos = new THREE.Vector3(
        (Math.sin(i * 7.3) * 0.5 + (Math.random() - 0.5)) * 14,
        (Math.cos(i * 5.1) * 0.5 + (Math.random() - 0.5)) * 8.5,
        (Math.random() - 0.5) * 6
      );

      const col = i % cols;
      const row = Math.floor(i / cols) % rows;
      const gridPos = new THREE.Vector3(
        (col - (cols - 1) / 2) * spacing,
        (row - (rows - 1) / 2) * spacing,
        -1.5 + (i % 3) * 0.4
      );

      sprite.position.copy(chaosPos);
      spriteGroup.add(sprite);
      nodes.push({
        sprite,
        chaosPos,
        gridPos,
        phase: i * 0.42,
        speed: 0.35 + (i % 5) * 0.08,
      });
    }
    scene.add(spriteGroup);

    // Tangled lines connecting early nodes that fade cleanly as clarity increases
    const tangleCount = Math.min(20, Math.floor(count / 2));
    const tanglePositions = new Float32Array(tangleCount * 6);
    const tangleGeo = new THREE.BufferGeometry();
    tangleGeo.setAttribute('position', new THREE.BufferAttribute(tanglePositions, 3));
    const tangleMat = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.25,
    });
    const tangleMesh = new THREE.LineSegments(tangleGeo, tangleMat);
    scene.add(tangleMesh);

    const pointer = new THREE.Vector2(0, 0);
    const worldPointer = new THREE.Vector3(0, 0, 0);
    const _target = new THREE.Vector3();
    const _repel = new THREE.Vector3();

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    const startMs = performance.now();

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const renderFrame = (elapsed: number) => {
      // Smoothly cycle/settle from chaotic tangle toward aligned clarity grid
      const clarity = reducedMotion
        ? 0.85
        : Math.min(1, 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed * 0.25 - Math.PI / 2)));

      worldPointer.set(pointer.x * 8.5, pointer.y * 5.2, 0);

      // Gentle camera parallax
      camera.position.x += (pointer.x * 0.65 - camera.position.x) * 0.05;
      camera.position.y += (pointer.y * 0.45 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      gridMaterial.opacity =
        (themeRef.current === 'dark' ? 0.05 : 0.04) + clarity * (themeRef.current === 'dark' ? 0.16 : 0.12);
      tangleMat.opacity = Math.max(0.04, 0.34 * (1 - clarity * 0.82));

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        _target.lerpVectors(n.chaosPos, n.gridPos, clarity);
        if (!reducedMotion) {
          _target.y += Math.sin(elapsed * n.speed + n.phase) * 0.25 * (1.2 - clarity * 0.6);
          _target.x += Math.cos(elapsed * n.speed * 0.8 + n.phase) * 0.18 * (1.2 - clarity * 0.6);
        }

        // Mouse repulsion
        _repel.subVectors(_target, worldPointer);
        const dist = _repel.length();
        if (dist < 3.4 && dist > 0.01) {
          _repel.normalize().multiplyScalar((3.4 - dist) * 0.55);
          _target.add(_repel);
        }

        n.sprite.position.lerp(_target, 0.08);
      }

      const posAttr = tangleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < tangleCount; i++) {
        const a = nodes[i * 2].sprite.position;
        const b = nodes[(i * 2 + 1) % nodes.length].sprite.position;
        posAttr.setXYZ(i * 2, a.x, a.y, a.z);
        posAttr.setXYZ(i * 2 + 1, b.x, b.y, b.z);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      renderFrame(2.5);
    } else {
      const tick = () => {
        if (disposed) return;
        const elapsed = (performance.now() - startMs) / 1000;
        renderFrame(elapsed);
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };
      tick();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      gridGeo.dispose();
      gridMaterial.dispose();
      tangleGeo.dispose();
      tangleMat.dispose();
      textures.forEach((t) => t.dispose());
      nodes.forEach((n) => (n.sprite.material as THREE.SpriteMaterial).dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  return (
    <div
      ref={mountRef}
      data-testid="hero-webgl-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
}
