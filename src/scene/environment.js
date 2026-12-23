import * as THREE from 'three';

/**
 * Generates a procedural Tropical Rainforest Canopy IBL environment map via PMREMGenerator.
 * Gives natural golden sun highlights from above, lush dappled green canopy reflections on the sides,
 * and warm earthy moss bounce from below (much more realistic than a plain white studio box).
 */
export function createRainforestEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  // Gradient sky-to-canopy-to-floor dome
  const domeCanvas = document.createElement('canvas');
  domeCanvas.width = 512;
  domeCanvas.height = 256;
  const ctx = domeCanvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#fff7e0');  // Warm sunlit sky zenith
  grad.addColorStop(0.28, '#dcebd1'); // Misty upper canopy
  grad.addColorStop(0.52, '#6c8f58'); // Lush emerald rainforest canopy band
  grad.addColorStop(0.76, '#354f2d'); // Deep shaded foliage
  grad.addColorStop(1.0, '#24301f');  // Dark mossy forest floor
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Dappled golden sunlight shafts through canopy leaves
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 512;
    const y = 18 + Math.random() * 105;
    const r = 10 + Math.random() * 34;
    const spot = ctx.createRadialGradient(x, y, 1, x, y, r);
    spot.addColorStop(0, 'rgba(255, 250, 224, 0.58)');
    spot.addColorStop(0.5, 'rgba(232, 244, 198, 0.22)');
    spot.addColorStop(1, 'rgba(232, 244, 198, 0)');
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Primary bright sun disc for crisp specular glint in the hornbill's eye & beak
  const sunGrad = ctx.createRadialGradient(365, 58, 2, 365, 58, 42);
  sunGrad.addColorStop(0, 'rgba(255, 253, 242, 1.0)');
  sunGrad.addColorStop(0.35, 'rgba(255, 244, 206, 0.75)');
  sunGrad.addColorStop(1, 'rgba(255, 244, 206, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(365, 58, 42, 0, Math.PI * 2);
  ctx.fill();

  const envTex = new THREE.CanvasTexture(domeCanvas);
  envTex.colorSpace = THREE.SRGBColorSpace;
  envTex.mapping = THREE.EquirectangularReflectionMapping;

  const envGeo = new THREE.SphereGeometry(20, 32, 16);
  const envMat = new THREE.MeshBasicMaterial({ map: envTex, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(envGeo, envMat));

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  envGeo.dispose();
  envMat.dispose();
  envTex.dispose();

  return envRT.texture;
}

/**
 * Generates a soft procedural micro-feather & keratin grain bump texture
 * to add fine tactile detail to the hornbill's plumage and beak.
 */
export function createFeatherDetailBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  // Fine layered feather-barb micro-striations
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 8 + Math.random() * 22;
    const angle = (Math.random() - 0.5) * 0.35 + Math.PI * 0.45;
    const lum = Math.random() > 0.5 ? 165 : 92;
    ctx.strokeStyle = `rgba(${lum}, ${lum}, ${lum}, 0.28)`;
    ctx.lineWidth = 0.8 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Subtle organic micro-grain
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const lum = Math.random() > 0.5 ? 155 : 102;
    ctx.fillStyle = `rgba(${lum}, ${lum}, ${lum}, 0.22)`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

/**
 * Creates gentle sunlit golden forest dust/pollen motes drifting in 3D space
 * for subtle atmospheric depth.
 */
export function createForestDustMotes(count = 46) {
  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = 64;
  spriteCanvas.height = 64;
  const ctx = spriteCanvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
  g.addColorStop(0.35, 'rgba(248, 242, 200, 0.42)');
  g.addColorStop(1, 'rgba(248, 242, 200, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);

  const spriteTex = new THREE.CanvasTexture(spriteCanvas);

  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const baseY = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 5.2;
    const y = (Math.random() - 0.45) * 3.4;
    positions[i * 3 + 1] = y;
    baseY[i] = y;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4.2;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    map: spriteTex,
    size: 0.075,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.userData = { phases, baseY };
  return points;
}
