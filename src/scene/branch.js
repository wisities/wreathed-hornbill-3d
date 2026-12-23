import * as THREE from 'three';

/**
 * Generates a subtle procedural bark & moss canvas texture for the tropical perch branch.
 */
function createBarkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Rich tropical bark base
  ctx.fillStyle = '#4e3c2c';
  ctx.fillRect(0, 0, 512, 512);

  // Longitudinal bark fibers
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 2 + Math.random() * 6;
    const h = 30 + Math.random() * 110;
    const shade = Math.random();
    ctx.fillStyle =
      shade > 0.65
        ? 'rgba(98, 76, 55, 0.45)'
        : shade > 0.3
          ? 'rgba(42, 31, 22, 0.55)'
          : 'rgba(122, 99, 72, 0.32)';
    ctx.fillRect(x, y, w, h);
  }

  // Natural mossy patches blended onto the upper bark
  for (let i = 0; i < 85; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 34;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(84, 118, 56, 0.62)');
    grad.addColorStop(0.6, 'rgba(72, 102, 48, 0.32)');
    grad.addColorStop(1, 'rgba(72, 102, 48, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a single curved glossy tropical leaf mesh.
 */
function createLeafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.08, 0.08, 0.11, 0.24, 0, 0.38);
  shape.bezierCurveTo(-0.11, 0.24, -0.08, 0.08, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 8);
  // Gently arch the leaf along its length
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    const arch = Math.sin((y / 0.38) * Math.PI) * 0.032 - Math.abs(x) * 0.12;
    pos.setZ(i, arch);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a sculpted mossy tropical tree branch with small leaves
 * positioned cleanly under the perched hornbill's claws.
 */
export function createMossyBranch() {
  const group = new THREE.Group();
  group.name = 'MossyTropicalBranch';

  const barkTex = createBarkTexture();
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    roughness: 0.92,
    metalness: 0.02,
  });

  // Main horizontal tropical branch running left-to-right (along X) perpendicular to the bird's spine
  // so both claws grip the top of the branch cleanly from every angle
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.32, -0.14, 0.14),
    new THREE.Vector3(-0.62, -0.03, 0.04),
    new THREE.Vector3(0.0, 0.01, 0.0),
    new THREE.Vector3(0.64, 0.05, -0.05),
    new THREE.Vector3(1.26, 0.14, -0.14),
  ]);

  const mainTube = new THREE.TubeGeometry(mainCurve, 44, 0.072, 14, false);
  // Taper thickness subtly along the branch length & add organic bark irregularity
  const pos = mainTube.attributes.position;
  const center = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, Math.floor(i / 15) / 44));
    mainCurve.getPointAt(t, center);
    const vx = pos.getX(i) - center.x;
    const vy = pos.getY(i) - center.y;
    const vz = pos.getZ(i) - center.z;
    const taper = 1.25 - t * 0.52;
    const bump = 1 + Math.sin(t * 26 + i * 0.7) * 0.06;
    pos.setXYZ(i, center.x + vx * taper * bump, center.y + vy * taper * bump, center.z + vz * taper * bump);
  }
  mainTube.computeVertexNormals();

  const mainMesh = new THREE.Mesh(mainTube, barkMat);
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  group.add(mainMesh);

  // Secondary smaller fork offshoot on the right
  const twigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.52, 0.06, -0.04),
    new THREE.Vector3(0.84, 0.24, 0.14),
    new THREE.Vector3(1.12, 0.44, 0.22),
  ]);
  const twigGeo = new THREE.TubeGeometry(twigCurve, 18, 0.032, 8, false);
  const twigMesh = new THREE.Mesh(twigGeo, barkMat);
  twigMesh.castShadow = true;
  twigMesh.receiveShadow = true;
  group.add(twigMesh);

  // Secondary lower fork on the left
  const leftTwigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.68, -0.06, 0.04),
    new THREE.Vector3(-0.98, 0.12, 0.22),
    new THREE.Vector3(-1.22, 0.26, 0.3),
  ]);
  const leftTwigGeo = new THREE.TubeGeometry(leftTwigCurve, 16, 0.028, 8, false);
  const leftTwigMesh = new THREE.Mesh(leftTwigGeo, barkMat);
  leftTwigMesh.castShadow = true;
  leftTwigMesh.receiveShadow = true;
  group.add(leftTwigMesh);

  // Soft mossy cushions perched along the upper surface of the branch
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x5c8040,
    roughness: 0.96,
    metalness: 0.0,
  });
  const mossLightMat = new THREE.MeshStandardMaterial({
    color: 0x739850,
    roughness: 0.94,
    metalness: 0.0,
  });

  const mossSpots = [
    { t: 0.18, r: 0.075, sy: 0.45, dz: 0.03 },
    { t: 0.34, r: 0.065, sy: 0.42, dz: -0.02 },
    { t: 0.56, r: 0.07, sy: 0.4, dz: 0.02 },
    { t: 0.72, r: 0.06, sy: 0.44, dz: -0.02 },
    { t: 0.85, r: 0.05, sy: 0.42, dz: 0.01 },
  ];
  mossSpots.forEach((spot, idx) => {
    const pt = mainCurve.getPointAt(spot.t);
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(spot.r, 1),
      idx % 2 === 0 ? mossMat : mossLightMat
    );
    puff.position.set(pt.x, pt.y + 0.065, pt.z + spot.dz);
    puff.scale.set(1.35, spot.sy, 0.95);
    puff.rotation.set(0.1 * idx, idx * 0.9, 0.12);
    puff.receiveShadow = true;
    group.add(puff);
  });

  // Small tropical leaf clusters at the twig tips
  const leafGeo = createLeafGeometry();
  const leafMatDark = new THREE.MeshStandardMaterial({
    color: 0x3b6331,
    roughness: 0.55,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const leafMatBright = new THREE.MeshStandardMaterial({
    color: 0x588242,
    roughness: 0.5,
    metalness: 0.04,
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
