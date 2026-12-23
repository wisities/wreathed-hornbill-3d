import * as THREE from 'three';

/**
 * Generates paired procedural bark color + bump + roughness textures for realistic tropical wood.
 */
function createBarkTextures() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d');

  // Deep tropical rainforest bark base
  ctx.fillStyle = '#473626';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 512, 512);

  // Sculpted longitudinal bark ridges & fissures
  for (let i = 0; i < 620; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 1.5 + Math.random() * 5.5;
    const h = 35 + Math.random() * 130;
    const shade = Math.random();

    ctx.fillStyle =
      shade > 0.68
        ? 'rgba(104, 82, 58, 0.5)'
        : shade > 0.32
          ? 'rgba(34, 24, 16, 0.62)'
          : 'rgba(128, 104, 76, 0.34)';
    ctx.fillRect(x, y, w, h);

    const bLum = shade > 0.65 ? 205 : shade > 0.32 ? 42 : 145;
    bctx.fillStyle = `rgba(${bLum}, ${bLum}, ${bLum}, 0.55)`;
    bctx.fillRect(x, y, w, h);
  }

  // Subtle pale lichen flecks
  for (let i = 0; i < 55; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 4 + Math.random() * 14;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(162, 176, 138, 0.38)');
    g.addColorStop(1, 'rgba(162, 176, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rich damp emerald moss blended onto upper bark
  for (let i = 0; i < 110; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 34;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(72, 112, 46, 0.68)');
    grad.addColorStop(0.6, 'rgba(58, 92, 38, 0.36)');
    grad.addColorStop(1, 'rgba(58, 92, 38, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bg = bctx.createRadialGradient(x, y, 2, x, y, r);
    bg.addColorStop(0, 'rgba(225, 225, 225, 0.45)');
    bg.addColorStop(1, 'rgba(225, 225, 225, 0)');
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);

  return { map, bumpMap };
}

/**
 * Generates a realistic botanical leaf texture with central midrib and lateral veins.
 */
function createLeafTexture(baseHex, tipHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 512, 0, 0);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.75, baseHex);
  grad.addColorStop(1, tipHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle central midrib
  ctx.strokeStyle = 'rgba(182, 212, 128, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 512);
  ctx.lineTo(128, 16);
  ctx.stroke();

  // Delicate curved lateral veins
  ctx.strokeStyle = 'rgba(164, 198, 112, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 460; y > 60; y -= 44) {
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(70, y - 16, 18, y - 48);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(186, y - 16, 238, y - 48);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a gracefully arched, botanical tropical leaf geometry with UV mapping.
 */
function createLeafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.085, 0.08, 0.115, 0.24, 0, 0.40);
  shape.bezierCurveTo(-0.115, 0.24, -0.085, 0.08, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 10);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Natural leaf arch + subtle central V-fold along midrib
    const arch = Math.sin((y / 0.40) * Math.PI) * 0.038 - Math.abs(x) * 0.18;
    pos.setZ(i, arch);
    uvs[i * 2] = (x + 0.115) / 0.23;
    uvs[i * 2 + 1] = y / 0.40;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a hyper-detailed mossy tropical tree branch with sculpted bark bump,
 * organic velvety moss tufts, and waxy veined tropical leaves.
 */
export function createMossyBranch() {
  const group = new THREE.Group();
  group.name = 'MossyTropicalBranch';

  const { map: barkMap, bumpMap: barkBump } = createBarkTextures();
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkMap,
    bumpMap: barkBump,
    bumpScale: 0.028,
    roughness: 0.9,
    metalness: 0.02,
  });

  // Main horizontal tropical branch running left-to-right perpendicular to the bird's spine
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.32, -0.14, 0.14),
    new THREE.Vector3(-0.62, -0.03, 0.04),
    new THREE.Vector3(0.0, 0.01, 0.0),
    new THREE.Vector3(0.64, 0.05, -0.05),
    new THREE.Vector3(1.26, 0.14, -0.14),
  ]);

  const mainTube = new THREE.TubeGeometry(mainCurve, 56, 0.072, 18, false);
  const pos = mainTube.attributes.position;
  const center = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, Math.floor(i / 19) / 56));
    mainCurve.getPointAt(t, center);
    const vx = pos.getX(i) - center.x;
    const vy = pos.getY(i) - center.y;
    const vz = pos.getZ(i) - center.z;
    const taper = 1.24 - t * 0.5;
    const bump = 1 + Math.sin(t * 32 + i * 0.7) * 0.055 + Math.cos(t * 17) * 0.03;
    pos.setXYZ(i, center.x + vx * taper * bump, center.y + vy * taper * bump, center.z + vz * taper * bump);
  }
  mainTube.computeVertexNormals();

  const mainMesh = new THREE.Mesh(mainTube, barkMat);
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  group.add(mainMesh);

  // Secondary forks
  const twigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.52, 0.06, -0.04),
    new THREE.Vector3(0.84, 0.24, 0.14),
    new THREE.Vector3(1.12, 0.44, 0.22),
  ]);
  const twigMesh = new THREE.Mesh(new THREE.TubeGeometry(twigCurve, 22, 0.03, 10, false), barkMat);
  twigMesh.castShadow = true;
  twigMesh.receiveShadow = true;
  group.add(twigMesh);

  const leftTwigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.68, -0.06, 0.04),
    new THREE.Vector3(-0.98, 0.12, 0.22),
    new THREE.Vector3(-1.22, 0.26, 0.3),
  ]);
  const leftTwigMesh = new THREE.Mesh(new THREE.TubeGeometry(leftTwigCurve, 20, 0.026, 10, false), barkMat);
  leftTwigMesh.castShadow = true;
  leftTwigMesh.receiveShadow = true;
  group.add(leftTwigMesh);

  // Organic velvety multi-tuft moss clusters (smooth high-subdivision spheres + micro-tufts, zero low-poly facets)
  const mossMatDeep = new THREE.MeshPhysicalMaterial({
    color: 0x4b7034,
    bumpMap: barkBump,
    bumpScale: 0.02,
    roughness: 0.96,
    sheen: 0.45,
    sheenColor: new THREE.Color(0x8bb35c),
    sheenRoughness: 0.85,
  });
  const mossMatBright = new THREE.MeshPhysicalMaterial({
    color: 0x678f45,
    bumpMap: barkBump,
    bumpScale: 0.018,
    roughness: 0.94,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xa6cc72),
    sheenRoughness: 0.8,
  });

  const tuftGeo = new THREE.SphereGeometry(1, 14, 10);
  const mossSpots = [
    { t: 0.17, r: 0.048, dz: 0.025 },
    { t: 0.31, r: 0.044, dz: -0.02 },
    { t: 0.58, r: 0.046, dz: 0.02 },
    { t: 0.72, r: 0.04, dz: -0.018 },
    { t: 0.85, r: 0.036, dz: 0.01 },
  ];

  mossSpots.forEach((spot, idx) => {
    const pt = mainCurve.getPointAt(spot.t);
    // Build a cluster of 4 overlapping organic moss cushions
    for (let k = 0; k < 4; k++) {
      const puff = new THREE.Mesh(
        tuftGeo,
        (idx + k) % 2 === 0 ? mossMatDeep : mossMatBright
      );
      const ox = (k - 1.5) * spot.r * 0.72;
      const oz = spot.dz + ((k % 2) - 0.5) * 0.026;
      const s = spot.r * (0.72 + (k % 3) * 0.22);
      puff.position.set(pt.x + ox, pt.y + 0.056, pt.z + oz);
      puff.scale.set(s * 1.35, s * 0.44, s * 1.05);
      puff.receiveShadow = true;
      group.add(puff);
    }
  });

  // Glossy waxy tropical leaves with botanical vein textures
  const leafGeo = createLeafGeometry();
  const leafMatDark = new THREE.MeshPhysicalMaterial({
    map: createLeafTexture('#2e5528', '#4d7c3c'),
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
    side: THREE.DoubleSide,
  });
  const leafMatBright = new THREE.MeshPhysicalMaterial({
    map: createLeafTexture('#457135', '#749f4c'),
    roughness: 0.3,
    metalness: 0.02,
    clearcoat: 0.42,
    clearcoatRoughness: 0.24,
    side: THREE.DoubleSide,
  });

  const leafClusters = [
    { origin: new THREE.Vector3(1.06, 0.4, 0.2), count: 5, scale: 0.78 },
    { origin: new THREE.Vector3(0.84, 0.25, 0.14), count: 4, scale: 0.65 },
    { origin: new THREE.Vector3(-1.16, 0.23, 0.28), count: 5, scale: 0.75 },
    { origin: new THREE.Vector3(-0.92, 0.1, 0.2), count: 3, scale: 0.62 },
    { origin: new THREE.Vector3(1.24, 0.21, -0.14), count: 4, scale: 0.7 },
  ];

  const animatedLeaves = [];

  leafClusters.forEach((cluster, cIdx) => {
    for (let i = 0; i < cluster.count; i++) {
      const leaf = new THREE.Mesh(
        leafGeo,
        (i + cIdx) % 2 === 0 ? leafMatDark : leafMatBright
      );
      leaf.position.copy(cluster.origin);
      const angle = (i / cluster.count) * Math.PI * 1.4 - 0.7;
      const baseRx = 0.55 + (i % 3) * 0.22;
      const baseRy = angle + cIdx * 0.8;
      const baseRz = -0.35 + (i % 2) * 0.45;
      leaf.rotation.set(baseRx, baseRy, baseRz);
      const s = cluster.scale * (0.82 + (i % 3) * 0.16);
      leaf.scale.setScalar(s);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      group.add(leaf);
      animatedLeaves.push({
        mesh: leaf,
        baseRx,
        baseRz,
        phase: cIdx * 1.3 + i * 0.85,
        amp: 0.045 + (i % 3) * 0.018,
      });
    }
  });

  group.userData.animatedLeaves = animatedLeaves;
  return group;
}
