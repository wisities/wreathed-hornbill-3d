import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { UI_STRINGS, HORNBILL_SPECIES } from './data/species.js';
import { SPECIES_VISUALS } from './data/speciesVisuals.js';
import { createMossyBranch } from './scene/branch.js';
import { createSpeciesAccessories } from './scene/speciesFeatures.js';
import { hornbillVoice } from './audio/hornbillVoice.js';
import {
  createRainforestEnvironment,
  createFeatherDetailBumpTexture,
  createForestDustMotes,
} from './scene/environment.js';

// ---------------------------------------------------------------------------
// Application State
// ---------------------------------------------------------------------------
const state = {
  lang: 'th',
  gender: 'male', // 'male' | 'female'
  speciesId: HORNBILL_SPECIES[0].id,
  searchQuery: '',
  dropdownOpen: false,
  annotationsVisible: true,
  motionEnabled: true,
  soundEnabled: true,
  petMode: false,
  activeCalloutId: null,
  dykOpen: false,
};

function getCurrentSpecies() {
  return HORNBILL_SPECIES.find((s) => s.id === state.speciesId) || HORNBILL_SPECIES[0];
}

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------
const canvas = document.getElementById('three-canvas');
const loadingOverlay = document.getElementById('loading-overlay');
const leaderSvg = document.getElementById('leader-lines-svg');
const annotationsLayer = document.getElementById('annotations-layer');
const petParticlesLayer = document.getElementById('pet-particles-layer');
const petStatusPill = document.getElementById('pet-status-pill');
const petStatusEmoji = document.getElementById('pet-status-emoji');
const petStatusText = document.getElementById('pet-status-text');

const ui = {
  eyebrow: document.getElementById('ui-eyebrow'),
  title: document.getElementById('ui-title'),
  subtitle: document.getElementById('ui-subtitle'),
  tagline: document.getElementById('ui-tagline'),
  genderLabel: document.getElementById('ui-gender-label'),
  maleLabel: document.getElementById('ui-male-label'),
  femaleLabel: document.getElementById('ui-female-label'),
  genderDesc: document.getElementById('ui-gender-desc'),
  pouchSwatch: document.getElementById('pouch-swatch'),
  iucnLabel: document.getElementById('ui-iucn-label'),
  iucnBadge: document.getElementById('ui-iucn-badge'),
  iucnScale: document.getElementById('iucn-scale'),
  sizeLabel: document.getElementById('ui-size-label'),
  sizeValue: document.getElementById('ui-size-value'),
  sizeBarBase: document.getElementById('size-bar-base'),
  sizeBarRange: document.getElementById('size-bar-range'),
  childMarker: document.getElementById('ui-child-marker'),
  speciesPicker: document.getElementById('species-picker'),
  speciesSearch: document.getElementById('species-search'),
  speciesSearchClear: document.getElementById('species-search-clear'),
  speciesPrev: document.getElementById('species-prev'),
  speciesNext: document.getElementById('species-next'),
  speciesListToggle: document.getElementById('species-list-toggle'),
  speciesDropdown: document.getElementById('species-dropdown'),
  speciesDropdownMeta: document.getElementById('species-dropdown-meta'),
  speciesList: document.getElementById('species-list'),
  habitatLabel: document.getElementById('ui-habitat-label'),
  habitatValue: document.getElementById('ui-habitat-value'),
  dykTitle: document.getElementById('ui-dyk-title'),
  dykBody: document.getElementById('ui-dyk-body'),
  dykToggle: document.getElementById('dyk-toggle'),
  dykContent: document.getElementById('dyk-content'),
  dykChevron: document.getElementById('dyk-chevron'),
  hint: document.getElementById('ui-hint'),
  loadingTitle: document.getElementById('loading-title'),
  langTh: document.getElementById('lang-th'),
  langEn: document.getElementById('lang-en'),
  genderMale: document.getElementById('gender-male'),
  genderFemale: document.getElementById('gender-female'),
  btnZoomOut: document.getElementById('btn-zoom-out'),
  btnZoomIn: document.getElementById('btn-zoom-in'),
  btnReset: document.getElementById('btn-reset'),
  btnSound: document.getElementById('btn-sound'),
  iconSoundOn: document.getElementById('icon-sound-on'),
  iconSoundOff: document.getElementById('icon-sound-off'),
  btnPet: document.getElementById('btn-pet'),
  btnMotion: document.getElementById('btn-motion'),
  iconMotionPause: document.getElementById('icon-motion-pause'),
  iconMotionPlay: document.getElementById('icon-motion-play'),
  btnAnnotations: document.getElementById('btn-annotations'),
  btnFullscreen: document.getElementById('btn-fullscreen'),
  infoPanel: document.getElementById('info-panel'),
  mobilePanelToggle: document.getElementById('mobile-panel-toggle'),
};

// ---------------------------------------------------------------------------
// Three.js Scene, Renderer, Camera & Lighting
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Photorealistic Tropical Rainforest Canopy IBL reflections
scene.environment = createRainforestEnvironment(renderer);
scene.environmentIntensity = 0.92;

// Camera (slightly angled 3/4 editorial profile showing bill, casque, throat & tail)
const camera = new THREE.PerspectiveCamera(
  36,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

function getDefaultCameraPose() {
  const isDesktop = window.innerWidth > 900;
  // Offset target slightly left on desktop so the specimen sits centered in the open right area
  const targetX = isDesktop ? -0.42 : 0;
  return {
    position: new THREE.Vector3(targetX + 3.05, 0.88, 2.35),
    target: new THREE.Vector3(targetX, 0.24, 0.0),
  };
}

const initialPose = getDefaultCameraPose();
camera.position.copy(initialPose.position);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.target.copy(initialPose.target);
controls.minDistance = 1.55;
controls.maxDistance = 7.2;
controls.maxPolarAngle = Math.PI * 0.78;
controls.minPolarAngle = Math.PI * 0.14;
controls.enablePan = false;

// Natural sunlit rainforest lighting rig (warm canopy sun + cool sky fill + silhouette rim)
const hemiLight = new THREE.HemisphereLight(0xf6fae8, 0x2c3f24, 1.05);
hemiLight.position.set(0, 6, 0);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff1d4, 2.55);
keyLight.position.set(3.6, 5.2, 3.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 14;
keyLight.shadow.camera.left = -2.2;
keyLight.shadow.camera.right = 2.2;
keyLight.shadow.camera.top = 2.2;
keyLight.shadow.camera.bottom = -2.2;
keyLight.shadow.bias = -0.00035;
keyLight.shadow.normalBias = 0.015;
scene.add(keyLight);

// Soft cool sky bounce fill from opposite side to reveal detail in dark plumage
const fillLight = new THREE.DirectionalLight(0xcbe2f0, 0.72);
fillLight.position.set(-3.2, 1.6, 2.8);
scene.add(fillLight);

// Warm sunlit canopy rim light to carve out the black feather silhouette
const rimLight = new THREE.DirectionalLight(0xe4f5c4, 1.45);
rimLight.position.set(-3.6, 3.2, -3.4);
scene.add(rimLight);

// Subtle drifting sunlit rainforest dust/pollen motes
const forestMotes = createForestDustMotes(46);
scene.add(forestMotes);

// Subtle throat-pouch accent light that reacts when switching Male (yellow) / Female (blue)
const throatAccentLight = new THREE.PointLight(0xfbbf24, 0.85, 1.4, 1.8);
scene.add(throatAccentLight);

// Soft ground shadow plane beneath the branch
const shadowCatcher = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 8),
  new THREE.ShadowMaterial({ opacity: 0.12 })
);
shadowCatcher.rotation.x = -Math.PI / 2;
shadowCatcher.position.y = -1.45;
shadowCatcher.receiveShadow = true;
scene.add(shadowCatcher);

// ---------------------------------------------------------------------------
// Specimen Group (Bird + Mossy Branch + 4 Anatomical Pin Anchors)
// ---------------------------------------------------------------------------
const specimenGroup = new THREE.Group();
scene.add(specimenGroup);

const mossyBranch = createMossyBranch();
mossyBranch.position.set(0.0, -0.31, 0.06);
mossyBranch.rotation.y = 0.08;
specimenGroup.add(mossyBranch);

// Species-specific 3D accessories (White-crowned / Bushy-crested crests & Helmeted tail streamers)
const speciesAccessories = createSpeciesAccessories();
specimenGroup.add(speciesAccessories.headAccessoryRoot);
specimenGroup.add(speciesAccessories.tailAccessoryRoot);
const HEAD_CREST_BASE_POS = new THREE.Vector3(0.0, 1.18, 0.14);
const TAIL_STREAMER_BASE_POS = new THREE.Vector3(0.0, -0.78, -0.96);

// Anatomical callout anchors in specimenGroup local space
// Verified directly against normalized GLB vertex bounds (beak tip +Z=1.12, casque top Y=1.28, tail -Z=-1.12)
const CALLOUT_ANCHORS = [
  {
    id: 1,
    // 1. Throat pouch (ถุงใต้คอมีแถบดำ) — bare throat skin directly beneath lower mandible
    localPos: new THREE.Vector3(0.06, 0.90, 0.30),
    cardSide: 'right',
    cardSlotY: 0.62,
    focusOffset: new THREE.Vector3(1.45, 0.14, 1.15),
  },
  {
    id: 2,
    // 2. Ridged bill base (รอยหยักข้างปาก) — corrugated base of the pale beak
    localPos: new THREE.Vector3(0.08, 1.03, 0.62),
    cardSide: 'right',
    cardSlotY: 0.36,
    focusOffset: new THREE.Vector3(1.42, 0.18, 1.25),
  },
  {
    id: 3,
    // 3. Low corrugated casque (โหนกเตี้ยเป็นลอน) — upper ridge of the casque
    localPos: new THREE.Vector3(0.04, 1.24, 0.50),
    cardSide: 'right',
    cardSlotY: 0.12,
    focusOffset: new THREE.Vector3(1.45, 0.38, 1.18),
  },
  {
    id: 4,
    // 4. Pure white tail (หางขาวล้วน) — center of white tail feathers
    localPos: new THREE.Vector3(0.0, -0.58, -0.82),
    cardSide: 'left',
    cardSlotY: 0.76,
    focusOffset: new THREE.Vector3(1.75, -0.1, -1.45),
  },
];

const anchorObjects = new Map();
CALLOUT_ANCHORS.forEach((cfg) => {
  const obj = new THREE.Object3D();
  obj.position.copy(cfg.localPos);
  specimenGroup.add(obj);
  anchorObjects.set(cfg.id, obj);
});

// Subtle glowing anatomical ring on throat pouch that updates color for Male/Female
const throatRingGeo = new THREE.RingGeometry(0.055, 0.078, 32);
const throatRingMat = new THREE.MeshBasicMaterial({
  color: 0xfacc15,
  transparent: true,
  opacity: 0.55,
  side: THREE.DoubleSide,
  depthTest: false,
});
const throatRing = new THREE.Mesh(throatRingGeo, throatRingMat);
throatRing.position.copy(CALLOUT_ANCHORS[0].localPos);
specimenGroup.add(throatRing);

// Track loaded bird materials for subtle gender tint feedback & GPU lifelike motion shader
const birdMaterials = [];
let loadedBirdRoot = null;
let birdScale = 1.188;
let birdOffsetY = 0.16;

// Shared uniforms driving real-time organic avian animation + interactive pet/scratch + species morphing & recoloring
const motionUniforms = {
  uHeadYaw: { value: 0 },
  uHeadPitch: { value: 0 },
  uHeadRoll: { value: 0 },
  uBreath: { value: 0 },
  uTailPitch: { value: 0 },
  uTailSway: { value: 0 },
  uBodyShift: { value: 0 },
  uFluff: { value: 0 },       // Happy feather puff & micro-shiver when petted
  uFluffTime: { value: 0 },   // High-frequency shimmer phase for feather ruffle
  // Species-specific anatomical morphing & zone coloring uniforms
  uCasqueScale: { value: 0.56 },
  uCasqueCurve: { value: 0.0 },
  uCasqueColor: { value: new THREE.Color(0xe2c78a) },
  uBillColor: { value: new THREE.Color(0xf4eac8) },
  uHeadColor: { value: new THREE.Color(0x7c3b20) },
  uNeckColor: { value: new THREE.Color(0xf6f3ea) },
  uBodyColor: { value: new THREE.Color(0x1a1c1e) },
  uPouchColor: { value: new THREE.Color(0xfacc15) },
  uPouchBar: { value: 1.0 },
  uTailMode: { value: 0.0 },
  uBellyWhite: { value: 0.0 },
};

/**
 * Patches the bird's PBR material with:
 * 1. Real-time species-specific casque morphing & anatomical zone recoloring (all 13 Thai hornbills!)
 * 2. Smooth anatomical vertex-space animation (locked claws, head look-around, breathing, tail bob, pet fluff)
 */
function attachBirdMotionShader(material) {
  material.onBeforeCompile = (shader) => {
    Object.keys(motionUniforms).forEach((key) => {
      shader.uniforms[key] = motionUniforms[key];
    });

    shader.vertexShader =
      `
      uniform float uHeadYaw;
      uniform float uHeadPitch;
      uniform float uHeadRoll;
      uniform float uBreath;
      uniform float uTailPitch;
      uniform float uTailSway;
      uniform float uBodyShift;
      uniform float uFluff;
      uniform float uFluffTime;
      uniform float uCasqueScale;
      uniform float uCasqueCurve;
      varying vec3 vBirdPos;

      mat3 rotX(float a) {
        float c = cos(a), s = sin(a);
        return mat3(1.0, 0.0, 0.0,  0.0, c, -s,  0.0, s, c);
      }
      mat3 rotY(float a) {
        float c = cos(a), s = sin(a);
        return mat3(c, 0.0, s,  0.0, 1.0, 0.0,  -s, 0.0, c);
      }
      mat3 rotZ(float a) {
        float c = cos(a), s = sin(a);
        return mat3(c, -s, 0.0,  s, c, 0.0,  0.0, 0.0, 1.0);
      }
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vBirdPos = position;

      // 0. Species-specific casque height & upward horn-curve morphing
      float casqueMask = smoothstep(0.75, 0.87, transformed.y)
        * smoothstep(0.08, 0.26, transformed.z)
        * (1.0 - smoothstep(0.56, 0.78, transformed.z));
      if (casqueMask > 0.001) {
        float baseY = 0.77;
        float h = max(0.0, transformed.y - baseY);
        transformed.y = baseY + h * mix(1.0, uCasqueScale, casqueMask);
        // Upward & forward rhinoceros-horn curl on front of casque
        float frontMask = smoothstep(0.30, 0.62, transformed.z);
        transformed.y += uCasqueCurve * 0.42 * casqueMask * frontMask;
        transformed.z += uCasqueCurve * 0.14 * casqueMask * frontMask;
      }

      // 1. Subtle perch weight shift above the locked claws (claws around y ≈ -0.40)
      float upperMask = smoothstep(-0.34, 0.08, transformed.y);
      transformed.x += uBodyShift * 0.022 * upperMask;
      transformed.y += abs(uBodyShift) * 0.012 * upperMask;

      // 2. Rhythmic chest breathing expansion + happy feather fluff when petted/scratched
      float breathMask = smoothstep(-0.24, 0.05, transformed.y)
        * (1.0 - smoothstep(0.24, 0.52, transformed.y))
        * smoothstep(-0.35, 0.06, transformed.z);
      float fluffWave = sin(uFluffTime * 26.0 + transformed.y * 12.0) * 0.012 * uFluff;
      transformed.xz *= (1.0 + uBreath * 0.038 * breathMask + uFluff * 0.055 * breathMask + fluffWave * upperMask);
      transformed.y += uBreath * 0.014 * upperMask;

      // 3. Alert avian head look-around (yaw, pitch, tilt) pivoted at base of neck
      float headMask = smoothstep(0.22, 0.48, transformed.y);
      if (headMask > 0.001) {
        vec3 neckPivot = vec3(0.0, 0.35, 0.08);
        vec3 rel = transformed - neckPivot;
        mat3 headRot = rotY(uHeadYaw * headMask)
          * rotX(uHeadPitch * headMask)
          * rotZ(uHeadRoll * headMask);
        transformed = neckPivot + headRot * rel;
      }

      // 4. Natural tail counterbalance bob & breeze sway
      float tailMask = smoothstep(-0.26, -0.58, transformed.z);
      if (tailMask > 0.001) {
        vec3 tailPivot = vec3(0.0, -0.22, -0.32);
        vec3 tRel = transformed - tailPivot;
        mat3 tailRot = rotX(uTailPitch * tailMask) * rotY(uTailSway * tailMask);
        transformed = tailPivot + tailRot * tRel;
      }
      `
    );

    shader.fragmentShader =
      `
      uniform vec3 uCasqueColor;
      uniform vec3 uBillColor;
      uniform vec3 uHeadColor;
      uniform vec3 uNeckColor;
      uniform vec3 uBodyColor;
      uniform vec3 uPouchColor;
      uniform float uPouchBar;
      uniform float uTailMode;
      uniform float uBellyWhite;
      varying vec3 vBirdPos;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>

      // Preserve subtle texture luminance variation so surfaces stay organic & detailed
      float origLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
      float shadeMod = mix(0.76, 1.18, clamp(origLum, 0.0, 1.0));

      // Keep the bird's eye & iris untouched for lifelike expression
      float eyeDist = length(vec2(vBirdPos.y - 0.70, vBirdPos.z - 0.19));
      float notEye = smoothstep(0.075, 0.12, eyeDist);

      // 1. Casque color (top ridge above bill)
      float fCasque = smoothstep(0.76, 0.84, vBirdPos.y)
        * smoothstep(0.10, 0.25, vBirdPos.z)
        * (1.0 - smoothstep(0.62, 0.78, vBirdPos.z));
      diffuseColor.rgb = mix(diffuseColor.rgb, uCasqueColor * shadeMod, fCasque * 0.88);

      // 2. Bill color (forward of face)
      float fBill = smoothstep(0.32, 0.44, vBirdPos.z)
        * smoothstep(0.26, 0.40, vBirdPos.y)
        * (1.0 - fCasque);
      diffuseColor.rgb = mix(diffuseColor.rgb, uBillColor * shadeMod, fBill * 0.84);

      // 3. Crown & head color
      float fHead = smoothstep(0.58, 0.70, vBirdPos.y)
        * (1.0 - smoothstep(0.18, 0.34, vBirdPos.z))
        * (1.0 - fCasque)
        * notEye;
      diffuseColor.rgb = mix(diffuseColor.rgb, uHeadColor * mix(0.82, 1.15, origLum), fHead * 0.86);

      // 4. Neck color
      float fNeck = smoothstep(0.22, 0.36, vBirdPos.y)
        * (1.0 - smoothstep(0.55, 0.68, vBirdPos.y))
        * (1.0 - smoothstep(0.20, 0.34, vBirdPos.z))
        * notEye;
      diffuseColor.rgb = mix(diffuseColor.rgb, uNeckColor * mix(0.84, 1.12, origLum), fNeck * 0.86);

      // 5. Throat pouch & optional black diagonal bar (Wreathed vs Plain-pouched!)
      float fPouch = smoothstep(0.46, 0.56, vBirdPos.y)
        * (1.0 - smoothstep(0.66, 0.75, vBirdPos.y))
        * smoothstep(0.08, 0.18, vBirdPos.z)
        * (1.0 - smoothstep(0.30, 0.40, vBirdPos.z))
        * notEye;
      vec3 pouchCol = uPouchColor * mix(0.86, 1.12, origLum);
      if (uPouchBar > 0.5) {
        float barDist = abs((vBirdPos.y - 0.57) - (vBirdPos.z - 0.22) * 0.35);
        float barMask = 1.0 - smoothstep(0.018, 0.032, barDist);
        pouchCol = mix(pouchCol, vec3(0.05, 0.05, 0.06), barMask * 0.94);
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, pouchCol, fPouch * 0.92);

      // 6. Body plumage (brown for Brown hornbills, black for dark hornbills) & optional white belly (Oriental Pied)
      float fBody = (1.0 - smoothstep(0.16, 0.32, vBirdPos.y))
        * smoothstep(-0.46, -0.26, vBirdPos.z)
        * smoothstep(-0.34, -0.18, vBirdPos.y); // preserve gray claws
      diffuseColor.rgb = mix(diffuseColor.rgb, uBodyColor * mix(0.78, 1.16, origLum), fBody * 0.78);

      if (uBellyWhite > 0.5) {
        float fBelly = fBody * smoothstep(-0.14, 0.08, vBirdPos.z) * (1.0 - smoothstep(0.02, 0.16, vBirdPos.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.95, 0.93) * shadeMod, fBelly * 0.92);
      }

      // 7. Tail feather patterns (0=pure white, 1=white+black band, 2=half black/half white, 3=dark+white tip)
      float fTail = smoothstep(-0.42, -0.54, vBirdPos.z);
      if (fTail > 0.01) {
        vec3 tailCol = vec3(0.95, 0.96, 0.93) * shadeMod;
        if (uTailMode > 0.5 && uTailMode < 1.5) {
          // Bold black central band (Great, Rhinoceros, Helmeted)
          float band = smoothstep(-0.56, -0.60, vBirdPos.z) * (1.0 - smoothstep(-0.74, -0.78, vBirdPos.z));
          tailCol = mix(tailCol, vec3(0.07, 0.08, 0.09), band * 0.94);
        } else if (uTailMode >= 1.5 && uTailMode < 2.5) {
          // Half-black base, half-white tip (Rufous-necked, Wrinkled)
          float baseBlack = smoothstep(-0.72, -0.66, vBirdPos.z);
          tailCol = mix(tailCol, vec3(0.08, 0.09, 0.10), baseBlack * 0.92);
        } else if (uTailMode >= 2.5) {
          // Dark tail with crisp white tips (Oriental Pied, Black, Bushy-crested, Brown)
          float whiteTip = smoothstep(-0.76, -0.82, vBirdPos.z);
          tailCol = mix(uBodyColor * shadeMod, vec3(0.94, 0.95, 0.93) * shadeMod, whiteTip);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, tailCol, fTail * 0.92);
      }
      `
    );
  };
  material.needsUpdate = true;
}

// Compute the exact same anatomical deformation for 3D callout anchor points so pins stay locked to moving parts
const _pivot = new THREE.Vector3();
const _rel = new THREE.Vector3();
const _euler = new THREE.Euler();

function applyAnchorMotion(basePos, outPos, isHeadAnchor, isTailAnchor) {
  outPos.copy(basePos);
  const rawY = (basePos.y - birdOffsetY) / birdScale;

  // Perch shift + breathing lift
  const upperMask = THREE.MathUtils.smoothstep(rawY, -0.34, 0.08);
  outPos.x += motionUniforms.uBodyShift.value * 0.022 * birdScale * upperMask;
  outPos.y += (Math.abs(motionUniforms.uBodyShift.value) * 0.012 + motionUniforms.uBreath.value * 0.014) * birdScale * upperMask;

  if (isHeadAnchor) {
    const headMask = THREE.MathUtils.smoothstep(rawY, 0.22, 0.48);
    _pivot.set(0.0, 0.35 * birdScale + birdOffsetY, 0.08 * birdScale);
    _rel.copy(outPos).sub(_pivot);
    _euler.set(
      motionUniforms.uHeadPitch.value * headMask,
      motionUniforms.uHeadYaw.value * headMask,
      motionUniforms.uHeadRoll.value * headMask,
      'YXZ'
    );
    _rel.applyEuler(_euler);
    outPos.copy(_pivot).add(_rel);
  } else if (isTailAnchor) {
    const rawZ = basePos.z / birdScale;
    const tailMask = THREE.MathUtils.smoothstep(-rawZ, 0.26, 0.58);
    _pivot.set(0.0, -0.22 * birdScale + birdOffsetY, -0.32 * birdScale);
    _rel.copy(outPos).sub(_pivot);
    _euler.set(
      motionUniforms.uTailPitch.value * tailMask,
      motionUniforms.uTailSway.value * tailMask,
      0,
      'XYZ'
    );
    _rel.applyEuler(_euler);
    outPos.copy(_pivot).add(_rel);
  }
}

// Load public/models/wreathed-hornbill.glb (uses BASE_URL so GitHub Pages subpaths resolve cleanly)
const loader = new GLTFLoader();
loader.load(
  `${import.meta.env.BASE_URL}models/wreathed-hornbill.glb`,
  (gltf) => {
    const model = gltf.scene;
    loadedBirdRoot = model;

    // Auto-center & normalize scale
    const rawBox = new THREE.Box3().setFromObject(model);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const rawCenter = rawBox.getCenter(new THREE.Vector3());

    const targetHeight = 2.25;
    const scale = targetHeight / rawSize.y;
    birdScale = scale;
    birdOffsetY = 0.16;
    model.scale.setScalar(scale);

    // Center X/Z and place feet right on top of the mossy branch
    model.position.set(
      -rawCenter.x * scale,
      -rawCenter.y * scale + birdOffsetY,
      -rawCenter.z * scale
    );

    const featherBump = createFeatherDetailBumpTexture();

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          const srcMats = Array.isArray(child.material)
            ? child.material
            : [child.material];
          const upgraded = srcMats.map((src) => {
            // Upgrade to MeshPhysicalMaterial for realistic iridescent feather sheen,
            // glossy keratin clearcoat on beak/eye, and tactile micro-feather bump grain
            const phys = new THREE.MeshPhysicalMaterial({
              color: src.color ? src.color.clone() : new THREE.Color(0xffffff),
              map: src.map || null,
              normalMap: src.normalMap || null,
              roughnessMap: src.roughnessMap || null,
              metalnessMap: src.metalnessMap || null,
              aoMap: src.aoMap || null,
              bumpMap: featherBump,
              bumpScale: 0.014,
              roughness: typeof src.roughness === 'number' ? Math.min(0.86, Math.max(0.32, src.roughness * 0.88)) : 0.62,
              metalness: typeof src.metalness === 'number' ? Math.min(0.15, src.metalness) : 0.04,
              envMapIntensity: 1.05,
              sheen: 0.52,
              sheenRoughness: 0.45,
              sheenColor: new THREE.Color(0x4b6352),
              clearcoat: 0.24,
              clearcoatRoughness: 0.34,
            });
            attachBirdMotionShader(phys);
            birdMaterials.push(phys);
            return phys;
          });
          child.material = Array.isArray(child.material) ? upgraded : upgraded[0];
        }
      }
    });

    specimenGroup.add(model);

    // Inspect actual scaled bounding box & align throat light
    const finalBox = new THREE.Box3().setFromObject(model);
    throatAccentLight.position.copy(CALLOUT_ANCHORS[0].localPos).add(new THREE.Vector3(0.35, 0.05, 0.35));

    // Expose read-only inspection helper for verification
    window.__hornbillDebug = {
      boxMin: finalBox.min.toArray(),
      boxMax: finalBox.max.toArray(),
      anchors: CALLOUT_ANCHORS.map((a) => ({ id: a.id, pos: a.localPos.toArray() })),
      meshCount: birdMaterials.length,
    };

    applyGenderVisuals();

    // Fade out loading overlay
    loadingOverlay.classList.add('opacity-0', 'pointer-events-none');
    setTimeout(() => {
      loadingOverlay.style.display = 'none';
    }, 500);
  },
  undefined,
  (err) => {
    console.error('Failed to load wreathed-hornbill.glb:', err);
    ui.loadingTitle.textContent = 'ไม่สามารถโหลดไฟล์โมเดล 3 มิติได้';
  }
);

// ---------------------------------------------------------------------------
// Smooth Camera Focus Animation
// ---------------------------------------------------------------------------
const camAnim = {
  active: false,
  startTime: 0,
  duration: 780,
  fromPos: new THREE.Vector3(),
  toPos: new THREE.Vector3(),
  fromTarget: new THREE.Vector3(),
  toTarget: new THREE.Vector3(),
};

function animateCameraTo(toPos, toTarget, duration = 780) {
  camAnim.active = true;
  camAnim.startTime = performance.now();
  camAnim.duration = duration;
  camAnim.fromPos.copy(camera.position);
  camAnim.toPos.copy(toPos);
  camAnim.fromTarget.copy(controls.target);
  camAnim.toTarget.copy(toTarget);
}

// Cancel programmatic animation if user grabs the canvas
controls.addEventListener('start', () => {
  camAnim.active = false;
});

function focusCallout(id) {
  if (state.activeCalloutId === id) {
    // Clicking active pin again resets view
    resetCamera();
    return;
  }
  const cfg = CALLOUT_ANCHORS.find((a) => a.id === id);
  const anchorObj = anchorObjects.get(id);
  if (!cfg || !anchorObj) return;

  state.activeCalloutId = id;
  updateCalloutActiveStyles();

  const worldPos = new THREE.Vector3();
  anchorObj.getWorldPosition(worldPos);
  const targetPos = worldPos.clone();
  const destCam = worldPos.clone().add(cfg.focusOffset);
  animateCameraTo(destCam, targetPos, 820);
}

function resetCamera() {
  state.activeCalloutId = null;
  updateCalloutActiveStyles();
  const pose = getDefaultCameraPose();
  animateCameraTo(pose.position, pose.target, 760);
}

function zoomCamera(factor) {
  camAnim.active = false;
  const offset = camera.position.clone().sub(controls.target);
  const currentDist = offset.length();
  const nextDist = THREE.MathUtils.clamp(
    currentDist * factor,
    controls.minDistance,
    controls.maxDistance
  );
  offset.setLength(nextDist);
  const dest = controls.target.clone().add(offset);
  animateCameraTo(dest, controls.target.clone(), 340);
}

// ---------------------------------------------------------------------------
// Dynamic 3D-to-2D Projected Callout Pins & SVG Leader Lines
// ---------------------------------------------------------------------------
const pinElements = new Map();
const cardElements = new Map();
const lineElements = new Map();

function buildAnnotationDOM() {
  annotationsLayer.innerHTML = '';
  leaderSvg.innerHTML = '';

  CALLOUT_ANCHORS.forEach((cfg) => {
    // Pin button
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'callout-pin';
    pin.textContent = String(cfg.id);
    pin.setAttribute('aria-label', `Feature ${cfg.id}`);
    pin.addEventListener('click', () => focusCallout(cfg.id));
    annotationsLayer.appendChild(pin);
    pinElements.set(cfg.id, pin);

    // Editorial white info card
    const card = document.createElement('div');
    card.className = 'callout-card';
    card.innerHTML = `
      <div class="flex items-center gap-2">
        <span class="callout-card-num">${cfg.id}</span>
        <h3 class="callout-card-title"></h3>
      </div>
      <p class="callout-card-body"></p>
    `;
    card.addEventListener('click', () => focusCallout(cfg.id));
    annotationsLayer.appendChild(card);
    cardElements.set(cfg.id, card);

    // SVG polyline leader line + tiny terminal dot
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const lineShadow = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    lineShadow.setAttribute('fill', 'none');
    lineShadow.setAttribute('stroke', 'rgba(22, 38, 25, 0.16)');
    lineShadow.setAttribute('stroke-width', '3.5');
    lineShadow.setAttribute('stroke-linecap', 'round');
    lineShadow.setAttribute('stroke-linejoin', 'round');

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', '#ffffff');
    line.setAttribute('stroke-width', '1.8');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-linejoin', 'round');

    g.appendChild(lineShadow);
    g.appendChild(line);
    leaderSvg.appendChild(g);
    lineElements.set(cfg.id, { g, line, lineShadow });
  });
}

function updateCalloutActiveStyles() {
  CALLOUT_ANCHORS.forEach((cfg) => {
    const isActive = state.activeCalloutId === cfg.id;
    pinElements.get(cfg.id)?.classList.toggle('active', isActive);
    cardElements.get(cfg.id)?.classList.toggle('active', isActive);
    const l = lineElements.get(cfg.id);
    if (l) {
      l.line.setAttribute('stroke', isActive ? '#f59e0b' : '#ffffff');
      l.line.setAttribute('stroke-width', isActive ? '2.4' : '1.8');
    }
  });
}

const tempVec = new THREE.Vector3();

function updateAnnotationsProjection() {
  if (!state.annotationsVisible) return;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const isDesktop = w > 900;
  const panelRightEdge = isDesktop ? 378 : 16;

  // Card horizontal anchor columns so cards sit cleanly in the margin without overlapping the bird
  const rightCardX = Math.max(panelRightEdge + 260, w - 252);
  const leftCardX = isDesktop ? panelRightEdge + 18 : 14;

  CALLOUT_ANCHORS.forEach((cfg) => {
    const anchorObj = anchorObjects.get(cfg.id);
    const pin = pinElements.get(cfg.id);
    const card = cardElements.get(cfg.id);
    const lineObj = lineElements.get(cfg.id);
    if (!anchorObj || !pin || !card || !lineObj) return;

    anchorObj.getWorldPosition(tempVec);
    tempVec.project(camera);

    // Hide if behind camera
    const behind = tempVec.z > 1;
    if (behind) {
      pin.style.opacity = '0';
      card.style.opacity = '0';
      lineObj.g.style.opacity = '0';
      return;
    }

    const px = (tempVec.x * 0.5 + 0.5) * w;
    const py = (-tempVec.y * 0.5 + 0.5) * h;

    pin.style.opacity = '1';
    pin.style.left = `${px}px`;
    pin.style.top = `${py}px`;

    // Position editorial card cleanly in its designated side rail
    const cardWidth = card.offsetWidth || 230;
    const cardHeight = card.offsetHeight || 76;

    let cardX;
    let cardY;

    if (isDesktop) {
      if (cfg.cardSide === 'right') {
        cardX = rightCardX;
      } else {
        cardX = leftCardX;
      }
      cardY = Math.min(h - cardHeight - 82, Math.max(20, cfg.cardSlotY * h - cardHeight / 2));
    } else {
      // Compact placement on narrow viewports
      cardX = cfg.id % 2 === 1 ? w - cardWidth - 12 : 12;
      cardY = Math.min(h - cardHeight - 84, Math.max(62, (0.14 + (cfg.id - 1) * 0.19) * h));
    }

    card.style.opacity = '1';
    card.style.left = `${cardX}px`;
    card.style.top = `${cardY}px`;

    // Connect pin center -> elbow -> nearest vertical edge of card
    const connectToLeftEdge = cardX > px;
    const cx = connectToLeftEdge ? cardX : cardX + cardWidth;
    const cy = cardY + Math.min(28, cardHeight * 0.42);
    const elbowX = connectToLeftEdge
      ? Math.max(px + 22, cx - 28)
      : Math.min(px - 22, cx + 28);

    const points = `${px.toFixed(1)},${py.toFixed(1)} ${elbowX.toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${cy.toFixed(1)}`;
    lineObj.g.style.opacity = '1';
    lineObj.line.setAttribute('points', points);
    lineObj.lineShadow.setAttribute('points', points);
  });
}

// ---------------------------------------------------------------------------
// UI Localization, Species Search/Selector & Gender Synchronization
// ---------------------------------------------------------------------------
const IUCN_STYLES = {
  LC: {
    step: 'bg-emerald-600 text-white shadow-[0_4px_12px_rgba(5,150,105,0.35)] ring-2 ring-emerald-300/80',
    badge: 'text-emerald-800 bg-emerald-100 border-emerald-300/70',
    pill: 'bg-emerald-100 text-emerald-800',
  },
  NT: {
    step: 'bg-teal-600 text-white shadow-[0_4px_12px_rgba(13,148,136,0.35)] ring-2 ring-teal-300/80',
    badge: 'text-teal-800 bg-teal-100 border-teal-300/70',
    pill: 'bg-teal-100 text-teal-800',
  },
  VU: {
    step: 'bg-amber-500 text-white shadow-[0_4px_12px_rgba(217,119,6,0.35)] ring-2 ring-amber-300/80',
    badge: 'text-amber-800 bg-amber-100 border-amber-300/70',
    pill: 'bg-amber-100 text-amber-800',
  },
  EN: {
    step: 'bg-orange-600 text-white shadow-[0_4px_12px_rgba(234,88,12,0.35)] ring-2 ring-orange-300/80',
    badge: 'text-orange-800 bg-orange-100 border-orange-300/70',
    pill: 'bg-orange-100 text-orange-800',
  },
  CR: {
    step: 'bg-red-600 text-white shadow-[0_4px_12px_rgba(220,38,38,0.38)] ring-2 ring-red-300/80',
    badge: 'text-red-800 bg-red-100 border-red-300/70',
    pill: 'bg-red-100 text-red-800',
  },
};

let targetSpecimenScale = 1.0;

function filterSpeciesList(query) {
  const q = query.trim().toLowerCase();
  if (!q) return HORNBILL_SPECIES;
  return HORNBILL_SPECIES.filter((sp) => {
    const hay = [
      sp.th.name,
      sp.th.commonEn,
      sp.th.sci,
      sp.th.tagline,
      sp.th.habitat,
      sp.en.name,
      sp.en.habitat,
      sp.iucn,
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}

function renderSpeciesDropdown() {
  const t = UI_STRINGS[state.lang];
  const matches = filterSpeciesList(state.searchQuery);
  ui.speciesDropdownMeta.textContent = t.speciesCount(matches.length, HORNBILL_SPECIES.length);
  ui.speciesSearchClear.classList.toggle('hidden', state.searchQuery.length === 0);

  if (matches.length === 0) {
    ui.speciesList.innerHTML = `<div class="px-3.5 py-4 text-center text-xs text-forest-700/70">${t.noResults}</div>`;
    return;
  }

  ui.speciesList.innerHTML = matches
    .map((sp) => {
      const loc = sp[state.lang];
      const isSelected = sp.id === state.speciesId;
      const iucnPill = IUCN_STYLES[sp.iucn]?.pill || IUCN_STYLES.VU.pill;
      return `
        <button type="button" data-species-id="${sp.id}" class="w-full text-left px-3 py-2 flex items-center gap-2.5 transition-colors ${
          isSelected ? 'bg-sage-200/75' : 'hover:bg-sage-100/80'
        }">
          <span class="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15" style="background:${sp.accentHex}"></span>
          <div class="min-w-0 flex-1">
            <p class="text-[12px] font-semibold text-forest-950 truncate">${loc.name}</p>
            <p class="text-[10.5px] font-serif italic text-forest-700/80 truncate">${loc.sci}</p>
          </div>
          <span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${iucnPill}">${sp.iucn}</span>
        </button>
      `;
    })
    .join('');

  ui.speciesList.querySelectorAll('button[data-species-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectSpecies(btn.getAttribute('data-species-id'));
      setDropdownOpen(false);
    });
  });
}

function setDropdownOpen(open) {
  state.dropdownOpen = open;
  ui.speciesDropdown.classList.toggle('hidden', !open);
  if (open) {
    renderSpeciesDropdown();
  }
}

function selectSpecies(id) {
  const sp = HORNBILL_SPECIES.find((s) => s.id === id);
  if (!sp) return;
  state.speciesId = sp.id;
  targetSpecimenScale = sp.scaleFactor;
  hornbillVoice.setPitchScale(sp.voicePitch);

  renderTextContent();
  applyGenderVisuals();
  if (state.dropdownOpen) {
    renderSpeciesDropdown();
  }
  // Reset dyk height if currently open so new text never clips
  if (state.dykOpen) {
    ui.dykContent.style.maxHeight = `${ui.dykContent.scrollHeight + 24}px`;
  }
}

function stepSpecies(delta) {
  const idx = HORNBILL_SPECIES.findIndex((s) => s.id === state.speciesId);
  const nextIdx = (idx + delta + HORNBILL_SPECIES.length) % HORNBILL_SPECIES.length;
  selectSpecies(HORNBILL_SPECIES[nextIdx].id);
}

function renderTextContent() {
  const t = UI_STRINGS[state.lang];
  const sp = getCurrentSpecies();
  const loc = sp[state.lang];
  const spIndex = HORNBILL_SPECIES.findIndex((s) => s.id === sp.id) + 1;

  document.documentElement.lang = state.lang;

  ui.eyebrow.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-forest-600"></span>${t.eyebrow}`;
  ui.speciesSearch.placeholder = t.searchPlaceholder;
  ui.speciesListToggle.textContent = `${spIndex}/${HORNBILL_SPECIES.length}`;

  ui.title.textContent = loc.name;
  ui.subtitle.innerHTML = `${loc.commonEn} <span class="not-italic text-forest-700/50 mx-1">·</span> <span>${loc.sci}</span>`;
  ui.tagline.textContent = loc.tagline;

  ui.genderLabel.textContent = t.genderLabel;
  ui.maleLabel.textContent = t.maleLabel;
  ui.femaleLabel.textContent = t.femaleLabel;
  ui.genderDesc.textContent = loc.genderDesc[state.gender];

  // Dynamic IUCN Red List highlight & color
  ui.iucnLabel.textContent = t.iucnLabel;
  const iucnStyle = IUCN_STYLES[sp.iucn] || IUCN_STYLES.VU;
  ui.iucnBadge.textContent = t.iucnNames[sp.iucn];
  ui.iucnBadge.className = `text-[11px] font-semibold border px-2 py-0.5 rounded-full ${iucnStyle.badge}`;

  ui.iucnScale.querySelectorAll('.iucn-step').forEach((el) => {
    const code = el.getAttribute('data-iucn');
    if (code === sp.iucn) {
      el.className = `iucn-step active text-center py-1.5 rounded-lg text-[12px] font-bold transition-all ${iucnStyle.step}`;
    } else {
      el.className = 'iucn-step text-center py-1.5 rounded-lg text-[11px] font-semibold bg-forest-950/[0.05] text-forest-900/45 transition-all';
    }
  });

  // Dynamic Body Length comparison bar (0 to 130 cm scale, 120 cm child marker at 92.3%)
  ui.sizeLabel.textContent = t.sizeLabel;
  ui.sizeValue.textContent = loc.sizeValue;
  ui.childMarker.textContent = t.childMarker;
  const basePct = Math.min(100, (sp.cmMin / 130) * 100);
  const rangePct = Math.min(100 - basePct, Math.max(4, ((sp.cmMax - sp.cmMin) / 130) * 100));
  ui.sizeBarBase.style.width = `${basePct.toFixed(1)}%`;
  ui.sizeBarRange.style.left = `${basePct.toFixed(1)}%`;
  ui.sizeBarRange.style.width = `${rangePct.toFixed(1)}%`;

  ui.habitatLabel.textContent = t.habitatLabel;
  ui.habitatValue.textContent = loc.habitat;
  ui.dykTitle.textContent = t.dykTitle;
  ui.dykBody.textContent = loc.dyk;
  ui.hint.textContent = t.hint;
  ui.loadingTitle.textContent = t.loadingTitle;
  ui.mobilePanelToggle.querySelector('span').textContent = t.mobileToggle;

  ui.btnZoomOut.title = t.tooltips.zoomOut;
  ui.btnZoomIn.title = t.tooltips.zoomIn;
  ui.btnReset.title = t.tooltips.reset;
  ui.btnSound.title = t.tooltips.sound;
  ui.btnPet.title = t.tooltips.pet;
  ui.btnMotion.title = t.tooltips.motion;
  ui.btnAnnotations.title = t.tooltips.annotations;
  ui.btnFullscreen.title = t.tooltips.fullscreen;

  if (state.petMode) {
    petStatusText.textContent = t.pet.modeActive;
  }

  // Update 4 callout card texts for the active species
  loc.callouts.forEach((c) => {
    const card = cardElements.get(c.id);
    if (!card) return;
    card.querySelector('.callout-card-title').textContent = c.title;
    card.querySelector('.callout-card-body').textContent = c.body;
  });

  // Update language toggle pills
  const isTh = state.lang === 'th';
  ui.langTh.className = `toggle-pill px-2.5 py-1 text-[11px] font-semibold rounded-full transition-all ${
    isTh ? 'bg-forest-900 text-white shadow-sm' : 'text-forest-800/80 hover:text-forest-950'
  }`;
  ui.langEn.className = `toggle-pill px-2.5 py-1 text-[11px] font-semibold rounded-full transition-all ${
    !isTh ? 'bg-forest-900 text-white shadow-sm' : 'text-forest-800/80 hover:text-forest-950'
  }`;

  if (state.dropdownOpen) {
    renderSpeciesDropdown();
  }
}

function applyGenderVisuals() {
  const isMale = state.gender === 'male';
  const sp = getCurrentSpecies();
  const pouchCfg = sp.pouchColors[state.gender];

  // Update gender toggle buttons
  ui.genderMale.className = `gender-btn flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition-all ${
    isMale ? 'bg-forest-900 text-white shadow-sm' : 'text-forest-800/80 hover:text-forest-950'
  }`;
  ui.genderFemale.className = `gender-btn flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition-all ${
    !isMale ? 'bg-forest-900 text-white shadow-sm' : 'text-forest-800/80 hover:text-forest-950'
  }`;

  // Update throat pouch visual swatch & optional black bar
  ui.pouchSwatch.className = `shrink-0 mt-0.5 w-8 h-8 rounded-xl border border-black/10 shadow-inner relative overflow-hidden transition-colors duration-300 bg-gradient-to-b ${pouchCfg.grad}`;
  const barEl = ui.pouchSwatch.firstElementChild;
  if (barEl) {
    barEl.style.display = pouchCfg.bar ? 'block' : 'none';
  }

  // Update gender description text
  ui.genderDesc.textContent = sp[state.lang].genderDesc[state.gender];

  // Subtle 3D throat pouch light & indicator ring shift
  throatAccentLight.color.setHex(pouchCfg.ringHex);
  throatAccentLight.intensity = isMale ? 0.95 : 1.1;
  throatRingMat.color.setHex(pouchCfg.ringHex);

  // Apply full anatomical species + sex visual profile (casque morph, zone colors, tail pattern, 3D accessories)
  const vis = SPECIES_VISUALS[sp.id] || SPECIES_VISUALS.wreathed;
  const sexVis = isMale ? vis.male : vis.female;
  const billHex = !isMale && vis.femaleBillColor ? vis.femaleBillColor : vis.billColor;
  const casqueHex = !isMale && vis.femaleBillColor ? vis.femaleBillColor : vis.casqueColor;

  motionUniforms.uCasqueScale.value = vis.casqueScale;
  motionUniforms.uCasqueCurve.value = vis.casqueCurve;
  motionUniforms.uCasqueColor.value.setHex(casqueHex);
  motionUniforms.uBillColor.value.setHex(billHex);
  motionUniforms.uHeadColor.value.setHex(sexVis.head);
  motionUniforms.uNeckColor.value.setHex(sexVis.neck);
  motionUniforms.uBodyColor.value.setHex(sexVis.body);
  motionUniforms.uPouchColor.value.setHex(sexVis.pouch);
  motionUniforms.uPouchBar.value = vis.pouchBar ? 1.0 : 0.0;
  motionUniforms.uTailMode.value = vis.tailMode;
  motionUniforms.uBellyWhite.value = vis.bellyWhite ? 1.0 : 0.0;

  speciesAccessories.applySpeciesAccessories(vis);

  // Keep base material neutral white so our anatomical zone shader renders accurate species colors
  birdMaterials.forEach((mat) => {
    if (mat.color) {
      mat.color.setHex(0xffffff);
    }
  });
}

// ---------------------------------------------------------------------------
// Event Listeners
// ---------------------------------------------------------------------------
ui.langTh.addEventListener('click', () => {
  if (state.lang !== 'th') {
    state.lang = 'th';
    renderTextContent();
  }
});

ui.langEn.addEventListener('click', () => {
  if (state.lang !== 'en') {
    state.lang = 'en';
    renderTextContent();
  }
});

ui.genderMale.addEventListener('click', () => {
  if (state.gender !== 'male') {
    state.gender = 'male';
    applyGenderVisuals();
  }
});

ui.genderFemale.addEventListener('click', () => {
  if (state.gender !== 'female') {
    state.gender = 'female';
    applyGenderVisuals();
  }
});

// Collapsible "Did you know?" card
ui.dykToggle.addEventListener('click', () => {
  state.dykOpen = !state.dykOpen;
  ui.dykToggle.setAttribute('aria-expanded', String(state.dykOpen));
  ui.dykChevron.style.transform = state.dykOpen ? 'rotate(180deg)' : 'rotate(0deg)';
  if (state.dykOpen) {
    ui.dykContent.style.maxHeight = `${ui.dykContent.scrollHeight + 16}px`;
    ui.dykContent.style.opacity = '1';
  } else {
    ui.dykContent.style.maxHeight = '0px';
    ui.dykContent.style.opacity = '0';
  }
});

// ---------------------------------------------------------------------------
// Interactive Petting & Scratching System (Raycaster + Particles + Audio Coo)
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

const petState = {
  isRubbing: false,
  isHoveringBird: false,
  pointerDownPos: { x: 0, y: 0 },
  lastRubPos: { x: 0, y: 0 },
  lastParticleTime: 0,
  lastSoundTime: 0,
  toastTimer: null,
  // Target additive offsets driven by scratching/petting (smoothly decay back to 0)
  energy: 0,
  zone: null, // 'head' | 'throat' | 'belly' | 'tail'
  addYaw: 0,
  addPitch: 0,
  addRoll: 0,
  addTailWag: 0,
  fluff: 0,
};

function playHappyChirp(zone) {
  hornbillVoice.playZoneCall(zone);
}

function spawnPetParticle(clientX, clientY, zone) {
  const now = performance.now();
  if (now - petState.lastParticleTime < 75) return;
  petState.lastParticleTime = now;

  const symbolsByZone = {
    head: ['✨', '💛', '🪶'],
    throat: ['💛', '✨', '🎵'],
    belly: ['🪶', '✨', '💚'],
    tail: ['🪶', '✨', '❗'],
  };
  const pool = symbolsByZone[zone] || ['✨', '💛', '🪶'];
  const el = document.createElement('span');
  el.className = 'pet-particle';
  el.textContent = pool[Math.floor(Math.random() * pool.length)];
  const dx = (Math.random() - 0.5) * 48;
  const rot = (Math.random() - 0.5) * 34;
  el.style.left = `${clientX + (Math.random() - 0.5) * 14}px`;
  el.style.top = `${clientY + (Math.random() - 0.5) * 14}px`;
  el.style.setProperty('--dx', `${dx.toFixed(1)}px`);
  el.style.setProperty('--rot', `${rot.toFixed(1)}deg`);

  petParticlesLayer.appendChild(el);
  setTimeout(() => el.remove(), 980);
}

function showPetToast(zone, durationMs = 2000) {
  const t = UI_STRINGS[state.lang].pet;
  const emojiMap = { head: '💛', throat: '✨', belly: '🪶', tail: '🎵' };
  petStatusEmoji.textContent = zone ? emojiMap[zone] : '✋';
  petStatusText.textContent = zone ? t[zone] : t.modeActive;
  petStatusPill.classList.add('visible');

  clearTimeout(petState.toastTimer);
  if (!state.petMode) {
    petState.toastTimer = setTimeout(() => {
      petStatusPill.classList.remove('visible');
    }, durationMs);
  } else if (zone) {
    petState.toastTimer = setTimeout(() => {
      if (state.petMode) {
        petStatusEmoji.textContent = '✋';
        petStatusText.textContent = UI_STRINGS[state.lang].pet.modeActive;
      }
    }, durationMs);
  }
}

function classifyBirdZone(worldPoint) {
  const localPt = specimenGroup.worldToLocal(worldPoint.clone());
  if (localPt.z < -0.42) return 'tail';
  if (localPt.y > 0.94) return 'head';
  if (localPt.y > 0.62 && localPt.z > 0.14) return 'throat';
  return 'belly';
}

function hitTestBird(clientX, clientY) {
  if (!loadedBirdRoot) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(loadedBirdRoot, true);
  return hits.length > 0 ? hits[0] : null;
}

function triggerPetReaction(hit, clientX, clientY, intensity = 1.0) {
  const zone = classifyBirdZone(hit.point);
  petState.zone = zone;
  petState.energy = Math.min(1.0, petState.energy + 0.42 * intensity);
  petState.fluff = Math.min(1.0, petState.fluff + 0.55 * intensity);

  if (zone === 'head') {
    // Lean head affectionately & tilt into the scratch
    petState.addRoll = 0.24;
    petState.addPitch = -0.14;
    petState.addYaw = 0.12;
  } else if (zone === 'throat') {
    // Lift chin happily for throat pouch scratches
    petState.addPitch = -0.22;
    petState.addRoll = -0.14;
    petState.addYaw = 0.06;
  } else if (zone === 'belly') {
    // Happy feather fluff + gentle nod
    petState.addPitch = 0.1;
    petState.addRoll = 0.1;
    petState.addTailWag = 0.14;
  } else if (zone === 'tail') {
    // Playful tail wag & surprised glance back
    petState.addYaw = -0.34;
    petState.addTailWag = 0.28;
    petState.addPitch = 0.08;
  }

  spawnPetParticle(clientX, clientY, zone);
  playHappyChirp(zone);
  showPetToast(zone, 1800);
}

function setPetMode(enabled) {
  state.petMode = enabled;
  ui.btnPet.classList.toggle('pet-active', enabled);
  ui.btnPet.setAttribute('aria-pressed', String(enabled));
  annotationsLayer.classList.toggle('pet-mode-active', enabled);
  if (enabled) {
    showPetToast(null);
  } else {
    petState.isRubbing = false;
    controls.enabled = true;
    canvas.classList.remove('pet-rubbing', 'pet-hover');
    petStatusPill.classList.remove('visible');
  }
}

// Canvas pointer events for continuous rubbing (in Pet Mode or Shift+Drag) and tap-to-pet (always on!)
canvas.addEventListener('pointerdown', (e) => {
  hornbillVoice.unlock();
  petState.pointerDownPos = { x: e.clientX, y: e.clientY };
  petState.lastRubPos = { x: e.clientX, y: e.clientY };

  if (state.petMode || e.shiftKey) {
    const hit = hitTestBird(e.clientX, e.clientY);
    if (hit) {
      petState.isRubbing = true;
      controls.enabled = false;
      canvas.classList.add('pet-rubbing');
      triggerPetReaction(hit, e.clientX, e.clientY, 0.9);
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (petState.isRubbing) {
    const dx = e.clientX - petState.lastRubPos.x;
    const dy = e.clientY - petState.lastRubPos.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const hit = hitTestBird(e.clientX, e.clientY);
      if (hit) {
        triggerPetReaction(hit, e.clientX, e.clientY, Math.min(1.2, dist / 18));
        petState.lastRubPos = { x: e.clientX, y: e.clientY };
      }
    }
    return;
  }

  // Hover cursor hint in Pet Mode
  if (state.petMode) {
    const hit = hitTestBird(e.clientX, e.clientY);
    petState.isHoveringBird = Boolean(hit);
    canvas.classList.toggle('pet-hover', petState.isHoveringBird);
  }
});

window.addEventListener('pointerup', (e) => {
  if (petState.isRubbing) {
    petState.isRubbing = false;
    controls.enabled = true;
    canvas.classList.remove('pet-rubbing');
    return;
  }

  // Even in normal orbit mode, a quick tap/click directly on the bird gives a friendly pet!
  const moveDist = Math.hypot(
    e.clientX - petState.pointerDownPos.x,
    e.clientY - petState.pointerDownPos.y
  );
  if (e.target === canvas && moveDist < 6) {
    const hit = hitTestBird(e.clientX, e.clientY);
    if (hit) {
      triggerPetReaction(hit, e.clientX, e.clientY, 1.0);
    }
  }
});

// Species Search & Selector events
ui.speciesSearch.addEventListener('focus', () => {
  setDropdownOpen(true);
});

ui.speciesSearch.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  setDropdownOpen(true);
});

ui.speciesSearch.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    setDropdownOpen(false);
    ui.speciesSearch.blur();
  } else if (e.key === 'Enter') {
    const matches = filterSpeciesList(state.searchQuery);
    if (matches.length > 0) {
      selectSpecies(matches[0].id);
      setDropdownOpen(false);
      ui.speciesSearch.blur();
    }
  }
});

ui.speciesSearchClear.addEventListener('click', () => {
  state.searchQuery = '';
  ui.speciesSearch.value = '';
  renderSpeciesDropdown();
  ui.speciesSearch.focus();
});

ui.speciesListToggle.addEventListener('click', () => {
  setDropdownOpen(!state.dropdownOpen);
});

ui.speciesPrev.addEventListener('click', () => stepSpecies(-1));
ui.speciesNext.addEventListener('click', () => stepSpecies(1));

document.addEventListener('pointerdown', (e) => {
  if (state.dropdownOpen && !ui.speciesPicker.contains(e.target)) {
    setDropdownOpen(false);
  }
});

// Bottom-right toolbar controls
ui.btnZoomOut.addEventListener('click', () => zoomCamera(1.22));
ui.btnZoomIn.addEventListener('click', () => zoomCamera(0.8));
ui.btnReset.addEventListener('click', () => resetCamera());

ui.btnSound.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  hornbillVoice.setEnabled(state.soundEnabled);
  ui.btnSound.classList.toggle('active', state.soundEnabled);
  ui.btnSound.setAttribute('aria-pressed', String(state.soundEnabled));
  ui.iconSoundOn.classList.toggle('hidden', !state.soundEnabled);
  ui.iconSoundOff.classList.toggle('hidden', state.soundEnabled);
  if (state.soundEnabled) {
    hornbillVoice.unlock();
    hornbillVoice.playZoneCall('head');
  }
});

ui.btnPet.addEventListener('click', () => {
  hornbillVoice.unlock();
  setPetMode(!state.petMode);
});

ui.btnMotion.addEventListener('click', () => {
  state.motionEnabled = !state.motionEnabled;
  ui.btnMotion.classList.toggle('active', state.motionEnabled);
  ui.btnMotion.setAttribute('aria-pressed', String(state.motionEnabled));
  ui.iconMotionPause.classList.toggle('hidden', !state.motionEnabled);
  ui.iconMotionPlay.classList.toggle('hidden', state.motionEnabled);
});

ui.btnAnnotations.addEventListener('click', () => {
  state.annotationsVisible = !state.annotationsVisible;
  ui.btnAnnotations.classList.toggle('active', state.annotationsVisible);
  ui.btnAnnotations.setAttribute('aria-pressed', String(state.annotationsVisible));
  annotationsLayer.classList.toggle('annotations-hidden', !state.annotationsVisible);
  leaderSvg.classList.toggle('annotations-hidden', !state.annotationsVisible);
});

ui.btnFullscreen.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

// Mobile sidebar toggle
ui.mobilePanelToggle.addEventListener('click', () => {
  ui.infoPanel.classList.toggle('mobile-collapsed');
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------------
// Initialization & Render Loop
// ---------------------------------------------------------------------------
buildAnnotationDOM();
renderTextContent();
applyGenderVisuals();

const clock = new THREE.Clock();
let motionTime = 0;

// Smooth avian head-look choreography (alert poses with gentle holds, like a real perched hornbill)
const HEAD_KEYFRAMES = [
  { t: 0.0, yaw: 0.0, pitch: 0.0, roll: 0.0 },
  { t: 1.8, yaw: 0.24, pitch: -0.05, roll: 0.06 },   // Curious glance right & slight tilt
  { t: 3.4, yaw: 0.22, pitch: -0.03, roll: 0.05 },   // Hold attentively
  { t: 5.0, yaw: -0.22, pitch: 0.06, roll: -0.07 },  // Alert turn left & slight peer down
  { t: 6.7, yaw: -0.19, pitch: 0.05, roll: -0.05 },  // Hold
  { t: 8.2, yaw: 0.08, pitch: -0.09, roll: 0.02 },   // Brief look up toward canopy
  { t: 9.8, yaw: 0.0, pitch: 0.0, roll: 0.0 },       // Return to neutral profile
];
const HEAD_CYCLE = 11.2;

function sampleHeadChoreography(time) {
  const ct = time % HEAD_CYCLE;
  let k0 = HEAD_KEYFRAMES[HEAD_KEYFRAMES.length - 1];
  let k1 = HEAD_KEYFRAMES[0];
  let segStart = k0.t;
  let segEnd = HEAD_CYCLE;

  for (let i = 0; i < HEAD_KEYFRAMES.length; i++) {
    const next = HEAD_KEYFRAMES[(i + 1) % HEAD_KEYFRAMES.length];
    const endT = i === HEAD_KEYFRAMES.length - 1 ? HEAD_CYCLE : next.t;
    if (ct >= HEAD_KEYFRAMES[i].t && ct <= endT) {
      k0 = HEAD_KEYFRAMES[i];
      k1 = next;
      segStart = k0.t;
      segEnd = endT;
      break;
    }
  }
  const u = Math.min(1, Math.max(0, (ct - segStart) / Math.max(0.001, segEnd - segStart)));
  // Quintic smoothstep for crisp-yet-organic avian head motion
  const s = u * u * u * (u * (u * 6 - 15) + 10);
  return {
    yaw: THREE.MathUtils.lerp(k0.yaw, k1.yaw, s),
    pitch: THREE.MathUtils.lerp(k0.pitch, k1.pitch, s),
    roll: THREE.MathUtils.lerp(k0.roll, k1.roll, s),
  };
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(0.05, clock.getDelta());

  if (state.motionEnabled) {
    motionTime += delta;
  }

  // Lifelike multi-layered avian animation (smoothly relaxes to neutral when paused)
  const targetBlend = state.motionEnabled ? 1.0 : 0.0;
  const lerpRate = 1 - Math.exp(-delta * 5.5);

  if (loadedBirdRoot) {
    const head = sampleHeadChoreography(motionTime);
    const breath = Math.sin(motionTime * 2.15) * 0.5 + 0.5; // Gentle natural breathing
    const tailPitch = Math.sin(motionTime * 1.45) * 0.065 + Math.sin(motionTime * 3.1) * 0.018;
    const tailSway = Math.cos(motionTime * 0.95) * 0.045;
    const bodyShift = Math.sin(motionTime * 0.65) * 0.55;

    // Smoothly decay interactive pet/scratch reaction offsets
    const petDecay = Math.exp(-delta * 2.4);
    petState.energy *= petDecay;
    petState.fluff *= Math.exp(-delta * 3.0);
    petState.addYaw *= petDecay;
    petState.addPitch *= petDecay;
    petState.addRoll *= petDecay;
    petState.addTailWag *= petDecay;

    const happyTailWag = Math.sin(performance.now() * 0.022) * petState.addTailWag;
    const happyHeadBob = Math.sin(performance.now() * 0.014) * 0.055 * petState.energy;

    motionUniforms.uHeadYaw.value = THREE.MathUtils.lerp(
      motionUniforms.uHeadYaw.value,
      head.yaw * targetBlend + petState.addYaw,
      lerpRate
    );
    motionUniforms.uHeadPitch.value = THREE.MathUtils.lerp(
      motionUniforms.uHeadPitch.value,
      head.pitch * targetBlend + petState.addPitch + happyHeadBob,
      lerpRate
    );
    motionUniforms.uHeadRoll.value = THREE.MathUtils.lerp(
      motionUniforms.uHeadRoll.value,
      head.roll * targetBlend + petState.addRoll,
      lerpRate
    );
    motionUniforms.uBreath.value = THREE.MathUtils.lerp(
      motionUniforms.uBreath.value,
      breath * targetBlend + petState.energy * 0.55,
      lerpRate
    );
    motionUniforms.uTailPitch.value = THREE.MathUtils.lerp(
      motionUniforms.uTailPitch.value,
      tailPitch * targetBlend + happyTailWag * 0.7,
      lerpRate
    );
    motionUniforms.uTailSway.value = THREE.MathUtils.lerp(
      motionUniforms.uTailSway.value,
      tailSway * targetBlend + happyTailWag,
      lerpRate
    );
    motionUniforms.uBodyShift.value = THREE.MathUtils.lerp(
      motionUniforms.uBodyShift.value,
      bodyShift * targetBlend,
      lerpRate
    );
    motionUniforms.uFluff.value = petState.fluff;
    motionUniforms.uFluffTime.value = performance.now() * 0.001;

    // Smoothly scale specimen to reflect real body-size proportion of selected species
    const curScale = specimenGroup.scale.x;
    const nextScale = THREE.MathUtils.lerp(curScale, targetSpecimenScale, lerpRate);
    specimenGroup.scale.setScalar(nextScale);

    // Sync the 4 3D callout anchors, throat pouch ring & species 3D accessories with moving head/tail
    CALLOUT_ANCHORS.forEach((cfg) => {
      const anchorObj = anchorObjects.get(cfg.id);
      if (!anchorObj) return;
      applyAnchorMotion(cfg.localPos, anchorObj.position, cfg.id <= 3, cfg.id === 4);
    });
    throatRing.position.copy(anchorObjects.get(1).position);

    applyAnchorMotion(HEAD_CREST_BASE_POS, speciesAccessories.headAccessoryRoot.position, true, false);
    speciesAccessories.headAccessoryRoot.rotation.set(
      motionUniforms.uHeadPitch.value,
      motionUniforms.uHeadYaw.value,
      motionUniforms.uHeadRoll.value,
      'YXZ'
    );

    applyAnchorMotion(TAIL_STREAMER_BASE_POS, speciesAccessories.tailAccessoryRoot.position, false, true);
    speciesAccessories.tailAccessoryRoot.rotation.set(
      motionUniforms.uTailPitch.value,
      motionUniforms.uTailSway.value,
      0,
      'XYZ'
    );
  }

  // Gentle rainforest breeze on the mossy branch leaves
  const leaves = mossyBranch.userData.animatedLeaves;
  if (leaves) {
    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      const breeze = Math.sin(motionTime * 1.9 + lf.phase) * lf.amp * targetBlend;
      lf.mesh.rotation.x = lf.baseRx + breeze;
      lf.mesh.rotation.z = lf.baseRz + breeze * 0.7;
    }
  }

  // Gentle sunlit forest pollen/dust motes floating in 3D space
  if (forestMotes) {
    const posAttr = forestMotes.geometry.attributes.position;
    const { phases, baseY } = forestMotes.userData;
    const tMote = performance.now() * 0.00055;
    for (let i = 0; i < posAttr.count; i++) {
      posAttr.setY(i, baseY[i] + Math.sin(tMote + phases[i]) * 0.14);
    }
    posAttr.needsUpdate = true;
    forestMotes.rotation.y = tMote * 0.08;
  }

  // Keep throat pouch indicator ring facing camera with soft pulse
  throatRing.quaternion.copy(camera.quaternion);
  const pulse = 1 + Math.sin(motionTime * 2.8) * 0.14;
  throatRing.scale.setScalar(pulse);
  throatRingMat.opacity = state.annotationsVisible ? 0.35 + Math.sin(motionTime * 2.8) * 0.15 : 0;

  // Smooth camera transition
  if (camAnim.active) {
    const t = Math.min(1, (performance.now() - camAnim.startTime) / camAnim.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
    controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
    if (t >= 1) {
      camAnim.active = false;
    }
  }

  controls.update();
  renderer.render(scene, camera);
  updateAnnotationsProjection();
}

animate();
