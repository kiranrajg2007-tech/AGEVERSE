/* ==========================================================================
   AGEVERSE — Three.js 3D Galaxy & Floating Geometric Objects
   With graceful 2D starfield fallback if WebGL/Three.js is unavailable.
   ========================================================================== */

(function (global) {
  'use strict';

  let renderer = null;
  let scene = null;
  let camera = null;
  let starField = null;
  let geoGroup = null;
  let meshes = [];
  let rafId = null;
  let running = true;
  let isFallback = false;
  let fallbackCtx = null;
  let fallbackStars = [];
  let mouseX = 0;
  let mouseY = 0;
  let targetX = 0;
  let targetY = 0;
  let clockStart = performance.now();

  function init() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (typeof global.THREE !== 'undefined') {
      try {
        initThree(canvas);
        return;
      } catch (err) {
        console.warn('AGEVERSE: WebGL unavailable, switching to 2D canvas fallback.', err);
      }
    }
    initFallback(canvas);
  }

  function initThree(canvas) {
    const THREE = global.THREE;
    scene = new THREE.Scene();

    const width = window.innerWidth;
    const height = window.innerHeight;
    camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 100);
    camera.position.z = 22;

    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);

    // Subtle Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambient);

    const purpleLight = new THREE.PointLight(0xa855f7, 3.2, 60);
    purpleLight.position.set(-14, 10, 12);
    scene.add(purpleLight);

    const cyanLight = new THREE.PointLight(0x06b6d4, 2.8, 60);
    cyanLight.position.set(14, -8, 12);
    scene.add(cyanLight);

    // Galaxy Particle Field
    const particleCount = width < 768 ? 550 : 1100;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0xc084fc),
      new THREE.Color(0x7c3aed),
      new THREE.Color(0x60a5fa),
      new THREE.Color(0x22d3ee),
      new THREE.Color(0xe879f9)
    ];

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const radius = 6 + Math.random() * 34;
      const spinAngle = radius * 0.28;
      const branch = ((i % 3) / 3) * Math.PI * 2;
      const spread = (Math.random() - 0.5) * 4.5;

      positions[i3] = Math.cos(branch + spinAngle) * radius + spread;
      positions[i3 + 1] = (Math.random() - 0.5) * 26;
      positions[i3 + 2] = Math.sin(branch + spinAngle) * radius * 0.55 - 8;

      const c = palette[i % palette.length];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 0.19,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Floating 3D Geometric Objects
    geoGroup = new THREE.Group();
    scene.add(geoGroup);

    // 1. Central-right Wireframe Torus Knot
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(3.2, 0.72, 100, 14),
      new THREE.MeshBasicMaterial({
        color: 0x8b5cf6,
        wireframe: true,
        transparent: true,
        opacity: 0.14
      })
    );
    knot.position.set(11.5, 2.5, -6);
    geoGroup.add(knot);
    meshes.push({ obj: knot, rx: 0.14, ry: 0.22, floatAmp: 0.9, speed: 0.7, baseY: 2.5 });

    // 2. Left-lower Glowing Icosahedron
    const ico = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.6, 1),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        wireframe: true,
        transparent: true,
        opacity: 0.16
      })
    );
    ico.position.set(-12.5, -5.2, -5);
    geoGroup.add(ico);
    meshes.push({ obj: ico, rx: 0.18, ry: -0.15, floatAmp: 1.1, speed: 0.55, baseY: -5.2 });

    // 3. Upper Orbital Ring
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.045, 16, 120),
      new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.26
      })
    );
    ring1.position.set(10, -2, -10);
    ring1.rotation.x = Math.PI * 0.36;
    ring1.rotation.y = Math.PI * 0.15;
    geoGroup.add(ring1);
    meshes.push({ obj: ring1, rx: 0.04, ry: 0.12, floatAmp: 0.5, speed: 0.4, baseY: -2 });

    // 4. Floating Octahedron Gem
    const oct = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.4, 0),
      new THREE.MeshStandardMaterial({
        color: 0x6366f1,
        emissive: 0x4c1d95,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.8,
        transparent: true,
        opacity: 0.42
      })
    );
    oct.position.set(-5.5, 6.2, -3);
    geoGroup.add(oct);
    meshes.push({ obj: oct, rx: 0.32, ry: 0.26, floatAmp: 0.85, speed: 0.9, baseY: 6.2 });

    renderFrame();
    animate();
  }

  function initFallback(canvas) {
    isFallback = true;
    fallbackCtx = canvas.getContext('2d');
    onResize();
    const count = 90;
    fallbackStars = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      c: ['#a855f7', '#60a5fa', '#22d3ee', '#c084fc'][Math.floor(Math.random() * 4)]
    }));
    animate();
  }

  function onPointerMove(e) {
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = (e.clientY / window.innerHeight) * 2 - 1;
  }

  function onResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const canvas = document.getElementById('bg-canvas');
    if (isFallback && canvas) {
      canvas.width = width;
      canvas.height = height;
      return;
    }
    if (!renderer || !camera) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function onVisibilityChange() {
    if (document.hidden) {
      stopLoop();
    } else if (running) {
      animate();
    }
  }

  function renderFrame() {
    const elapsed = (performance.now() - clockStart) * 0.001;
    if (isFallback && fallbackCtx) {
      const { width, height } = fallbackCtx.canvas;
      fallbackCtx.clearRect(0, 0, width, height);
      for (const s of fallbackStars) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.x < 0) s.x = width;
        if (s.x > width) s.x = 0;
        if (s.y < 0) s.y = height;
        if (s.y > height) s.y = 0;
        fallbackCtx.beginPath();
        fallbackCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        fallbackCtx.fillStyle = s.c;
        fallbackCtx.globalAlpha = 0.55;
        fallbackCtx.fill();
      }
      fallbackCtx.globalAlpha = 1;
      return;
    }

    if (!renderer || !scene || !camera) return;

    targetX += (mouseX * 2.2 - targetX) * 0.04;
    targetY += (-mouseY * 1.4 - targetY) * 0.04;
    camera.position.x = targetX;
    camera.position.y = targetY;
    camera.lookAt(0, 0, -4);

    if (starField) {
      starField.rotation.y = elapsed * 0.032;
      starField.rotation.x = Math.sin(elapsed * 0.08) * 0.06;
    }

    for (const item of meshes) {
      item.obj.rotation.x = elapsed * item.rx;
      item.obj.rotation.y = elapsed * item.ry;
      item.obj.position.y = item.baseY + Math.sin(elapsed * item.speed) * item.floatAmp;
    }

    renderer.render(scene, camera);
  }

  function animate() {
    if (!running || document.hidden || rafId !== null) return;
    const loop = () => {
      if (!running || document.hidden) {
        rafId = null;
        return;
      }
      renderFrame();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setEnabled(enabled) {
    running = Boolean(enabled);
    if (running) {
      animate();
    } else {
      stopLoop();
      renderFrame();
    }
  }

  global.Ageverse = global.Ageverse || {};
  global.Ageverse.threeScene = {
    init,
    setEnabled
  };
})(window);
