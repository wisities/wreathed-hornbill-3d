import * as THREE from 'three';

/**
 * Creates a sculpted feather-plume geometry for shaggy crown crests and elongated tail streamers.
 */
function createPlumeGeometry(width, length, curveZ = 0.04) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.55, length * 0.25, width * 0.45, length * 0.78, 0, length);
  shape.bezierCurveTo(-width * 0.45, length * 0.78, -width * 0.55, length * 0.25, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / length;
    // Gentle graceful backward arch
    pos.setZ(i, -Math.pow(t, 1.8) * curveZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds species-specific 3D anatomical accessories:
 * 1. White-crowned Hornbill: regal fluffy white crown crest
 * 2. Bushy-crested / Brown Hornbills: shaggy dark/warm brown crown crest
 * 3. Helmeted Hornbill: two elongated central white tail streamers with black subterminal bands
 */
export function createSpeciesAccessories() {
  const headAccessoryRoot = new THREE.Group();
  headAccessoryRoot.name = 'HeadAccessoryRoot';

  const tailAccessoryRoot = new THREE.Group();
  tailAccessoryRoot.name = 'TailAccessoryRoot';

  // --- 1. Shaggy Crown Crest (recolorable for White-crowned, Bushy-crested, Brown hornbills) ---
  const crestGroup = new THREE.Group();
  crestGroup.visible = false;

  const crestMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xffffff),
    side: THREE.DoubleSide,
  });

  const plumeConfigs = [
    { x: 0.0, y: 0.0, z: 0.04, w: 0.13, len: 0.34, rx: -0.25, ry: 0.0, rz: 0.0 },
    { x: 0.045, y: -0.01, z: 0.02, w: 0.11, len: 0.31, rx: -0.32, ry: 0.22, rz: -0.18 },
    { x: -0.045, y: -0.01, z: 0.02, w: 0.11, len: 0.31, rx: -0.32, ry: -0.22, rz: 0.18 },
    { x: 0.0, y: -0.02, z: -0.04, w: 0.14, len: 0.32, rx: -0.55, ry: 0.0, rz: 0.0 },
    { x: 0.06, y: -0.03, z: -0.03, w: 0.11, len: 0.28, rx: -0.58, ry: 0.32, rz: -0.28 },
    { x: -0.06, y: -0.03, z: -0.03, w: 0.11, len: 0.28, rx: -0.58, ry: -0.32, rz: 0.28 },
    { x: 0.02, y: -0.04, z: -0.09, w: 0.12, len: 0.26, rx: -0.78, ry: 0.12, rz: -0.1 },
    { x: -0.02, y: -0.04, z: -0.09, w: 0.12, len: 0.26, rx: -0.78, ry: -0.12, rz: 0.1 },
  ];

  plumeConfigs.forEach((p) => {
    const mesh = new THREE.Mesh(createPlumeGeometry(p.w, p.len, 0.08), crestMat);
    mesh.position.set(p.x, p.y, p.z);
    mesh.rotation.set(p.rx, p.ry, p.rz);
    mesh.castShadow = true;
    crestGroup.add(mesh);
  });
  headAccessoryRoot.add(crestGroup);

  // --- 2. Helmeted Hornbill Elongated Central Tail Streamers (+50 cm beyond main tail) ---
  const streamersGroup = new THREE.Group();
  streamersGroup.visible = false;

  // Create crisp white streamer texture with bold black subterminal band
  const stCanvas = document.createElement('canvas');
  stCanvas.width = 64;
  stCanvas.height = 256;
  const sctx = stCanvas.getContext('2d');
  sctx.fillStyle = '#f5f5f0';
  sctx.fillRect(0, 0, 64, 256);
  // Black subterminal band near the tip
  sctx.fillStyle = '#181a1c';
  sctx.fillRect(0, 26, 64, 34);
  // Subtle feather shaft
  sctx.fillStyle = 'rgba(180,180,170,0.45)';
  sctx.fillRect(30, 0, 4, 256);

  const streamerTex = new THREE.CanvasTexture(stCanvas);
  streamerTex.colorSpace = THREE.SRGBColorSpace;

  const streamerMat = new THREE.MeshPhysicalMaterial({
    map: streamerTex,
    roughness: 0.58,
    sheen: 0.35,
    side: THREE.DoubleSide,
  });

  // Two graceful long ribbon-like central tail feathers extending downward-back from tail tip
  [-0.032, 0.032].forEach((offsetX, idx) => {
    const geo = new THREE.PlaneGeometry(0.085, 0.92, 4, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i); // +0.46 (base) down to -0.46 (tip)
      const t = Math.max(0, Math.min(1, (0.46 - y) / 0.92)); // clamp [0, 1] to avoid NaN in Math.pow
      // Taper slightly at base and widen softly near tip, with gentle natural arch
      const widthScale = 0.55 + Math.sin(t * Math.PI * 0.85) * 0.55;
      pos.setX(i, pos.getX(i) * widthScale);
      pos.setZ(i, -Math.pow(t, 1.6) * 0.14);
    }
    geo.computeVertexNormals();
    const feather = new THREE.Mesh(geo, streamerMat);
    // Anchor top of streamer at (0, 0, 0) extending down-back along the tail axis
    feather.position.set(offsetX, -0.38, -0.24);
    feather.rotation.set(0.68, idx === 0 ? 0.08 : -0.08, idx === 0 ? 0.04 : -0.04);
    feather.castShadow = true;
    streamersGroup.add(feather);
  });

  tailAccessoryRoot.add(streamersGroup);

  /**
   * Configures visible 3D accessories for the currently selected species.
   */
  function applySpeciesAccessories(visualProfile) {
    const crestType = visualProfile?.crest || 'none';
    if (crestType === 'none') {
      crestGroup.visible = false;
    } else {
      crestGroup.visible = true;
      if (crestType === 'white') {
        crestMat.color.setHex(0xf8fafc);
        crestGroup.scale.set(1.15, 1.25, 1.15);
      } else if (crestType === 'dark') {
        crestMat.color.setHex(0x2a241f);
        crestGroup.scale.set(0.95, 0.92, 0.95);
      } else if (crestType === 'brown') {
        crestMat.color.setHex(0x634129);
        crestGroup.scale.set(0.88, 0.82, 0.88);
      }
    }

    streamersGroup.visible = Boolean(visualProfile?.tailStreamers);
  }

  return {
    headAccessoryRoot,
    tailAccessoryRoot,
    applySpeciesAccessories,
  };
}
