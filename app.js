import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// ============================================================
// Base Catalogs: Original Caravans & Original Tractor Cars
// ============================================================
const CARAVAN_CATALOG = {
  hobby: {
    key: 'hobby',
    kind: 'caravan',
    file: './hobby_460_ufe.glb',
    fileName: 'hobby_460_ufe.glb',
    title: 'Hobby 460 UFe',
    shortTitle: 'Hobby 460',
    desc: 'Modelo 3D original de la Hobby 460 UFe con sus cotas oficiales y nodos Blender → Godot 4.',
    spec: {
      name: 'Hobby 460 UFe',
      bodyLength: 5.464,
      drawbarLength: 1.176,
      width: 2.300,
      roofHeight: 2.631,
      floorHeight: 0.580,
      frontSlope: 0.350,
      hitchHeight: 0.390,
      axleDist: 4.080,
      trackWidth: 1.850,
      wheelDiameter: 0.630,
      wheelWidth: 0.195,
      suspensionTravel: 0.060,
      cgHeight: 1.100,
      cgOffset: 0.280,
      jackknifeAngle: 78,
    },
  },
  adria: {
    key: 'adria',
    kind: 'caravan',
    file: './adria_optima_425.glb?v=2',
    fileName: 'adria_optima_425.glb',
    title: 'Adria Óptima 425',
    shortTitle: 'Adria 425',
    desc: 'Modelo 3D original de la Adria Óptima 425 (años 90) con sus cotas y nodos extraídos del .glb.',
    spec: {
      name: 'Adria Óptima 425',
      bodyLength: 4.246,
      drawbarLength: 1.368,
      width: 2.100,
      roofHeight: 2.530,
      floorHeight: 0.700,
      frontSlope: 0.280,
      hitchHeight: 0.390,
      axleDist: 3.496,
      trackWidth: 1.926,
      wheelDiameter: 0.560,
      wheelWidth: 0.165,
      suspensionTravel: 0.055,
      cgHeight: 1.000,
      cgOffset: 0.230,
      jackknifeAngle: 78,
    },
  },
};

const CAR_CATALOG = {
  tucson: {
    key: 'tucson',
    kind: 'car',
    file: './hyundai_tucson_2024.glb?v=2',
    fileName: 'hyundai_tucson_2024.glb',
    title: 'Hyundai Tucson 2024',
    shortTitle: 'Tucson 2024',
    desc: 'SUV tractor Hyundai Tucson 2024 original con interior completo, bola de enganche y nodos Blender → Godot 4.',
    spec: {
      name: 'Hyundai Tucson 2024',
      wheelbase: 2.680,
      frontOverhang: 0.905,
      rearOverhangToHitch: 1.015,
      ballProtrusion: 0.090,
      widthNoMirrors: 1.865,
      widthWithMirrors: 2.210,
      height: 1.650,
      hitchHeight: 0.390,
      maxSteerAngle: 36,
      steeringTurns: 2.5,
      curbWeight: 1620,
      maxTowCapacity: 1650,
      maxNoseWeight: 100,
      drivetrain: 'AWD',
      rearSuspensionStiffness: 38,
      wheelDiameter: 0.716,
      wheelWidth: 0.235,
      trackWidth: 1.618,
      cgHeight: 0.630,
      cgLongitudinal: 0.170,
    },
  },
  xtrail: {
    key: 'xtrail',
    kind: 'car',
    file: './nissan_xtrail_t33.glb?v=2',
    fileName: 'nissan_xtrail_t33.glb',
    title: 'Nissan X-Trail T33',
    shortTitle: 'X-Trail T33',
    desc: 'SUV tractor Nissan X-Trail T33 original con interior completo, bola de enganche y nodos Blender → Godot 4.',
    spec: {
      name: 'Nissan X-Trail T33',
      wheelbase: 2.705,
      frontOverhang: 0.935,
      rearOverhangToHitch: 1.130,
      ballProtrusion: 0.090,
      widthNoMirrors: 1.840,
      widthWithMirrors: 2.184,
      height: 1.725,
      hitchHeight: 0.390,
      maxSteerAngle: 35,
      steeringTurns: 2.6,
      curbWeight: 1833,
      maxTowCapacity: 1800,
      maxNoseWeight: 100,
      drivetrain: 'AWD',
      rearSuspensionStiffness: 42,
      wheelDiameter: 0.741,
      wheelWidth: 0.235,
      trackWidth: 1.588,
      cgHeight: 0.660,
      cgLongitudinal: 0.185,
    },
  },
};

const DRIVETRAIN_LABELS = {
  FWD: 'Delantera (FWD)',
  RWD: 'Trasera (RWD)',
  AWD: 'Total (AWD / 4×4)',
};

// ============================================================
// Saved Models Library (localStorage)
// ============================================================
const STORAGE_KEYS = {
  caravan: 'web_caravana_saved_caravans_v1',
  car: 'web_caravana_saved_cars_v1',
};

function loadSavedList(kind) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[kind]);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedList(kind, list) {
  try {
    localStorage.setItem(STORAGE_KEYS[kind], JSON.stringify(list));
  } catch (err) {
    console.warn('No se pudo guardar en localStorage:', err);
  }
}

const savedLibrary = {
  caravan: loadSavedList('caravan'),
  car: loadSavedList('car'),
};

function findModelEntry(kind, id) {
  const catalog = kind === 'car' ? CAR_CATALOG : CARAVAN_CATALOG;
  if (catalog[id]) return { ...catalog[id], isSaved: false, id };
  const found = savedLibrary[kind].find((item) => item.id === id);
  if (found) {
    return {
      id: found.id,
      key: found.id,
      kind,
      baseKey: found.baseKey,
      title: found.name,
      shortTitle: found.name,
      fileName: null,
      desc: `Modelo personalizado guardado en biblioteca (base: ${catalog[found.baseKey]?.title || found.baseKey}).`,
      spec: { ...found.spec, name: found.name },
      isSaved: true,
    };
  }
  const fallbackKey = kind === 'car' ? 'tucson' : 'hobby';
  return { ...catalog[fallbackKey], isSaved: false, id: fallbackKey };
}

function getAllEntries(kind) {
  const catalog = kind === 'car' ? CAR_CATALOG : CARAVAN_CATALOG;
  const originals = Object.keys(catalog).map((k) => findModelEntry(kind, k));
  const saved = savedLibrary[kind].map((s) => findModelEntry(kind, s.id));
  return [...originals, ...saved];
}

// ============================================================
// Application State
// ============================================================
let currentMode = 'caravans'; // 'caravans' | 'cars' | 'coupled' | 'custom'
let selectedCaravanId = 'hobby';
let selectedCarId = 'tucson';

let coupledCarId = 'tucson';
let coupledCaravanId = 'hobby';
let coupledArticulationDeg = 0;
let coupledSteerDeg = 0;

let customKind = 'caravan'; // 'caravan' | 'car'
let customBaseId = 'hobby';
let customParams = { ...CARAVAN_CATALOG.hobby.spec, name: 'Hobby 460 UFe (A medida)' };

let unitMode = 'mm';
let activeHighlightId = null;

// GLB Cache: 'caravan:hobby' | 'car:tucson' -> { scene, bodyMeshes, origMats, spec }
const glbCache = {};
const glbLoader = new GLTFLoader();

// ============================================================
// Math & Derived Spec Helpers
// ============================================================
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round3(v) {
  return Math.round(v * 1000) / 1000;
}

function getCaravanDerived(p) {
  const totalLength = p.drawbarLength + p.bodyLength;
  const halfWidth = p.width / 2;
  const wheelRadius = p.wheelDiameter / 2;
  const halfTrack = p.trackWidth / 2;
  const axleZ = -p.axleDist;
  const rearOverhang = Math.max(0.2, totalLength - p.axleDist);
  const cgZ = -(p.axleDist - p.cgOffset);
  const jockeyZ = -Math.min(0.45, p.drawbarLength * 0.42);
  return {
    totalLength,
    halfWidth,
    wheelRadius,
    halfTrack,
    axleZ,
    rearOverhang,
    cgZ,
    jockeyZ,
  };
}

function getCarDerived(p) {
  const ballProtrusion = p.ballProtrusion ?? 0.090;
  const bodyRearOverhang = Math.max(0.35, p.rearOverhangToHitch - ballProtrusion);
  const totalLength = p.frontOverhang + p.wheelbase + bodyRearOverhang;
  const totalLengthWithHitch = p.frontOverhang + p.wheelbase + p.rearOverhangToHitch;
  const frontBumperZ = totalLength / 2;
  const rearBumperZ = -totalLength / 2;
  const frontAxleZ = frontBumperZ - p.frontOverhang;
  const rearAxleZ = frontAxleZ - p.wheelbase;
  const hitchBallZ = rearAxleZ - p.rearOverhangToHitch;
  const halfWidthBody = p.widthNoMirrors / 2;
  const halfWidthMirrors = p.widthWithMirrors / 2;
  const wheelRadius = (p.wheelDiameter || 0.72) / 2;
  const halfTrack = (p.trackWidth || p.widthNoMirrors * 0.86) / 2;

  const steerRad = THREE.MathUtils.degToRad(Math.max(15, p.maxSteerAngle));
  const turningRadiusCenter = p.wheelbase / Math.tan(steerRad);
  const turningRadiusOuter = p.wheelbase / Math.sin(steerRad) + halfTrack;
  const steeringRatio = (p.steeringTurns * 360) / (2 * Math.max(15, p.maxSteerAngle));
  const rearSagMm = (p.maxNoseWeight * 9.81) / Math.max(10, p.rearSuspensionStiffness);

  return {
    ballProtrusion,
    bodyRearOverhang,
    totalLength,
    totalLengthWithHitch,
    frontBumperZ,
    rearBumperZ,
    frontAxleZ,
    rearAxleZ,
    hitchBallZ,
    halfWidthBody,
    halfWidthMirrors,
    wheelRadius,
    halfTrack,
    turningRadiusCenter,
    turningRadiusOuter,
    steeringRatio,
    rearSagMm,
  };
}

function clampCaravanParams(p) {
  p.bodyLength = clamp(p.bodyLength, 2.5, 8.0);
  p.drawbarLength = clamp(p.drawbarLength, 0.7, 1.8);
  p.width = clamp(p.width, 1.7, 2.6);
  p.floorHeight = clamp(p.floorHeight, 0.35, 0.85);
  p.roofHeight = clamp(p.roofHeight, p.floorHeight + 1.35, 3.2);
  p.frontSlope = clamp(p.frontSlope, 0.0, Math.min(0.7, p.bodyLength * 0.25));
  p.hitchHeight = clamp(p.hitchHeight, 0.28, p.floorHeight + 0.05);

  const minAxle = p.drawbarLength + 0.65;
  const maxAxle = p.drawbarLength + p.bodyLength - 0.65;
  p.axleDist = clamp(p.axleDist, minAxle, maxAxle);

  p.wheelDiameter = clamp(p.wheelDiameter, 0.45, 0.82);
  p.wheelWidth = clamp(p.wheelWidth, 0.135, 0.265);
  p.trackWidth = clamp(p.trackWidth, 1.2, p.width - p.wheelWidth - 0.004);
  p.suspensionTravel = clamp(p.suspensionTravel, 0.02, 0.15);

  p.cgHeight = clamp(p.cgHeight, 0.55, p.roofHeight - 0.25);
  p.cgOffset = clamp(p.cgOffset, -0.5, 0.8);
  p.jackknifeAngle = clamp(p.jackknifeAngle, 55, 88);
}

function clampCarParams(p) {
  p.wheelbase = clamp(p.wheelbase, 2.1, 3.6);
  p.frontOverhang = clamp(p.frontOverhang, 0.55, 1.35);
  p.rearOverhangToHitch = clamp(p.rearOverhangToHitch, 0.65, 1.65);
  p.ballProtrusion = clamp(p.ballProtrusion ?? 0.09, 0.05, 0.20);
  p.widthNoMirrors = clamp(p.widthNoMirrors, 1.55, 2.20);
  p.widthWithMirrors = clamp(p.widthWithMirrors, p.widthNoMirrors + 0.10, 2.55);
  p.height = clamp(p.height || 1.65, 1.30, 2.25);
  p.hitchHeight = clamp(p.hitchHeight, 0.30, 0.52);
  p.maxSteerAngle = clamp(p.maxSteerAngle, 25, 48);
  p.steeringTurns = clamp(p.steeringTurns, 1.8, 4.2);
  p.curbWeight = clamp(p.curbWeight, 1000, 3200);
  p.maxTowCapacity = clamp(p.maxTowCapacity, 750, 3500);
  p.maxNoseWeight = clamp(p.maxNoseWeight, 50, 180);
  p.rearSuspensionStiffness = clamp(p.rearSuspensionStiffness, 18, 90);
  p.wheelDiameter = clamp(p.wheelDiameter || 0.72, 0.56, 0.88);
  p.wheelWidth = clamp(p.wheelWidth || 0.235, 0.175, 0.305);
  p.trackWidth = clamp(p.trackWidth || p.widthNoMirrors * 0.86, 1.35, p.widthNoMirrors - p.wheelWidth - 0.02);
  p.cgHeight = clamp(p.cgHeight || 0.64, 0.42, 0.95);
  if (!DRIVETRAIN_LABELS[p.drivetrain]) p.drivetrain = 'AWD';
}

// ============================================================
// Automatic Spec Extraction from Loaded GLBs
// ============================================================
function extractCaravanSpecFromGlb(root, fallback) {
  root.updateMatrixWorld(true);
  const spec = { ...fallback };
  const wp = new THREE.Vector3();

  const fullBox = new THREE.Box3().setFromObject(root);
  if (!fullBox.isEmpty()) {
    const w = fullBox.max.x - fullBox.min.x;
    const h = fullBox.max.y;
    const totalLen = Math.abs(fullBox.min.z);
    if (w > 1.2 && w < 3.5) spec.width = round3(w);
    if (h > 1.5 && h < 4.0) spec.roofHeight = round3(h);

    let bestShellBox = null;
    let bestScore = -1;
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      const n = (obj.name || '').toLowerCase();
      if (n.includes('wheel')) return;
      const b = new THREE.Box3().setFromObject(obj);
      const bx = b.max.x - b.min.x;
      const by = b.max.y - b.min.y;
      const bz = b.max.z - b.min.z;
      if (bx > spec.width * 0.85 && b.max.y > spec.roofHeight * 0.88 && b.max.z < -0.45) {
        const vol = bx * by * bz;
        if (vol > bestScore) {
          bestScore = vol;
          bestShellBox = b;
        }
      }
    });

    if (bestShellBox) {
      const drawbar = Math.abs(bestShellBox.max.z);
      const bodyLen = bestShellBox.max.z - bestShellBox.min.z;
      const floorH = bestShellBox.min.y;
      if (drawbar >= 0.5 && drawbar <= 2.2) spec.drawbarLength = round3(drawbar);
      if (bodyLen >= 2.0 && bodyLen <= 9.0) spec.bodyLength = round3(bodyLen);
      if (floorH >= 0.3 && floorH <= 1.0) spec.floorHeight = round3(floorH);
    } else if (totalLen > 2.5 && totalLen < 11.0) {
      spec.drawbarLength = round3(Math.max(0.7, totalLen - spec.bodyLength));
    }
  }

  const hitchNode = root.getObjectByName('Hitch_Pivot');
  if (hitchNode) {
    hitchNode.getWorldPosition(wp);
    if (wp.y > 0.2 && wp.y < 0.8) spec.hitchHeight = round3(wp.y);
  }

  const axleNode = root.getObjectByName('Axle_Center');
  if (axleNode) {
    axleNode.getWorldPosition(wp);
    if (Math.abs(wp.z) > 1.0) spec.axleDist = round3(Math.abs(wp.z));
    if (wp.y > 0.2 && wp.y < 0.6) spec.wheelDiameter = round3(wp.y * 2);
  }

  const wheelL = root.getObjectByName('Wheel_L');
  const wheelR = root.getObjectByName('Wheel_R');
  if (wheelL && wheelR) {
    const pL = new THREE.Vector3();
    const pR = new THREE.Vector3();
    wheelL.getWorldPosition(pL);
    wheelR.getWorldPosition(pR);
    const track = Math.abs(pR.x - pL.x);
    if (track > 1.0 && track < 3.0) spec.trackWidth = round3(track);

    const wb = new THREE.Box3().setFromObject(wheelL);
    if (!wb.isEmpty()) {
      const wd = wb.max.y - wb.min.y;
      const ww = wb.max.x - wb.min.x;
      if (wd > 0.4 && wd < 0.9) spec.wheelDiameter = round3(wd);
      if (ww > 0.1 && ww < 0.35) spec.wheelWidth = round3(ww);
    }
  }

  const cgNode = root.getObjectByName('CG_Marker');
  if (cgNode) {
    cgNode.getWorldPosition(wp);
    if (wp.y > 0.4 && wp.y < 2.2) spec.cgHeight = round3(wp.y);
    const cgDist = Math.abs(wp.z);
    if (cgDist > 0.5) spec.cgOffset = round3(spec.axleDist - cgDist);
  }

  return spec;
}

function extractCarSpecFromGlb(root, fallback) {
  root.updateMatrixWorld(true);
  const spec = { ...fallback };
  const wp = new THREE.Vector3();
  const fullBox = new THREE.Box3().setFromObject(root);

  if (!fullBox.isEmpty()) {
    const wMirrors = fullBox.max.x - fullBox.min.x;
    const h = fullBox.max.y;
    if (wMirrors > 1.6 && wMirrors < 2.6) spec.widthWithMirrors = round3(wMirrors);
    if (h > 1.2 && h < 2.4) spec.height = round3(h);
  }

  const frontAxle = root.getObjectByName('Front_Axle_Center');
  const rearAxle = root.getObjectByName('Rear_Axle_Center');
  const hitchBall = root.getObjectByName('Hitch_Ball') || root.getObjectByName('Hitch_Pivot');

  let fz = null;
  let rz = null;
  if (frontAxle) {
    frontAxle.getWorldPosition(wp);
    fz = wp.z;
    if (wp.y > 0.25 && wp.y < 0.5) spec.wheelDiameter = round3(wp.y * 2);
  }
  if (rearAxle) {
    rearAxle.getWorldPosition(wp);
    rz = wp.z;
  }
  if (fz !== null && rz !== null) {
    spec.wheelbase = round3(Math.abs(fz - rz));
    if (!fullBox.isEmpty()) {
      spec.frontOverhang = round3(Math.max(0.5, fullBox.max.z - fz));
    }
  }
  if (hitchBall) {
    hitchBall.getWorldPosition(wp);
    if (wp.y > 0.25 && wp.y < 0.65) spec.hitchHeight = round3(wp.y);
    if (rz !== null) {
      spec.rearOverhangToHitch = round3(Math.abs(rz - wp.z));
    }
  }

  const wheelFL = root.getObjectByName('Wheel_FL');
  const wheelFR = root.getObjectByName('Wheel_FR');
  if (wheelFL && wheelFR) {
    const pL = new THREE.Vector3();
    const pR = new THREE.Vector3();
    wheelFL.getWorldPosition(pL);
    wheelFR.getWorldPosition(pR);
    const track = Math.abs(pR.x - pL.x);
    if (track > 1.2 && track < 2.2) spec.trackWidth = round3(track);
    const wb = new THREE.Box3().setFromObject(wheelFL);
    if (!wb.isEmpty()) {
      const wd = wb.max.y - wb.min.y;
      const ww = wb.max.x - wb.min.x;
      if (wd > 0.5 && wd < 0.95) spec.wheelDiameter = round3(wd);
      if (ww > 0.14 && ww < 0.35) spec.wheelWidth = round3(ww);
    }
  }

  const cgNode = root.getObjectByName('CG_Marker');
  if (cgNode) {
    cgNode.getWorldPosition(wp);
    if (wp.y > 0.35 && wp.y < 1.2) spec.cgHeight = round3(wp.y);
    if (fz !== null && rz !== null) {
      const midAxleZ = (fz + rz) / 2;
      spec.cgLongitudinal = round3(wp.z - midAxleZ);
    } else {
      spec.cgLongitudinal = round3(wp.z);
    }
  }

  return spec;
}

// ============================================================
// DOM References
// ============================================================
const viewport = document.getElementById('viewport');
const loadingOverlay = document.getElementById('loading-overlay');
const loadingText = document.getElementById('loading-text');
const modelTitleEl = document.getElementById('model-title');
const modelSubtitleEl = document.getElementById('model-subtitle');
const sidebarHeadingEl = document.getElementById('sidebar-heading');
const bannerTitleEl = document.getElementById('banner-title');
const bannerDescEl = document.getElementById('banner-desc');
const viewerSelectorTitle = document.getElementById('viewer-selector-title');
const viewerModelListEl = document.getElementById('viewer-model-list');
const vehicleSpecsSection = document.getElementById('vehicle-specs-section');
const vehicleSpecsGrid = document.getElementById('vehicle-specs-grid');
const nodesNoteEl = document.getElementById('nodes-note');

const paneViewer = document.getElementById('pane-viewer');
const paneCoupled = document.getElementById('pane-coupled');
const paneCustom = document.getElementById('pane-custom');

const dimListEl = document.getElementById('dim-list');
const nodesListEl = document.getElementById('nodes-list');
const derivedEl = document.getElementById('derived-readout');
const exportStatus = document.getElementById('export-status');
const customNameInput = document.getElementById('custom-name-input');
const customBaseListEl = document.getElementById('custom-base-list');
const customParamsContainer = document.getElementById('custom-params-container');
const savedLibraryHeading = document.getElementById('saved-library-heading');
const savedLibraryListEl = document.getElementById('saved-library-list');

const coupledCarSelect = document.getElementById('coupled-car-select');
const coupledCaravanSelect = document.getElementById('coupled-caravan-select');
const coupledArticRange = document.getElementById('coupled-articulation-range');
const coupledArticVal = document.getElementById('coupled-articulation-val');
const coupledSteerRange = document.getElementById('coupled-steer-range');
const coupledSteerVal = document.getElementById('coupled-steer-val');
const coupledAlertsEl = document.getElementById('coupled-alerts');
const coupledSummaryGrid = document.getElementById('coupled-summary-grid');
const coupledDimListEl = document.getElementById('coupled-dim-list');

const chkOfficial = document.getElementById('chk-official');
const chkEstimated = document.getElementById('chk-estimated');
const chkNodes = document.getElementById('chk-nodes');
const chkJackknife = document.getElementById('chk-jackknife');
const chkXray = document.getElementById('chk-xray');
const chkGrid = document.getElementById('chk-grid');
const unitSelect = document.getElementById('unit-select');

// ============================================================
// Three.js Scene, Camera, Renderers
// ============================================================
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x111317, 22, 62);

const camera = new THREE.PerspectiveCamera(42, viewport.clientWidth / viewport.clientHeight, 0.05, 140);
camera.position.set(6.2, 3.3, 3.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
viewport.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(viewport.clientWidth, viewport.clientHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.left = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
viewport.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 0.35;
controls.maxDistance = 36;
controls.target.set(0, 1.25, -3.32);
controls.update();

// Lighting & Studio Floor
const hemiLight = new THREE.HemisphereLight(0xdce8ff, 0x262933, 0.95);
hemiLight.position.set(0, 15, 0);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.85);
keyLight.position.set(10, 14, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 40;
keyLight.shadow.camera.left = -14;
keyLight.shadow.camera.right = 14;
keyLight.shadow.camera.top = 14;
keyLight.shadow.camera.bottom = -14;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x8bb6ff, 0.65);
fillLight.position.set(-10, 7, -10);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffcb8c, 0.45);
rimLight.position.set(0, 5, -14);
scene.add(rimLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.ShadowMaterial({ opacity: 0.42 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const gridGroup = new THREE.Group();
let gridMain = new THREE.GridHelper(32, 32, 0x3b4252, 0x232833);
gridMain.position.set(0, 0.001, -2.0);
gridGroup.add(gridMain);
scene.add(gridGroup);

// ============================================================
// Scene Hosts & Layer Groups
// ============================================================
const soloHost = new THREE.Group();
const coupledHost = new THREE.Group();
const coupledCarSlot = new THREE.Group();
const coupledCaravanPivot = new THREE.Group();
coupledHost.add(coupledCarSlot, coupledCaravanPivot);

const officialGroup = new THREE.Group();
const estimatedGroup = new THREE.Group();
const nodesGroup = new THREE.Group();
const jackknifeGroup = new THREE.Group();

scene.add(soloHost, coupledHost, officialGroup, estimatedGroup, nodesGroup, jackknifeGroup);

// Active procedural roots (disposed when rebuilt)
let activeProceduralModels = []; // [{ root, bodyMeshes, origMats }]
let activeExportRoot = null;

let dimensionRecords = [];
let nodeRecords = [];

// ============================================================
// Disposal & Cleanup Utilities
// ============================================================
function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.isCSS2DObject && child.element && child.element.parentNode) {
      child.element.parentNode.removeChild(child.element);
    }
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
  });
}

function clearGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    disposeObject3D(child);
  }
}

function detachAllModels() {
  // Detach cached GLBs safely without disposing them
  Object.values(glbCache).forEach((entry) => {
    if (entry.scene.parent) entry.scene.parent.remove(entry.scene);
    entry.scene.position.set(0, 0, 0);
    entry.scene.rotation.set(0, 0, 0);
    setFrontWheelSteer(entry.scene, 0);
  });

  // Dispose temporary procedural models
  activeProceduralModels.forEach((m) => {
    if (m.root.parent) m.root.parent.remove(m.root);
    disposeObject3D(m.root);
  });
  activeProceduralModels = [];
  activeExportRoot = null;

  coupledCarSlot.position.set(0, 0, 0);
  coupledCaravanPivot.position.set(0, 0, 0);
  coupledCaravanPivot.rotation.set(0, 0, 0);
}

function setFrontWheelSteer(carRoot, steerDeg) {
  if (!carRoot) return;
  const rad = THREE.MathUtils.degToRad(steerDeg);
  const fl = carRoot.getObjectByName('Wheel_FL');
  const fr = carRoot.getObjectByName('Wheel_FR');
  if (fl) fl.rotation.y = rad;
  if (fr) fr.rotation.y = rad;
}

// ============================================================
// Procedural 3D Caravan Builder
// ============================================================
function createCaravanMaterials(styleKey = 'hobby') {
  const isAdria = styleKey === 'adria';
  return {
    shell: new THREE.MeshStandardMaterial({ color: isAdria ? 0xf2efe6 : 0xeef1f5, roughness: 0.38, metalness: 0.05 }),
    skirt: new THREE.MeshStandardMaterial({ color: isAdria ? 0x454952 : 0x3b414c, roughness: 0.55, metalness: 0.15 }),
    stripe: new THREE.MeshStandardMaterial({ color: isAdria ? 0x2d6aa3 : 0xc97b32, roughness: 0.4, metalness: 0.12 }),
    windowGlass: new THREE.MeshStandardMaterial({ color: 0x16202b, roughness: 0.12, metalness: 0.55 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.6, metalness: 0.25 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x6f7785, roughness: 0.45, metalness: 0.72 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.85, metalness: 0.05 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xc8cfd9, roughness: 0.28, metalness: 0.82 }),
    tailRed: new THREE.MeshStandardMaterial({ color: 0xc9302c, roughness: 0.25, metalness: 0.1 }),
    tailAmber: new THREE.MeshStandardMaterial({ color: 0xe59a4a, roughness: 0.25, metalness: 0.1 }),
  };
}

function buildParametricCaravan(p, styleKey = 'hobby') {
  const d = getCaravanDerived(p);
  const mats = createCaravanMaterials(styleKey);

  const root = new THREE.Group();
  root.name = 'Caravan_Root';

  const hitchPivot = new THREE.Object3D();
  hitchPivot.name = 'Hitch_Pivot';
  hitchPivot.position.set(0, p.hitchHeight, 0);
  root.add(hitchPivot);

  const axleCenter = new THREE.Object3D();
  axleCenter.name = 'Axle_Center';
  axleCenter.position.set(0, d.wheelRadius, d.axleZ);
  root.add(axleCenter);

  const cgMarker = new THREE.Object3D();
  cgMarker.name = 'CG_Marker';
  cgMarker.position.set(0, p.cgHeight, d.cgZ);
  root.add(cgMarker);

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Caravan_Body';
  root.add(bodyGroup);

  const bodyMeshes = [];
  const frontZ = p.drawbarLength;
  const rearZ = d.totalLength;
  const bodyH = p.roofHeight - p.floorHeight;
  const slopeStartY = p.floorHeight + bodyH * 0.42;
  const rearBevel = Math.min(0.14, p.bodyLength * 0.03);
  const frontTopX = frontZ + p.frontSlope;

  const shape = new THREE.Shape();
  shape.moveTo(frontZ, p.floorHeight);
  shape.lineTo(rearZ, p.floorHeight);
  shape.lineTo(rearZ, p.roofHeight - rearBevel);
  shape.quadraticCurveTo(rearZ, p.roofHeight, rearZ - rearBevel, p.roofHeight);
  shape.lineTo(frontTopX + 0.08, p.roofHeight);
  shape.quadraticCurveTo(frontTopX, p.roofHeight, frontTopX - 0.03, p.roofHeight - 0.06);
  shape.lineTo(frontZ, slopeStartY);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, { depth: p.width, bevelEnabled: false, curveSegments: 10 });
  extrudeGeo.rotateY(Math.PI / 2);
  extrudeGeo.translate(-d.halfWidth, 0, 0);
  extrudeGeo.computeVertexNormals();

  const shellMesh = new THREE.Mesh(extrudeGeo, mats.shell);
  shellMesh.name = 'Caravan_Shell';
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  bodyGroup.add(shellMesh);
  bodyMeshes.push(shellMesh);

  const skirtH = Math.min(0.24, bodyH * 0.14);
  const skirtMesh = new THREE.Mesh(new THREE.BoxGeometry(p.width + 0.012, skirtH, p.bodyLength + 0.008), mats.skirt);
  skirtMesh.position.set(0, p.floorHeight + skirtH / 2, -(frontZ + p.bodyLength / 2));
  skirtMesh.castShadow = true;
  bodyGroup.add(skirtMesh);
  bodyMeshes.push(skirtMesh);

  const stripeY = p.floorHeight + bodyH * 0.44;
  const stripeLen = Math.max(0.5, p.bodyLength - 0.18);
  const stripeMesh = new THREE.Mesh(new THREE.BoxGeometry(p.width + 0.014, 0.075, stripeLen), mats.stripe);
  stripeMesh.position.set(0, stripeY, -(frontZ + p.bodyLength / 2));
  bodyGroup.add(stripeMesh);
  bodyMeshes.push(stripeMesh);

  // Side windows & door
  const winCount = p.bodyLength >= 5.0 ? 3 : 2;
  const winY = p.floorHeight + bodyH * 0.60;
  const winH = Math.min(0.62, bodyH * 0.30);
  const usableLen = p.bodyLength - p.frontSlope - 0.55;
  const winW = Math.min(1.05, (usableLen / winCount) * 0.62);

  for (let i = 0; i < winCount; i++) {
    const frac = (i + 0.5) / winCount;
    const wz = -(frontZ + p.frontSlope + 0.25 + frac * usableLen);

    const wLeft = new THREE.Mesh(new THREE.BoxGeometry(0.025, winH, winW), mats.windowGlass);
    wLeft.position.set(-d.halfWidth - 0.004, winY, wz);
    bodyGroup.add(wLeft);
    bodyMeshes.push(wLeft);

    if (i === 0 && p.bodyLength >= 3.2) {
      const doorH = Math.min(1.75, bodyH * 0.84);
      const doorW = Math.min(0.62, winW * 0.85);
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.022, doorH, doorW), mats.frame);
      doorFrame.position.set(d.halfWidth + 0.003, p.floorHeight + doorH / 2 + 0.04, wz);
      bodyGroup.add(doorFrame);
      bodyMeshes.push(doorFrame);

      const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.028, doorH - 0.05, doorW - 0.05), mats.shell);
      doorPanel.position.set(d.halfWidth + 0.005, p.floorHeight + doorH / 2 + 0.04, wz);
      bodyGroup.add(doorPanel);
      bodyMeshes.push(doorPanel);

      const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.032, doorH * 0.30, doorW * 0.62), mats.windowGlass);
      doorWin.position.set(d.halfWidth + 0.008, p.floorHeight + doorH * 0.72, wz);
      bodyGroup.add(doorWin);
      bodyMeshes.push(doorWin);
    } else {
      const wRight = new THREE.Mesh(new THREE.BoxGeometry(0.025, winH, winW), mats.windowGlass);
      wRight.position.set(d.halfWidth + 0.004, winY, wz);
      bodyGroup.add(wRight);
      bodyMeshes.push(wRight);
    }
  }

  // Front & rear windows + lights
  const slopeDy = p.roofHeight - slopeStartY;
  const slopeLen = Math.hypot(p.frontSlope, slopeDy);
  const slopeAngle = Math.atan2(p.frontSlope, slopeDy);
  const frontWin = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(1.35, p.width * 0.60), Math.min(0.58, slopeLen * 0.46), 0.025),
    mats.windowGlass
  );
  frontWin.position.set(0, slopeStartY + slopeDy * 0.50, -(frontZ + p.frontSlope * 0.50) + 0.006);
  frontWin.rotation.x = -slopeAngle;
  bodyGroup.add(frontWin);
  bodyMeshes.push(frontWin);

  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(Math.min(1.2, p.width * 0.52), winH * 0.9, 0.025), mats.windowGlass);
  rearWin.position.set(0, winY, -rearZ - 0.004);
  bodyGroup.add(rearWin);
  bodyMeshes.push(rearWin);

  [-1, 1].forEach((side) => {
    const lx = side * (d.halfWidth - 0.24);
    const ly = p.floorHeight + 0.20;
    const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.03), mats.tailRed);
    redLight.position.set(lx, ly, -rearZ - 0.01);
    bodyGroup.add(redLight);
    bodyMeshes.push(redLight);

    const ambLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.03), mats.tailAmber);
    ambLight.position.set(lx + side * 0.15, ly, -rearZ - 0.01);
    bodyGroup.add(ambLight);
    bodyMeshes.push(ambLight);
  });

  // Wheel arches
  const archR = d.wheelRadius + p.suspensionTravel + 0.03;
  [-1, 1].forEach((side) => {
    const archGeo = new THREE.TorusGeometry(archR, 0.032, 8, 22, Math.PI);
    archGeo.rotateY(Math.PI / 2);
    const arch = new THREE.Mesh(archGeo, mats.skirt);
    arch.position.set(side * (d.halfWidth + 0.008), d.wheelRadius, d.axleZ);
    bodyGroup.add(arch);
    bodyMeshes.push(arch);
  });

  // Chassis & A-frame drawbar
  const railX = Math.min(d.halfTrack - 0.18, d.halfWidth * 0.62);
  const railY = Math.max(d.wheelRadius + 0.06, p.floorHeight - 0.06);
  const railLen = p.bodyLength * 0.88;
  [-1, 1].forEach((side) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.10, railLen), mats.steel);
    rail.position.set(side * railX, railY, -(frontZ + railLen / 2));
    rail.castShadow = true;
    bodyGroup.add(rail);

    const start = new THREE.Vector3(0, p.hitchHeight, 0);
    const end = new THREE.Vector3(side * railX, railY, -frontZ - 0.05);
    const diff = new THREE.Vector3().subVectors(end, start);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.085, diff.length()), mats.steel);
    beam.position.copy(start).add(end).multiplyScalar(0.5);
    beam.lookAt(end);
    beam.castShadow = true;
    bodyGroup.add(beam);
  });

  const coupler = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.14, 14), mats.frame);
  coupler.rotation.x = Math.PI / 2;
  coupler.position.set(0, p.hitchHeight, -0.05);
  bodyGroup.add(coupler);

  const hitchBall = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), mats.steel);
  hitchBall.position.set(0, p.hitchHeight, 0);
  bodyGroup.add(hitchBall);

  const jockeyPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, Math.max(0.24, p.hitchHeight - 0.08), 12), mats.steel);
  jockeyPost.position.set(0.06, p.hitchHeight * 0.56, d.jockeyZ);
  bodyGroup.add(jockeyPost);

  const jockeyWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.048, 16), mats.tire);
  jockeyWheel.rotation.z = Math.PI / 2;
  jockeyWheel.position.set(0.06, Math.max(0.11, p.hitchHeight - 0.22), d.jockeyZ);
  bodyGroup.add(jockeyWheel);

  const axleTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, p.trackWidth - p.wheelWidth * 0.5, 14), mats.steel);
  axleTube.rotation.z = Math.PI / 2;
  axleTube.position.set(0, d.wheelRadius, d.axleZ);
  bodyGroup.add(axleTube);

  function createWheel(name, xPos) {
    const wGroup = new THREE.Group();
    wGroup.name = name;
    wGroup.position.set(xPos, d.wheelRadius, d.axleZ);

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(d.wheelRadius, d.wheelRadius, p.wheelWidth, 28), mats.tire);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    tire.receiveShadow = true;
    wGroup.add(tire);

    const rimR = d.wheelRadius * 0.58;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, p.wheelWidth + 0.008, 20), mats.rim);
    rim.rotation.z = Math.PI / 2;
    wGroup.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.28, rimR * 0.28, p.wheelWidth + 0.022, 14), mats.frame);
    hub.rotation.z = Math.PI / 2;
    wGroup.add(hub);
    return wGroup;
  }

  root.add(createWheel('Wheel_L', -d.halfTrack));
  root.add(createWheel('Wheel_R', +d.halfTrack));

  const origMats = new Map();
  bodyMeshes.forEach((m) => origMats.set(m, m.material));
  return { root, bodyMeshes, origMats };
}

// ============================================================
// Procedural 3D Tractor Car Builder (Detailed SUV: Tucson / X-Trail)
// ============================================================
function createCarMaterials(styleKey = 'tucson') {
  const isXtrail = styleKey === 'xtrail';
  return {
    body: new THREE.MeshStandardMaterial({
      color: isXtrail ? 0x525c66 : 0x67727b,
      roughness: 0.30,
      metalness: 0.46,
    }),
    cladding: new THREE.MeshStandardMaterial({
      color: 0x1d2026,
      roughness: 0.72,
      metalness: 0.08,
    }),
    pillarGloss: new THREE.MeshStandardMaterial({
      color: 0x111419,
      roughness: 0.18,
      metalness: 0.35,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x131d29,
      roughness: 0.08,
      metalness: 0.25,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: isXtrail ? 0xc8d0da : 0xd6dde8,
      roughness: isXtrail ? 0.28 : 0.22,
      metalness: isXtrail ? 0.82 : 0.88,
    }),
    grille: new THREE.MeshStandardMaterial({
      color: 0x15181e,
      roughness: 0.52,
      metalness: 0.35,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x5e6775,
      roughness: 0.36,
      metalness: 0.85,
    }),
    tire: new THREE.MeshStandardMaterial({
      color: 0x191b1f,
      roughness: 0.86,
      metalness: 0.04,
    }),
    rim: new THREE.MeshStandardMaterial({
      color: 0xcad2de,
      roughness: 0.24,
      metalness: 0.86,
    }),
    brake: new THREE.MeshStandardMaterial({
      color: 0x7a828f,
      roughness: 0.45,
      metalness: 0.78,
    }),
    headlight: new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      emissive: 0xa9c8f0,
      emissiveIntensity: 0.55,
      roughness: 0.14,
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: 0xd92626,
      emissive: 0x8a1212,
      emissiveIntensity: 0.45,
      roughness: 0.18,
    }),
    amber: new THREE.MeshStandardMaterial({
      color: 0xf09b32,
      emissive: 0x8a4e08,
      emissiveIntensity: 0.35,
      roughness: 0.20,
    }),
  };
}

function buildParametricCar(p, styleKey = 'tucson') {
  const isXtrail = styleKey === 'xtrail';
  const d = getCarDerived(p);
  const mats = createCarMaterials(styleKey);

  const root = new THREE.Group();
  root.name = 'Car_Root';

  // Godot 4 Reference Nodes
  const frontAxleNode = new THREE.Object3D();
  frontAxleNode.name = 'Front_Axle_Center';
  frontAxleNode.position.set(0, d.wheelRadius, d.frontAxleZ);
  root.add(frontAxleNode);

  const rearAxleNode = new THREE.Object3D();
  rearAxleNode.name = 'Rear_Axle_Center';
  rearAxleNode.position.set(0, d.wheelRadius, d.rearAxleZ);
  root.add(rearAxleNode);

  const hitchNode = new THREE.Object3D();
  hitchNode.name = 'Hitch_Ball';
  hitchNode.position.set(0, p.hitchHeight, d.hitchBallZ);
  root.add(hitchNode);

  const cgNode = new THREE.Object3D();
  cgNode.name = 'CG_Marker';
  cgNode.position.set(0, p.cgHeight, p.cgLongitudinal || 0.17);
  root.add(cgNode);

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Car_Body';
  root.add(bodyGroup);

  const bodyMeshes = [];
  const addBodyMesh = (mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bodyGroup.add(mesh);
    bodyMeshes.push(mesh);
    return mesh;
  };

  // Key vertical landmarks scaled to height & wheelRadius
  const clearance = Math.max(0.20, d.wheelRadius * 0.58);
  const bodySpanH = p.height - clearance;
  const beltY = clearance + bodySpanH * 0.56;
  const hoodFrontY = clearance + bodySpanH * 0.43;
  const hoodBaseY = beltY - 0.02;
  const roofY = p.height;

  // Longitudinal landmarks (shape X = -Z so rotateY(+PI/2) aligns front to +Z)
  const zFront = d.frontBumperZ;
  const zRear = d.rearBumperZ;
  const zHoodEnd = d.frontAxleZ - p.wheelbase * 0.18; // base of windshield
  const zRoofFront = zHoodEnd - d.totalLength * 0.15;
  const zRoofRear = zRear + (isXtrail ? d.totalLength * 0.075 : d.totalLength * 0.105);
  const zTailBelt = zRear + 0.05;

  const bodyW = p.widthNoMirrors;
  const halfW = d.halfWidthBody;
  const bevel = 0.04;

  // Helper to extrude a 2D side profile (in Z, Y) along X with optional top tumblehome taper
  function buildExtrudedProfile(pointsZY, widthX, bevelAmt, topTaperY = null, topScaleX = 1.0) {
    const sh = new THREE.Shape();
    pointsZY.forEach(([z, y], idx) => {
      if (idx === 0) sh.moveTo(-z, y);
      else sh.lineTo(-z, y);
    });
    sh.closePath();

    const innerW = Math.max(0.2, widthX - bevelAmt * 2);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: innerW,
      bevelEnabled: bevelAmt > 0,
      bevelThickness: bevelAmt,
      bevelSize: bevelAmt * 0.75,
      bevelSegments: 3,
      curveSegments: 8,
    });
    geo.rotateY(Math.PI / 2);
    geo.translate(-innerW / 2, 0, 0);

    if (topTaperY !== null && topScaleX !== 1.0) {
      const pos = geo.attributes.position;
      const [y0, y1] = topTaperY;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y > y0) {
          const t = clamp((y - y0) / Math.max(0.01, y1 - y0), 0, 1);
          const s = 1 - (1 - topScaleX) * t;
          pos.setX(i, pos.getX(i) * s);
        }
      }
      pos.needsUpdate = true;
    }
    geo.computeVertexNormals();
    return geo;
  }

  // 1. Sculpted Lower Body Shell with REAL semicircular wheel-arch cutouts!
  const archR = d.wheelRadius + 0.055;
  const archCy = d.wheelRadius + 0.015;
  const bottomY = clearance + 0.04;

  function buildArchPoints(axleZ) {
    const pts = [];
    const segs = 14;
    // Note: profile points are [z, y], and lowerProfile goes from front (+Z) to rear (-Z)
    // So arch starts at front edge (axleZ + archR) and sweeps over top to rear edge (axleZ - archR)
    for (let i = 0; i <= segs; i++) {
      const a = (Math.PI * i) / segs; // 0 -> PI
      const z = axleZ + Math.cos(a) * archR;
      const y = archCy + Math.sin(a) * archR;
      if (y >= bottomY) pts.push([z, y]);
    }
    return pts;
  }

  const lowerProfile = [
    [zFront - 0.10, bottomY],
    [d.frontAxleZ + archR, bottomY],
    ...buildArchPoints(d.frontAxleZ),
    [d.frontAxleZ - archR, bottomY],
    [d.rearAxleZ + archR, bottomY],
    ...buildArchPoints(d.rearAxleZ),
    [d.rearAxleZ - archR, bottomY],
    [zRear + 0.12, bottomY],
    [zRear + 0.02, clearance + 0.14],
    [zRear, clearance + 0.34],
    [zTailBelt, beltY + 0.02],
    [zHoodEnd, hoodBaseY],
    [zFront - 0.06, hoodFrontY],
    [zFront, hoodFrontY - 0.10],
    [zFront - 0.01, clearance + 0.16],
  ];
  const lowerGeo = buildExtrudedProfile(lowerProfile, bodyW, bevel, [clearance + 0.25, beltY], 0.94);
  const lowerMesh = addBodyMesh(new THREE.Mesh(lowerGeo, mats.body));
  lowerMesh.name = 'Car_Lower_Body';

  // Inner dark underbody / wheel-well floor (narrower than inner tire edge & well below the sloped hood)
  const innerFloorW = Math.max(0.6, (d.halfTrack - p.wheelWidth / 2 - 0.04) * 2);
  const innerFloorH = Math.max(0.24, hoodFrontY - bottomY - 0.16);
  const innerChassis = addBodyMesh(
    new THREE.Mesh(new THREE.BoxGeometry(innerFloorW, innerFloorH, d.totalLength - 0.34), mats.cladding)
  );
  innerChassis.position.set(0, bottomY + innerFloorH / 2, 0);

  // 2. Sculpted Tapered Greenhouse / Cabin (tumblehome from beltY to roofY)
  const cabFrontBot = [zHoodEnd + 0.04, beltY - 0.03];
  const cabRearBot = [zTailBelt - 0.02, beltY - 0.01];
  const cabRearTop = [zRoofRear, roofY - 0.02];
  const cabFrontTop = [zRoofFront, roofY - 0.01];
  const cabinProfile = [cabFrontBot, cabRearBot, cabRearTop, cabFrontTop];
  const cabBevel = 0.03;
  const cabinGeo = buildExtrudedProfile(cabinProfile, bodyW * 0.93, cabBevel, [beltY, roofY], 0.84);
  const cabinMesh = addBodyMesh(new THREE.Mesh(cabinGeo, mats.body));
  cabinMesh.name = 'Car_Cabin';

  // Rear roof spoiler lip
  const spoiler = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.76, 0.045, 0.16), mats.body));
  spoiler.position.set(0, roofY - 0.03, zRoofRear - 0.05);
  spoiler.rotation.x = 0.12;

  // 3. Tinted Glazing matching EXACT cabin slopes & outward normal offset (zero clipping!)
  function buildSlopedGlass(botZY, topZY, widthBot, widthTop, normalSignZ) {
    const [zB, yB] = botZY;
    const [zT, yT] = topZY;
    // Inset 10% from bottom and 10% from top along the exact slope
    const t0 = 0.08;
    const t1 = 0.90;
    const p0z = zB + (zT - zB) * t0;
    const p0y = yB + (yT - yB) * t0;
    const p1z = zB + (zT - zB) * t1;
    const p1y = yB + (yT - yB) * t1;

    const dz = p1z - p0z;
    const dy = p1y - p0y;
    const len = Math.hypot(dz, dy);

    // Unit outward normal in (Z, Y) plane pointing in normalSignZ direction
    let nz = dy / len;
    let ny = -dz / len;
    if (nz * normalSignZ < 0) {
      nz = -nz;
      ny = -ny;
    }

    // Offset slightly outside the cabin's beveled surface
    const off = cabBevel * 0.78 + 0.014;
    const midZ = (p0z + p1z) / 2 + nz * off;
    const midY = (p0y + p1y) / 2 + ny * off;

    // Build a tapered trapezoid plane in XY (widthBot at -len/2, widthTop at +len/2), extruded thin along Z
    const gShape = new THREE.Shape();
    gShape.moveTo(-widthBot / 2, -len / 2);
    gShape.lineTo(widthBot / 2, -len / 2);
    gShape.lineTo(widthTop / 2, len / 2);
    gShape.lineTo(-widthTop / 2, len / 2);
    gShape.closePath();

    const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.014, bevelEnabled: false });
    gGeo.translate(0, 0, -0.007);
    gGeo.computeVertexNormals();

    const mesh = new THREE.Mesh(gGeo, mats.glass);
    mesh.position.set(0, midY, midZ);
    // Align local +Y along (0, dy, dz) and local +Z along (0, ny, nz)
    mesh.rotation.x = Math.atan2(dz, dy);
    return addBodyMesh(mesh);
  }

  // Front windshield (outward normal points +Z)
  buildSlopedGlass(cabFrontBot, cabFrontTop, bodyW * 0.80, bodyW * 0.68, +1);
  // Rear tailgate window (outward normal points -Z)
  buildSlopedGlass(cabRearBot, cabRearTop, bodyW * 0.78, bodyW * 0.66, -1);

  // Side windows: trapezoidal shape inset cleanly inside cabinProfile with identical tumblehome!
  const winBotY = beltY + 0.045;
  const winTopY = roofY - 0.065;
  const lerpZ = (z0, y0, z1, y1, y) => z0 + ((z1 - z0) * (y - y0)) / Math.max(0.01, y1 - y0);
  const winFrontBotZ = lerpZ(zHoodEnd + 0.04, beltY - 0.03, zRoofFront, roofY - 0.01, winBotY) - 0.10;
  const winFrontTopZ = lerpZ(zHoodEnd + 0.04, beltY - 0.03, zRoofFront, roofY - 0.01, winTopY) - 0.11;
  const winRearBotZ = lerpZ(zTailBelt - 0.02, beltY - 0.01, zRoofRear, roofY - 0.02, winBotY) + 0.12;
  const winRearTopZ = lerpZ(zTailBelt - 0.02, beltY - 0.01, zRoofRear, roofY - 0.02, winTopY) + 0.13;

  const sideWinProfile = [
    [winFrontBotZ, winBotY],
    [winRearBotZ, winBotY],
    [winRearTopZ, winTopY],
    [winFrontTopZ, winTopY],
  ];
  const sideWinGeo = buildExtrudedProfile(sideWinProfile, bodyW * 0.93 + 0.018, 0, [beltY, roofY], 0.84);
  addBodyMesh(new THREE.Mesh(sideWinGeo, mats.glass));

  // Glossy B-pillar & C-pillar dividers cleanly inside the side window trapezoid
  const zB = (winFrontTopZ + winRearTopZ) * 0.5 + 0.14;
  const zC = winRearTopZ + 0.42;
  [zB, zC].forEach((pz) => {
    const pilProfile = [
      [pz + 0.045, winBotY - 0.005],
      [pz - 0.045, winBotY - 0.005],
      [pz - 0.045, winTopY + 0.005],
      [pz + 0.045, winTopY + 0.005],
    ];
    const pilGeo = buildExtrudedProfile(pilProfile, bodyW * 0.93 + 0.024, 0, [beltY, roofY], 0.84);
    addBodyMesh(new THREE.Mesh(pilGeo, mats.pillarGloss));
  });

  // Chrome window beltline molding along the exact side window bottom length
  const beltTrimLen = Math.max(1.0, winFrontBotZ - winRearBotZ);
  const beltTrimMidZ = (winFrontBotZ + winRearBotZ) / 2;
  [-1, 1].forEach((side) => {
    const beltTrim = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, beltTrimLen), mats.chrome));
    beltTrim.position.set(side * (bodyW * 0.464), beltY + 0.028, beltTrimMidZ);
  });

  // Panoramic roof glass + Roof rails + Shark-fin antenna
  const roofLen = Math.max(1.1, zRoofFront - zRoofRear - 0.18);
  const roofMidZ = (zRoofFront + zRoofRear) / 2;
  const sunRoof = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.62, 0.018, roofLen * 0.78), mats.glass));
  sunRoof.position.set(0, roofY + 0.004, roofMidZ + 0.05);

  const railMat = isXtrail ? mats.chrome : mats.cladding;
  [-1, 1].forEach((side) => {
    const rx = side * (bodyW * 0.35);
    const rail = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.038, roofLen * 0.92), railMat));
    rail.position.set(rx, roofY + 0.032, roofMidZ);
  });

  const sharkFin = addBodyMesh(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 4), mats.pillarGloss));
  sharkFin.position.set(0, roofY + 0.04, zRoofRear + 0.24);
  sharkFin.rotation.x = -0.35;

  // 4. Lower Cladding, Rocker Panels & Wheel Arch Flares
  const rockerLen = Math.max(0.8, p.wheelbase - archR * 2.02);
  const rockerMidZ = (d.frontAxleZ + d.rearAxleZ) / 2;
  [-1, 1].forEach((side) => {
    const rocker = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, rockerLen), mats.cladding));
    rocker.position.set(side * (halfW - 0.005), clearance + 0.08, rockerMidZ);

    // Subtle side chrome/silver lower accent strip
    const sideAccent = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.032, rockerLen * 0.92), mats.chrome));
    sideAccent.position.set(side * (halfW + 0.02), clearance + 0.10, rockerMidZ);
  });

  // 4 Sculpted Wheel Arch Flares sitting cleanly on the wheel-arch cutouts
  [d.frontAxleZ, d.rearAxleZ].forEach((az) => {
    [-1, 1].forEach((side) => {
      const archGeo = new THREE.TorusGeometry(archR + 0.005, 0.042, 8, 24, Math.PI);
      archGeo.rotateY(Math.PI / 2);
      const flare = addBodyMesh(new THREE.Mesh(archGeo, mats.cladding));
      flare.position.set(side * (halfW - 0.01), archCy, az);
    });
  });

  // Front & Rear lower bumper cladding + Skid plates
  const frontBumper = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.96, 0.17, 0.14), mats.cladding));
  frontBumper.position.set(0, clearance + 0.09, zFront - 0.03);

  const frontSkid = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.62, 0.085, 0.06), mats.chrome));
  frontSkid.position.set(0, clearance + 0.055, zFront + 0.02);

  const rearBumper = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.96, 0.19, 0.15), mats.cladding));
  rearBumper.position.set(0, clearance + 0.10, zRear + 0.03);

  const rearSkid = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.64, 0.09, 0.06), mats.chrome));
  rearSkid.position.set(0, clearance + 0.065, zRear - 0.02);

  // 5. Front & Rear Lighting + Brand-Distinctive Grille (Tucson vs X-Trail)
  const grilleY = clearance + (hoodFrontY - clearance) * 0.56;
  const grilleH = (hoodFrontY - clearance) * 0.50;
  const grilleMesh = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.66, grilleH, 0.05), mats.grille));
  grilleMesh.position.set(0, grilleY, zFront - 0.005);

  if (isXtrail) {
    // Nissan X-Trail T33: V-Motion Chrome surround + split LED DRL / main headlights
    [-1, 1].forEach((side) => {
      const vBar = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.045, grilleH * 1.05, 0.045), mats.chrome));
      vBar.position.set(side * (bodyW * 0.28), grilleY, zFront + 0.012);
      vBar.rotation.z = -side * 0.24;

      // Slim upper LED DRL eyebrow
      const drl = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.045, 0.04), mats.headlight));
      drl.position.set(side * (halfW - 0.24), hoodFrontY - 0.06, zFront + 0.005);

      // Lower main square LED headlight
      const mainHl = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.12, 0.045), mats.headlight));
      mainHl.position.set(side * (halfW - 0.20), grilleY - 0.03, zFront + 0.005);

      // Rear wrap-around boomerang taillights
      const tlMain = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.045), mats.taillight));
      tlMain.position.set(side * (halfW - 0.28), beltY - 0.10, zRear - 0.006);
      const tlWrap = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.24), mats.taillight));
      tlWrap.position.set(side * (halfW - 0.02), beltY - 0.10, zRear + 0.10);
      const tlAmb = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.045), mats.amber));
      tlAmb.position.set(side * (halfW - 0.26), beltY - 0.19, zRear - 0.006);
    });
    const vBottom = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.44, 0.04, 0.045), mats.chrome));
    vBottom.position.set(0, grilleY - grilleH * 0.46, zFront + 0.012);
  } else {
    // Hyundai Tucson 2024: Parametric LED Jewel DRL wings + full-width rear lightbar
    [-1, 1].forEach((side) => {
      // 3 stepped parametric DRL jewel segments per side
      for (let k = 0; k < 3; k++) {
        const seg = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.042, 0.042), mats.headlight));
        seg.position.set(side * (halfW - 0.14 - k * 0.095), grilleY + 0.09 - k * 0.035, zFront + 0.014);
      }
      // Lower bumper LED headlamp pod
      const pod = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.045), mats.headlight));
      pod.position.set(side * (halfW - 0.20), clearance + 0.26, zFront + 0.006);

      // Vertical fang rear taillights + amber lower strip
      const fang1 = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.045), mats.taillight));
      fang1.position.set(side * (halfW - 0.14), beltY - 0.14, zRear - 0.008);
      const fang2 = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.045), mats.taillight));
      fang2.position.set(side * (halfW - 0.24), beltY - 0.13, zRear - 0.008);
      const rAmb = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.042), mats.amber));
      rAmb.position.set(side * (halfW - 0.28), clearance + 0.24, zRear - 0.008);
    });
    // Full-width rear LED lightbar
    const lightBar = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.86, 0.045, 0.045), mats.taillight));
    lightBar.position.set(0, beltY - 0.05, zRear - 0.010);
  }

  // Front & Rear License Plates
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xe9eef5, roughness: 0.4, metalness: 0.1 });
  const frontPlate = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.018), plateMat));
  frontPlate.position.set(0, clearance + 0.18, zFront + 0.025);
  const rearPlate = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.018), plateMat));
  rearPlate.position.set(0, clearance + 0.32, zRear - 0.015);

  // 6. Aerodynamic Side Mirrors (outer edge matches exact widthWithMirrors!) + Door Handles
  const mirrorTotalSpan = Math.max(0.08, (p.widthWithMirrors - p.widthNoMirrors) / 2);
  const mirrorZ = zHoodEnd - 0.18;
  const mirrorY = beltY + 0.05;
  [-1, 1].forEach((side) => {
    const stalkLen = mirrorTotalSpan * 0.36;
    const capLen = mirrorTotalSpan * 0.68;

    const stalk = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(stalkLen, 0.045, 0.07), mats.cladding));
    stalk.position.set(side * (halfW * 0.94 + stalkLen / 2), mirrorY - 0.015, mirrorZ);

    const cap = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(capLen, 0.105, 0.145), mats.body));
    cap.position.set(side * (d.halfWidthMirrors - capLen / 2), mirrorY + 0.02, mirrorZ - 0.02);

    const turnStrip = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(capLen * 0.72, 0.022, 0.025), mats.amber));
    turnStrip.position.set(side * (d.halfWidthMirrors - capLen / 2), mirrorY + 0.02, mirrorZ + 0.055);

    // Front & Rear Door Handles
    const hFrontZ = (zHoodEnd + zRoofRear) * 0.5 + 0.25;
    const hRearZ = zRoofRear + 0.45;
    [hFrontZ, hRearZ].forEach((hz) => {
      const handle = addBodyMesh(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.16), mats.body));
      handle.position.set(side * (halfW * 0.985), beltY - 0.10, hz);
    });
  });

  // 7. Rear Towbar, Swan-Neck, Electrical Socket & Hitch Ball at exact (0, hitchHeight, hitchBallZ)
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.055, 0.055), mats.steel);
  crossBar.position.set(0, Math.min(p.hitchHeight - 0.04, clearance + 0.04), zRear + 0.14);
  bodyGroup.add(crossBar);

  const barLen = Math.max(0.16, (zRear + 0.14) - d.hitchBallZ);
  const towbar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, barLen), mats.steel);
  towbar.position.set(0, p.hitchHeight - 0.065, d.hitchBallZ + barLen / 2);
  bodyGroup.add(towbar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 0.085, 14), mats.steel);
  neck.position.set(0, p.hitchHeight - 0.032, d.hitchBallZ);
  bodyGroup.add(neck);

  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.045, 10), mats.cladding);
  socket.rotation.x = Math.PI / 2;
  socket.position.set(-0.08, p.hitchHeight - 0.06, d.hitchBallZ + 0.06);
  bodyGroup.add(socket);

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.029, 18, 18), mats.chrome);
  ball.position.set(0, p.hitchHeight, d.hitchBallZ);
  bodyGroup.add(ball);

  // 8. Detailed 5-Spoke Alloy Wheels + Brake Discs (Wheel_FL, Wheel_FR, Wheel_RL, Wheel_RR)
  function createCarWheel(name, xPos, zPos) {
    const wGroup = new THREE.Group();
    wGroup.name = name;
    wGroup.position.set(xPos, d.wheelRadius, zPos);
    const outSign = xPos < 0 ? -1 : 1;

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(d.wheelRadius, d.wheelRadius, p.wheelWidth, 32), mats.tire);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    tire.receiveShadow = true;
    wGroup.add(tire);

    // Layered outer wheel face cleanly proud of the tire sidewall (zero occlusion!)
    const rimR = d.wheelRadius * 0.64;
    const faceX = outSign * (p.wheelWidth * 0.5);

    const innerFace = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.96, rimR * 0.96, 0.006, 24), mats.cladding);
    innerFace.rotation.z = Math.PI / 2;
    innerFace.position.x = faceX + outSign * 0.002;
    wGroup.add(innerFace);

    // Metallic brake disc visible behind spokes
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.72, rimR * 0.72, 0.006, 20), mats.brake);
    disc.rotation.z = Math.PI / 2;
    disc.position.x = faceX + outSign * 0.006;
    wGroup.add(disc);

    // Outer alloy rim lip
    const lipGeo = new THREE.TorusGeometry(rimR * 0.95, 0.016, 8, 24);
    lipGeo.rotateY(Math.PI / 2);
    const lip = new THREE.Mesh(lipGeo, mats.rim);
    lip.position.x = faceX + outSign * 0.008;
    wGroup.add(lip);

    // 5 alloy spokes clearly visible over the brake disc
    for (let s = 0; s < 5; s++) {
      const ang = (s * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.014, rimR * 0.92, 0.040), mats.rim);
      spoke.position.set(
        faceX + outSign * 0.013,
        Math.cos(ang) * rimR * 0.46,
        Math.sin(ang) * rimR * 0.46
      );
      spoke.rotation.x = ang;
      wGroup.add(spoke);
    }

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.24, rimR * 0.24, 0.018, 16), mats.pillarGloss);
    hub.rotation.z = Math.PI / 2;
    hub.position.x = faceX + outSign * 0.016;
    wGroup.add(hub);

    return wGroup;
  }

  root.add(createCarWheel('Wheel_FL', -d.halfTrack, d.frontAxleZ));
  root.add(createCarWheel('Wheel_FR', +d.halfTrack, d.frontAxleZ));
  root.add(createCarWheel('Wheel_RL', -d.halfTrack, d.rearAxleZ));
  root.add(createCarWheel('Wheel_RR', +d.halfTrack, d.rearAxleZ));

  const origMats = new Map();
  bodyMeshes.forEach((m) => origMats.set(m, m.material));
  return { root, bodyMeshes, origMats };
}

// ============================================================
// GLB Loader with Cache (supports both Caravans & Cars)
// ============================================================
async function loadCatalogGlb(kind, key) {
  const cacheKey = `${kind}:${key}`;
  if (glbCache[cacheKey]) return glbCache[cacheKey];

  const catalog = kind === 'car' ? CAR_CATALOG : CARAVAN_CATALOG;
  const item = catalog[key];
  if (!item) return null;

  loadingText.textContent = `Cargando ${item.title} (${item.fileName})…`;
  loadingOverlay.classList.remove('hidden');

  try {
    const gltf = await new Promise((resolve, reject) => {
      glbLoader.load(item.file, resolve, undefined, reject);
    });

    const rawScene = gltf.scene;
    const bodyMeshes = [];
    const origMats = new Map();

    rawScene.traverse((child) => {
      if (child.isMesh) {
        const nameLow = (child.name || '').toLowerCase();
        const matNameLow = (child.material && child.material.name ? child.material.name : '').toLowerCase();
        const isTransparentGlass =
          (child.material && child.material.transparent) ||
          nameLow.includes('glass_window') ||
          matNameLow.includes('glass_cab_clear');

        child.castShadow = !isTransparentGlass;
        child.receiveShadow = true;

        if (isTransparentGlass && child.material) {
          child.material.depthWrite = false;
        }

        const isWheel =
          nameLow.includes('wheel') ||
          (child.parent && child.parent.name && child.parent.name.toLowerCase().includes('wheel'));
        if (!isWheel && !isTransparentGlass) {
          bodyMeshes.push(child);
          origMats.set(child, child.material);
        }
      }
    });

    const extracted =
      kind === 'car'
        ? extractCarSpecFromGlb(rawScene, item.spec)
        : extractCaravanSpecFromGlb(rawScene, item.spec);
    catalog[key].spec = { ...extracted, name: item.title };

    // Normalize car GLB longitudinal origin so it is centered at Z = 0 (compatible with both nose-at-0 and centered GLBs)
    let model = rawScene;
    if (kind === 'car') {
      const hitchNode = rawScene.getObjectByName('Hitch_Ball') || rawScene.getObjectByName('Hitch_Pivot');
      if (hitchNode) {
        const wp = new THREE.Vector3();
        rawScene.updateMatrixWorld(true);
        hitchNode.getWorldPosition(wp);
        const cd = getCarDerived(catalog[key].spec);
        const shiftZ = cd.hitchBallZ - wp.z;
        if (Math.abs(shiftZ) > 0.01) {
          const wrapper = new THREE.Group();
          wrapper.name = `${key}_wrapper`;
          rawScene.position.z = shiftZ;
          wrapper.add(rawScene);
          model = wrapper;
        }
      }
    }

    glbCache[cacheKey] = {
      scene: model,
      bodyMeshes,
      origMats,
      spec: catalog[key].spec,
    };
    return glbCache[cacheKey];
  } catch (err) {
    console.warn(`No se pudo cargar ${item.fileName}:`, err);
    return null;
  } finally {
    loadingOverlay.classList.add('hidden');
  }
}

// ============================================================
// 3D Dimensions, Arcs & Nodes Helpers (Theme-aware)
// ============================================================
const THEME_STORAGE_KEY = 'web_caravana_theme_v1';
let isLightTheme = false;

let COLOR_OFFICIAL = 0xe8edf5;
let COLOR_ESTIMATED = 0xe59a4a;
let COLOR_NODE = 0x4fc3f7;

const themeToggleBtn = document.getElementById('btn-theme-toggle');

function applyTheme(light, rebuildScene = true) {
  isLightTheme = !!light;
  document.body.classList.toggle('light-theme', isLightTheme);

  if (themeToggleBtn) {
    themeToggleBtn.textContent = isLightTheme ? '☾ Modo oscuro' : '☀ Modo claro';
  }

  COLOR_OFFICIAL = isLightTheme ? 0x1e293b : 0xe8edf5;
  COLOR_ESTIMATED = isLightTheme ? 0x2563eb : 0xe59a4a;
  COLOR_NODE = isLightTheme ? 0x0284c7 : 0x4fc3f7;

  scene.fog.color.setHex(isLightTheme ? 0xeaf0f8 : 0x111317);
  ground.material.opacity = isLightTheme ? 0.20 : 0.42;

  // Rebuild metric grid with matching light/dark colors
  if (gridMain) {
    gridGroup.remove(gridMain);
    disposeObject3D(gridMain);
  }
  gridMain = new THREE.GridHelper(
    32,
    32,
    isLightTheme ? 0x94a3b8 : 0x3b4252,
    isLightTheme ? 0xcbd5e1 : 0x232833
  );
  gridMain.position.set(0, 0.001, -2.0);
  gridGroup.add(gridMain);

  try {
    localStorage.setItem(THEME_STORAGE_KEY, isLightTheme ? 'light' : 'dark');
  } catch {
    // ignore storage errors
  }

  if (rebuildScene) {
    refreshSceneAndUI(false);
  }
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', () => {
    applyTheme(!isLightTheme, true);
  });
}

function fmtLength(meters, approx = false) {
  const prefix = approx ? '≈ ' : '';
  if (unitMode === 'mm') {
    const mm = Math.round(meters * 1000);
    return `${prefix}${mm.toLocaleString('es-ES')} mm`;
  }
  return `${prefix}${meters.toFixed(3).replace('.', ',')} m`;
}

function createLine(p1, p2, color, dashed = false, opacity = 0.9) {
  const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.12, gapSize: 0.07, transparent: true, opacity })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.Line(geo, mat);
  if (dashed) line.computeLineDistances();
  return line;
}

function createArrowCone(pos, dir, color) {
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.032, 0.11, 10),
    new THREE.MeshBasicMaterial({ color })
  );
  cone.position.copy(pos);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return cone;
}

function addDimension({ id, name, type = 'official', p1, p2, ext1 = null, ext2 = null, labelPos = null, formatFn, focusPos, focusTarget }) {
  const isEst = type === 'estimated';
  const color = isEst ? COLOR_ESTIMATED : COLOR_OFFICIAL;
  const parent = isEst ? estimatedGroup : officialGroup;

  const itemGroup = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const unitDir = len > 1e-5 ? dir.clone().normalize() : new THREE.Vector3(0, 1, 0);

  const inset = Math.min(0.055, len * 0.25);
  itemGroup.add(
    createLine(p1.clone().addScaledVector(unitDir, inset), p2.clone().addScaledVector(unitDir, -inset), color, isEst, 0.95)
  );

  if (len > 0.16) {
    itemGroup.add(createArrowCone(p1.clone().addScaledVector(unitDir, 0.055), unitDir.clone().negate(), color));
    itemGroup.add(createArrowCone(p2.clone().addScaledVector(unitDir, -0.055), unitDir, color));
  } else {
    const dotGeo = new THREE.SphereGeometry(0.02, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color });
    const d1 = new THREE.Mesh(dotGeo, dotMat);
    d1.position.copy(p1);
    const d2 = new THREE.Mesh(dotGeo, dotMat);
    d2.position.copy(p2);
    itemGroup.add(d1, d2);
  }

  if (ext1) itemGroup.add(createLine(ext1, p1, color, true, 0.42));
  if (ext2) itemGroup.add(createLine(ext2, p2, color, true, 0.42));

  const el = document.createElement('div');
  el.className = `dim-label ${type}${activeHighlightId === id ? ' highlight' : ''}`;
  el.textContent = formatFn();
  const labelObj = new CSS2DObject(el);
  labelObj.position.copy(labelPos || new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5));
  itemGroup.add(labelObj);

  parent.add(itemGroup);
  dimensionRecords.push({ id, name, type, formatFn, labelEl: el, group: itemGroup, focusPos, focusTarget });
}

function addNodeMarkers(nodesSpec) {
  nodesSpec.forEach((n) => {
    let labelEl = null;
    if (!n.hideMarker) {
      const grp = new THREE.Group();
      grp.position.copy(n.threePos);

      const sph = new THREE.Mesh(
        new THREE.SphereGeometry(n.id === 'cg' ? 0.068 : 0.048, 16, 16),
        new THREE.MeshBasicMaterial({ color: n.color, depthTest: false, transparent: true, opacity: 0.92 })
      );
      sph.renderOrder = 10;
      grp.add(sph);

      if (n.id === 'cg' || n.id === 'hitch') {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.085, 0.105, 24),
          new THREE.MeshBasicMaterial({ color: n.color, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.75 })
        );
        ring.renderOrder = 10;
        grp.add(ring);
      }

      if (n.id === 'origin') grp.add(new THREE.AxesHelper(0.45));

      labelEl = document.createElement('div');
      labelEl.className = `dim-label node${activeHighlightId === `node-${n.id}` ? ' highlight' : ''}`;
      labelEl.textContent = `${n.name} ${n.blenderCoords}`;
      const lbl = new CSS2DObject(labelEl);
      lbl.position.set(0, n.id === 'origin' ? -0.1 : 0.14, 0);
      grp.add(lbl);

      nodesGroup.add(grp);
    }
    nodeRecords.push({ ...n, labelEl });
  });
}

function clearAnnotations() {
  clearGroup(officialGroup);
  clearGroup(estimatedGroup);
  clearGroup(nodesGroup);
  clearGroup(jackknifeGroup);
  dimensionRecords = [];
  nodeRecords = [];
}

// --- Caravan 3D Dimensions & Nodes ---
function rebuildCaravanAnnotations(p) {
  clearAnnotations();
  const d = getCaravanDerived(p);
  const X_SIDE = d.halfWidth + 0.35;

  addDimension({
    id: 'total-length',
    name: 'Largo total (con lanza)',
    type: 'official',
    p1: new THREE.Vector3(0, p.roofHeight + 0.58, 0),
    p2: new THREE.Vector3(0, p.roofHeight + 0.58, -d.totalLength),
    ext1: new THREE.Vector3(0, p.hitchHeight, 0),
    ext2: new THREE.Vector3(0, p.roofHeight, -d.totalLength),
    formatFn: () => `${fmtLength(d.totalLength)} (total con lanza)`,
    focusPos: new THREE.Vector3(d.totalLength * 1.25, 2.2, -d.totalLength / 2),
    focusTarget: new THREE.Vector3(0, 1.45, -d.totalLength / 2),
  });

  addDimension({
    id: 'body-length',
    name: 'Largo caja (Caravan_Body)',
    type: 'official',
    p1: new THREE.Vector3(0, p.roofHeight + 0.26, -p.drawbarLength),
    p2: new THREE.Vector3(0, p.roofHeight + 0.26, -d.totalLength),
    ext1: new THREE.Vector3(0, p.roofHeight, -p.drawbarLength),
    ext2: new THREE.Vector3(0, p.roofHeight, -d.totalLength),
    formatFn: () => `${fmtLength(p.bodyLength)} (caja)`,
    focusPos: new THREE.Vector3(d.totalLength * 1.15, 2.1, -(p.drawbarLength + p.bodyLength / 2)),
    focusTarget: new THREE.Vector3(0, 1.5, -(p.drawbarLength + p.bodyLength / 2)),
  });

  addDimension({
    id: 'drawbar-length',
    name: 'Lanza en V (A-Frame)',
    type: 'official',
    p1: new THREE.Vector3(0.55, p.hitchHeight + 0.32, 0),
    p2: new THREE.Vector3(0.55, p.hitchHeight + 0.32, -p.drawbarLength),
    ext1: new THREE.Vector3(0, p.hitchHeight, 0),
    ext2: new THREE.Vector3(0.55, p.hitchHeight, -p.drawbarLength),
    formatFn: () => `${fmtLength(p.drawbarLength)} (lanza)`,
    focusPos: new THREE.Vector3(2.8, 1.4, 1.2),
    focusTarget: new THREE.Vector3(0, 0.5, -p.drawbarLength / 2),
  });

  addDimension({
    id: 'total-height',
    name: 'Altura total (techo)',
    type: 'official',
    p1: new THREE.Vector3(0, 0, -d.totalLength - 0.42),
    p2: new THREE.Vector3(0, p.roofHeight, -d.totalLength - 0.42),
    ext1: new THREE.Vector3(0, 0, -d.totalLength),
    ext2: new THREE.Vector3(0, p.roofHeight, -d.totalLength),
    formatFn: () => `${fmtLength(p.roofHeight)} (altura)`,
    focusPos: new THREE.Vector3(5.0, 1.6, -d.totalLength - 1.2),
    focusTarget: new THREE.Vector3(0, p.roofHeight / 2, -d.totalLength),
  });

  const floorZ = -(p.drawbarLength + Math.min(0.85, p.bodyLength * 0.22));
  addDimension({
    id: 'floor-height',
    name: 'Altura suelo caja',
    type: 'official',
    p1: new THREE.Vector3(X_SIDE, 0, floorZ),
    p2: new THREE.Vector3(X_SIDE, p.floorHeight, floorZ),
    ext1: new THREE.Vector3(d.halfWidth, 0, floorZ),
    ext2: new THREE.Vector3(d.halfWidth, p.floorHeight, floorZ),
    formatFn: () => `${fmtLength(p.floorHeight)} (suelo)`,
    focusPos: new THREE.Vector3(3.8, 0.9, floorZ + 0.9),
    focusTarget: new THREE.Vector3(1.0, 0.4, floorZ),
  });

  addDimension({
    id: 'total-width',
    name: 'Ancho total',
    type: 'official',
    p1: new THREE.Vector3(-d.halfWidth, 0.04, -d.totalLength - 0.45),
    p2: new THREE.Vector3(d.halfWidth, 0.04, -d.totalLength - 0.45),
    ext1: new THREE.Vector3(-d.halfWidth, 0.04, -d.totalLength),
    ext2: new THREE.Vector3(d.halfWidth, 0.04, -d.totalLength),
    formatFn: () => `${fmtLength(p.width)} (ancho)`,
    focusPos: new THREE.Vector3(0, 2.6, -d.totalLength - 3.8),
    focusTarget: new THREE.Vector3(0, 1.1, -d.totalLength),
  });

  addDimension({
    id: 'wheel-size',
    name: 'Rueda (Ø × ancho)',
    type: 'official',
    p1: new THREE.Vector3(d.halfWidth + 0.16, 0, d.axleZ),
    p2: new THREE.Vector3(d.halfWidth + 0.16, p.wheelDiameter, d.axleZ),
    ext1: new THREE.Vector3(d.halfTrack, 0, d.axleZ),
    ext2: new THREE.Vector3(d.halfTrack, p.wheelDiameter, d.axleZ),
    labelPos: new THREE.Vector3(d.halfWidth + 0.32, d.wheelRadius, d.axleZ + 0.55),
    formatFn: () =>
      unitMode === 'mm'
        ? `Ø ${Math.round(p.wheelDiameter * 1000)} × ${Math.round(p.wheelWidth * 1000)} mm`
        : `Ø ${p.wheelDiameter.toFixed(3).replace('.', ',')} × ${p.wheelWidth.toFixed(3).replace('.', ',')} m`,
    focusPos: new THREE.Vector3(3.4, 0.85, d.axleZ + 1.0),
    focusTarget: new THREE.Vector3(d.halfTrack, d.wheelRadius, d.axleZ),
  });

  addDimension({
    id: 'hitch-to-axle',
    name: 'Distancia rótula – eje',
    type: 'estimated',
    p1: new THREE.Vector3(X_SIDE, 0.04, 0),
    p2: new THREE.Vector3(X_SIDE, 0.04, d.axleZ),
    ext1: new THREE.Vector3(0, 0.04, 0),
    ext2: new THREE.Vector3(d.halfTrack, 0.04, d.axleZ),
    formatFn: () => `${fmtLength(p.axleDist)} (rótula–eje)`,
    focusPos: new THREE.Vector3(7.0, 2.0, d.axleZ / 2),
    focusTarget: new THREE.Vector3(0.4, 0.5, d.axleZ / 2),
  });

  addDimension({
    id: 'rear-overhang',
    name: 'Voladizo trasero',
    type: 'estimated',
    p1: new THREE.Vector3(X_SIDE, 0.04, d.axleZ),
    p2: new THREE.Vector3(X_SIDE, 0.04, -d.totalLength),
    ext1: new THREE.Vector3(d.halfTrack, 0.04, d.axleZ),
    ext2: new THREE.Vector3(d.halfWidth, 0.04, -d.totalLength),
    formatFn: () => `${fmtLength(d.rearOverhang)} (voladizo)`,
    focusPos: new THREE.Vector3(6.0, 1.8, (d.axleZ - d.totalLength) / 2),
    focusTarget: new THREE.Vector3(0.4, 0.6, (d.axleZ - d.totalLength) / 2),
  });

  addDimension({
    id: 'track-width',
    name: 'Vía (entre centros de rueda)',
    type: 'estimated',
    p1: new THREE.Vector3(-d.halfTrack, 0.06, d.axleZ),
    p2: new THREE.Vector3(d.halfTrack, 0.06, d.axleZ),
    labelPos: new THREE.Vector3(0, 0.14, d.axleZ),
    formatFn: () => `Vía ${fmtLength(p.trackWidth)}`,
    focusPos: new THREE.Vector3(0, 6.2, d.axleZ + 0.01),
    focusTarget: new THREE.Vector3(0, 0.3, d.axleZ),
  });

  addDimension({
    id: 'hitch-height',
    name: 'Altura rótula (Hitch_Pivot)',
    type: 'estimated',
    p1: new THREE.Vector3(-0.35, 0, 0),
    p2: new THREE.Vector3(-0.35, p.hitchHeight, 0),
    ext1: new THREE.Vector3(0, 0, 0),
    ext2: new THREE.Vector3(0, p.hitchHeight, 0),
    labelPos: new THREE.Vector3(-0.62, p.hitchHeight * 0.65, 0.15),
    formatFn: () => `Rótula ${fmtLength(p.hitchHeight)}`,
    focusPos: new THREE.Vector3(-2.0, 0.85, 1.8),
    focusTarget: new THREE.Vector3(0, p.hitchHeight, -0.2),
  });

  addDimension({
    id: 'cg-height',
    name: 'Centro de gravedad (altura)',
    type: 'estimated',
    p1: new THREE.Vector3(0, 0, d.cgZ),
    p2: new THREE.Vector3(0, p.cgHeight, d.cgZ),
    labelPos: new THREE.Vector3(0, p.cgHeight + 0.18, d.cgZ),
    formatFn: () => `CG altura ${fmtLength(p.cgHeight)}`,
    focusPos: new THREE.Vector3(3.6, 1.5, d.cgZ + 0.3),
    focusTarget: new THREE.Vector3(0, p.cgHeight * 0.85, d.cgZ),
  });

  addDimension({
    id: 'cg-offset',
    name: 'CG respecto al eje',
    type: 'estimated',
    p1: new THREE.Vector3(0, p.cgHeight, d.cgZ),
    p2: new THREE.Vector3(0, p.cgHeight, d.axleZ),
    ext2: new THREE.Vector3(0, d.wheelRadius, d.axleZ),
    labelPos: new THREE.Vector3(0, p.cgHeight - 0.16, (d.cgZ + d.axleZ) / 2),
    formatFn: () => `${fmtLength(Math.abs(p.cgOffset))} (CG–eje)`,
    focusPos: new THREE.Vector3(3.2, 1.4, (d.cgZ + d.axleZ) / 2),
    focusTarget: new THREE.Vector3(0, p.cgHeight * 0.85, (d.cgZ + d.axleZ) / 2),
  });

  // Jackknife Arc
  const radius = Math.min(0.88, p.drawbarLength * 0.78);
  const arcY = 0.03;
  const maxAngleRad = THREE.MathUtils.degToRad(p.jackknifeAngle);
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = -maxAngleRad + (2 * maxAngleRad * i) / 48;
    pts.push(new THREE.Vector3(Math.sin(t) * radius, arcY, -Math.cos(t) * radius));
  }
  const arcLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineDashedMaterial({ color: COLOR_ESTIMATED, dashSize: 0.09, gapSize: 0.05, transparent: true, opacity: 0.85 })
  );
  arcLine.computeLineDistances();
  jackknifeGroup.add(arcLine);

  const originPt = new THREE.Vector3(0, arcY, 0);
  jackknifeGroup.add(
    createLine(originPt, new THREE.Vector3(-Math.sin(maxAngleRad) * radius, arcY, -Math.cos(maxAngleRad) * radius), COLOR_ESTIMATED, true, 0.65),
    createLine(originPt, new THREE.Vector3(Math.sin(maxAngleRad) * radius, arcY, -Math.cos(maxAngleRad) * radius), COLOR_ESTIMATED, true, 0.65)
  );

  const jkEl = document.createElement('div');
  jkEl.className = 'dim-label estimated';
  jkEl.textContent = `${Math.round(p.jackknifeAngle)}° (máx. tijera)`;
  const jkLbl = new CSS2DObject(jkEl);
  jkLbl.position.set(0, arcY + 0.08, -radius - 0.14);
  jackknifeGroup.add(jkLbl);

  // Nodes
  const f3 = (v) => v.toFixed(3);
  addNodeMarkers([
    {
      id: 'origin',
      name: 'Origen (Suelo rótula)',
      blenderCoords: '(0.000, 0.000, 0.000)',
      threePos: new THREE.Vector3(0, 0, 0),
      desc: 'Referencia suelo bajo punta de lanza (rótula).',
      color: 0xffffff,
    },
    {
      id: 'hitch',
      name: 'Hitch_Pivot',
      blenderCoords: `(0.000, 0.000, ${f3(p.hitchHeight)})`,
      threePos: new THREE.Vector3(0, p.hitchHeight, 0),
      desc: 'Punto exacto donde ancla el HingeJoint3D en Godot 4.',
      color: COLOR_NODE,
    },
    {
      id: 'axle',
      name: 'Axle_Center',
      blenderCoords: `(0.000, +${f3(p.axleDist)}, ${f3(d.wheelRadius)})`,
      threePos: new THREE.Vector3(0, d.wheelRadius, d.axleZ),
      desc: `Eje a ${f3(p.axleDist)} m detrás de la rótula (voladizo trasero ${f3(d.rearOverhang)} m).`,
      color: COLOR_NODE,
    },
    {
      id: 'wheel-l',
      name: 'Wheel_L',
      blenderCoords: `(-${f3(d.halfTrack)}, +${f3(p.axleDist)}, ${f3(d.wheelRadius)})`,
      threePos: new THREE.Vector3(-d.halfTrack, d.wheelRadius, d.axleZ),
      desc: `Radio ${f3(d.wheelRadius)} m (Ø ${f3(p.wheelDiameter)} m), ancho ${f3(p.wheelWidth)} m.`,
      color: COLOR_NODE,
    },
    {
      id: 'wheel-r',
      name: 'Wheel_R',
      blenderCoords: `(+${f3(d.halfTrack)}, +${f3(p.axleDist)}, ${f3(d.wheelRadius)})`,
      threePos: new THREE.Vector3(+d.halfTrack, d.wheelRadius, d.axleZ),
      desc: `Vía total ${f3(p.trackWidth)} m.`,
      color: COLOR_NODE,
    },
    {
      id: 'cg',
      name: 'CG_Marker',
      blenderCoords: `(0.000, +${f3(p.axleDist - p.cgOffset)}, ${f3(p.cgHeight)})`,
      threePos: new THREE.Vector3(0, p.cgHeight, d.cgZ),
      desc: `Centro de gravedad: ${f3(p.cgOffset)} m delante del eje, altura ${f3(p.cgHeight)} m.`,
      color: COLOR_ESTIMATED,
    },
  ]);
}

// --- Car 3D Dimensions, Turning Arc & Nodes ---
function rebuildCarAnnotations(p) {
  clearAnnotations();
  const d = getCarDerived(p);
  const X_SIDE = d.halfWidthMirrors + 0.35;

  // 1. Longitud total (carrocería)
  addDimension({
    id: 'car-length',
    name: 'Longitud total (carrocería)',
    type: 'official',
    p1: new THREE.Vector3(0, p.height + 0.52, d.frontBumperZ),
    p2: new THREE.Vector3(0, p.height + 0.52, d.rearBumperZ),
    ext1: new THREE.Vector3(0, p.height * 0.65, d.frontBumperZ),
    ext2: new THREE.Vector3(0, p.height * 0.65, d.rearBumperZ),
    formatFn: () => `${fmtLength(d.totalLength)} (longitud total)`,
    focusPos: new THREE.Vector3(6.8, 2.0, 0),
    focusTarget: new THREE.Vector3(0, 0.9, 0),
  });

  // 2. Batalla (entre ejes)
  addDimension({
    id: 'car-wheelbase',
    name: 'Batalla (entre ejes)',
    type: 'official',
    p1: new THREE.Vector3(X_SIDE, 0.05, d.frontAxleZ),
    p2: new THREE.Vector3(X_SIDE, 0.05, d.rearAxleZ),
    ext1: new THREE.Vector3(d.halfTrack, 0.05, d.frontAxleZ),
    ext2: new THREE.Vector3(d.halfTrack, 0.05, d.rearAxleZ),
    formatFn: () => `${fmtLength(p.wheelbase)} (batalla)`,
    focusPos: new THREE.Vector3(6.0, 1.5, 0),
    focusTarget: new THREE.Vector3(0.4, 0.4, 0),
  });

  // 3. Voladizo delantero
  addDimension({
    id: 'car-front-overhang',
    name: 'Voladizo delantero',
    type: 'official',
    p1: new THREE.Vector3(X_SIDE, 0.05, d.frontBumperZ),
    p2: new THREE.Vector3(X_SIDE, 0.05, d.frontAxleZ),
    ext1: new THREE.Vector3(d.halfWidthBody * 0.8, 0.05, d.frontBumperZ),
    ext2: new THREE.Vector3(d.halfTrack, 0.05, d.frontAxleZ),
    formatFn: () => `${fmtLength(p.frontOverhang)} (voladizo del.)`,
    focusPos: new THREE.Vector3(4.2, 1.2, d.frontAxleZ + 0.8),
    focusTarget: new THREE.Vector3(0.4, 0.4, (d.frontBumperZ + d.frontAxleZ) / 2),
  });

  // 4. Voladizo trasero (eje trasero → bola)
  addDimension({
    id: 'car-rear-overhang-hitch',
    name: 'Voladizo trasero (eje → bola)',
    type: 'estimated',
    p1: new THREE.Vector3(X_SIDE, 0.05, d.rearAxleZ),
    p2: new THREE.Vector3(X_SIDE, 0.05, d.hitchBallZ),
    ext1: new THREE.Vector3(d.halfTrack, 0.05, d.rearAxleZ),
    ext2: new THREE.Vector3(0, 0.05, d.hitchBallZ),
    formatFn: () => `${fmtLength(p.rearOverhangToHitch)} (eje → bola)`,
    focusPos: new THREE.Vector3(4.2, 1.2, d.rearAxleZ - 0.8),
    focusTarget: new THREE.Vector3(0.2, 0.4, (d.rearAxleZ + d.hitchBallZ) / 2),
  });

  // 5. Altura de la bola de enganche
  addDimension({
    id: 'car-hitch-height',
    name: 'Altura bola de enganche',
    type: 'estimated',
    p1: new THREE.Vector3(-0.38, 0, d.hitchBallZ),
    p2: new THREE.Vector3(-0.38, p.hitchHeight, d.hitchBallZ),
    ext1: new THREE.Vector3(0, 0, d.hitchBallZ),
    ext2: new THREE.Vector3(0, p.hitchHeight, d.hitchBallZ),
    labelPos: new THREE.Vector3(-0.68, p.hitchHeight * 0.7, d.hitchBallZ - 0.15),
    formatFn: () => `Bola ${fmtLength(p.hitchHeight)}`,
    focusPos: new THREE.Vector3(-2.1, 0.85, d.hitchBallZ - 1.7),
    focusTarget: new THREE.Vector3(0, p.hitchHeight, d.hitchBallZ),
  });

  // 6. Anchura sin retrovisores
  addDimension({
    id: 'car-width-body',
    name: 'Anchura sin retrovisores',
    type: 'official',
    p1: new THREE.Vector3(-d.halfWidthBody, 0.05, d.frontBumperZ + 0.35),
    p2: new THREE.Vector3(d.halfWidthBody, 0.05, d.frontBumperZ + 0.35),
    ext1: new THREE.Vector3(-d.halfWidthBody, 0.05, d.frontBumperZ),
    ext2: new THREE.Vector3(d.halfWidthBody, 0.05, d.frontBumperZ),
    formatFn: () => `${fmtLength(p.widthNoMirrors)} (sin retrov.)`,
    focusPos: new THREE.Vector3(0, 2.2, d.frontBumperZ + 3.8),
    focusTarget: new THREE.Vector3(0, 0.8, d.frontBumperZ),
  });

  // 7. Anchura con retrovisores
  addDimension({
    id: 'car-width-mirrors',
    name: 'Anchura con retrovisores',
    type: 'estimated',
    p1: new THREE.Vector3(-d.halfWidthMirrors, p.height + 0.22, d.frontAxleZ - 0.4),
    p2: new THREE.Vector3(d.halfWidthMirrors, p.height + 0.22, d.frontAxleZ - 0.4),
    ext1: new THREE.Vector3(-d.halfWidthMirrors, p.height * 0.65, d.frontAxleZ - 0.4),
    ext2: new THREE.Vector3(d.halfWidthMirrors, p.height * 0.65, d.frontAxleZ - 0.4),
    formatFn: () => `${fmtLength(p.widthWithMirrors)} (con retrov.)`,
    focusPos: new THREE.Vector3(0, 2.6, d.frontBumperZ + 3.6),
    focusTarget: new THREE.Vector3(0, 1.0, d.frontAxleZ - 0.4),
  });

  // 8. Altura total
  addDimension({
    id: 'car-height',
    name: 'Altura total vehículo',
    type: 'official',
    p1: new THREE.Vector3(-X_SIDE, 0, 0),
    p2: new THREE.Vector3(-X_SIDE, p.height, 0),
    ext1: new THREE.Vector3(-d.halfWidthBody, 0, 0),
    ext2: new THREE.Vector3(-d.halfWidthBody, p.height, 0),
    formatFn: () => `${fmtLength(p.height)} (altura)`,
    focusPos: new THREE.Vector3(-5.2, 1.4, 1.4),
    focusTarget: new THREE.Vector3(0, p.height / 2, 0),
  });

  // Turning radius & front steer arc preview
  const arcY = 0.03;
  const steerRad = THREE.MathUtils.degToRad(p.maxSteerAngle);
  const wheelArcR = 0.72;
  [-1, 1].forEach((side) => {
    const wx = side * d.halfTrack;
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = -steerRad + (2 * steerRad * i) / 24;
      pts.push(new THREE.Vector3(wx + Math.sin(a) * wheelArcR, arcY, d.frontAxleZ + Math.cos(a) * wheelArcR));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineDashedMaterial({ color: COLOR_ESTIMATED, dashSize: 0.08, gapSize: 0.05, transparent: true, opacity: 0.85 })
    );
    line.computeLineDistances();
    jackknifeGroup.add(line);
  });

  const turnEl = document.createElement('div');
  turnEl.className = 'dim-label estimated';
  turnEl.textContent = `Giro ±${Math.round(p.maxSteerAngle)}° · Radio ${d.turningRadiusOuter.toFixed(2).replace('.', ',')} m`;
  const turnLbl = new CSS2DObject(turnEl);
  turnLbl.position.set(0, arcY + 0.12, d.frontBumperZ + 0.95);
  jackknifeGroup.add(turnLbl);

  // Godot 4 Nodes
  const f3 = (v) => v.toFixed(3);
  addNodeMarkers([
    {
      id: 'hitch',
      name: 'Hitch_Ball',
      blenderCoords: `(0.000, ${f3(-d.hitchBallZ)}, ${f3(p.hitchHeight)})`,
      threePos: new THREE.Vector3(0, p.hitchHeight, d.hitchBallZ),
      desc: `Bola de enganche a ${f3(p.rearOverhangToHitch)} m del eje trasero y ${f3(p.hitchHeight)} m del suelo.`,
      color: COLOR_ESTIMATED,
    },
    {
      id: 'front-axle',
      name: 'Front_Axle_Center',
      blenderCoords: `(0.000, ${f3(-d.frontAxleZ)}, ${f3(d.wheelRadius)})`,
      threePos: new THREE.Vector3(0, d.wheelRadius, d.frontAxleZ),
      desc: `Eje delantero. Giro máx. ±${Math.round(p.maxSteerAngle)}° (${p.steeringTurns.toFixed(1)} vueltas de volante).`,
      color: COLOR_NODE,
    },
    {
      id: 'rear-axle',
      name: 'Rear_Axle_Center',
      blenderCoords: `(0.000, ${f3(-d.rearAxleZ)}, ${f3(d.wheelRadius)})`,
      threePos: new THREE.Vector3(0, d.wheelRadius, d.rearAxleZ),
      desc: `Eje trasero. Batalla ${f3(p.wheelbase)} m · Rigidez susp. ${p.rearSuspensionStiffness} kN/m.`,
      color: COLOR_NODE,
    },
    {
      id: 'cg',
      name: 'CG_Marker',
      blenderCoords: `(0.000, ${f3(-(p.cgLongitudinal || 0.17))}, ${f3(p.cgHeight)})`,
      threePos: new THREE.Vector3(0, p.cgHeight, p.cgLongitudinal || 0.17),
      desc: `Centro de gravedad del vehículo (tara ${p.curbWeight} kg · ${DRIVETRAIN_LABELS[p.drivetrain]}).`,
      color: COLOR_ESTIMATED,
    },
  ]);
}

// --- Coupled Mode (Conjunto) 3D Dimensions & Nodes ---
function rebuildCoupledAnnotations(carSpec, caravanSpec) {
  clearAnnotations();
  const cd = getCarDerived(carSpec);
  const vd = getCaravanDerived(caravanSpec);

  // Car is shifted by +(-cd.hitchBallZ) so Hitch_Ball sits at Z = 0!
  const carShiftZ = -cd.hitchBallZ;
  const carFrontZ = cd.frontBumperZ + carShiftZ;
  const carFrontAxleZ = cd.frontAxleZ + carShiftZ;
  const carRearAxleZ = cd.rearAxleZ + carShiftZ;

  const artRad = THREE.MathUtils.degToRad(coupledArticulationDeg);
  const caravanRearPt = new THREE.Vector3(-Math.sin(artRad) * vd.totalLength, 0, -Math.cos(artRad) * vd.totalLength);
  const caravanAxlePt = new THREE.Vector3(-Math.sin(artRad) * caravanSpec.axleDist, 0, -Math.cos(artRad) * caravanSpec.axleDist);

  const maxH = Math.max(carSpec.height, caravanSpec.roofHeight);
  const sideX = Math.max(cd.halfWidthMirrors, vd.halfWidth) + 0.45;

  // Total rig length (straight line when 0°, or nose to rear)
  const rigLength = cd.totalLengthWithHitch + vd.totalLength;
  addDimension({
    id: 'rig-total-length',
    name: 'Longitud total del conjunto',
    type: 'official',
    p1: new THREE.Vector3(0, maxH + 0.55, carFrontZ),
    p2: new THREE.Vector3(caravanRearPt.x, maxH + 0.55, caravanRearPt.z),
    ext1: new THREE.Vector3(0, carSpec.height, carFrontZ),
    ext2: new THREE.Vector3(caravanRearPt.x, caravanSpec.roofHeight, caravanRearPt.z),
    formatFn: () => `${fmtLength(rigLength)} (conjunto total)`,
    focusPos: new THREE.Vector3(11.5, 3.2, -1.0),
    focusTarget: new THREE.Vector3(0, 1.3, -1.0),
  });

  // Car wheelbase
  addDimension({
    id: 'rig-car-wheelbase',
    name: 'Batalla tractor',
    type: 'official',
    p1: new THREE.Vector3(sideX, 0.05, carFrontAxleZ),
    p2: new THREE.Vector3(sideX, 0.05, carRearAxleZ),
    ext1: new THREE.Vector3(cd.halfTrack, 0.05, carFrontAxleZ),
    ext2: new THREE.Vector3(cd.halfTrack, 0.05, carRearAxleZ),
    formatFn: () => `${fmtLength(carSpec.wheelbase)} (batalla)`,
    focusPos: new THREE.Vector3(6.5, 1.8, (carFrontAxleZ + carRearAxleZ) / 2),
    focusTarget: new THREE.Vector3(0, 0.5, (carFrontAxleZ + carRearAxleZ) / 2),
  });

  // Car rear axle -> hitch ball
  addDimension({
    id: 'rig-car-overhang',
    name: 'Voladizo trasero tractor (eje → bola)',
    type: 'estimated',
    p1: new THREE.Vector3(sideX, 0.05, carRearAxleZ),
    p2: new THREE.Vector3(sideX, 0.05, 0),
    ext1: new THREE.Vector3(cd.halfTrack, 0.05, carRearAxleZ),
    ext2: new THREE.Vector3(0, 0.05, 0),
    formatFn: () => `${fmtLength(carSpec.rearOverhangToHitch)} (eje → bola)`,
    focusPos: new THREE.Vector3(4.2, 1.3, 0.6),
    focusTarget: new THREE.Vector3(0, 0.4, 0.3),
  });

  // Hitch -> caravan axle
  addDimension({
    id: 'rig-hitch-to-caravan-axle',
    name: 'Bola → eje caravana',
    type: 'estimated',
    p1: new THREE.Vector3(sideX, 0.05, 0),
    p2: new THREE.Vector3(caravanAxlePt.x + Math.cos(artRad) * sideX, 0.05, caravanAxlePt.z - Math.sin(artRad) * sideX),
    ext1: new THREE.Vector3(0, 0.05, 0),
    ext2: new THREE.Vector3(caravanAxlePt.x, 0.05, caravanAxlePt.z),
    formatFn: () => `${fmtLength(caravanSpec.axleDist)} (bola → eje caravana)`,
    focusPos: new THREE.Vector3(6.5, 1.8, -caravanSpec.axleDist / 2),
    focusTarget: new THREE.Vector3(0, 0.6, -caravanSpec.axleDist / 2),
  });

  // Jackknife arc at coupling point (0, 0, 0)
  const radius = Math.min(0.95, caravanSpec.drawbarLength * 0.8);
  const arcY = 0.03;
  const maxAngleRad = THREE.MathUtils.degToRad(caravanSpec.jackknifeAngle);
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = -maxAngleRad + (2 * maxAngleRad * i) / 48;
    pts.push(new THREE.Vector3(Math.sin(t) * radius, arcY, -Math.cos(t) * radius));
  }
  const arcLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineDashedMaterial({ color: COLOR_ESTIMATED, dashSize: 0.09, gapSize: 0.05, transparent: true, opacity: 0.85 })
  );
  arcLine.computeLineDistances();
  jackknifeGroup.add(arcLine);

  const jkEl = document.createElement('div');
  jkEl.className = 'dim-label estimated';
  jkEl.textContent = `Articulación: ${coupledArticulationDeg}° (máx. ±${Math.round(caravanSpec.jackknifeAngle)}°)`;
  const jkLbl = new CSS2DObject(jkEl);
  jkLbl.position.set(0, carSpec.hitchHeight + 0.35, 0);
  jackknifeGroup.add(jkLbl);

  // Key coupling node marker
  addNodeMarkers([
    {
      id: 'hitch',
      name: 'Hitch_Coupling',
      blenderCoords: `(0, 0, ${carSpec.hitchHeight.toFixed(3)})`,
      threePos: new THREE.Vector3(0, carSpec.hitchHeight, 0),
      desc: 'Punto de unión Bola (coche) ↔ Rótula (caravana).',
      color: COLOR_ESTIMATED,
    },
    {
      id: 'car-rear-axle',
      name: 'Rear_Axle (Coche)',
      blenderCoords: `Z=+${carRearAxleZ.toFixed(3)}`,
      threePos: new THREE.Vector3(0, cd.wheelRadius, carRearAxleZ),
      desc: 'Eje trasero del vehículo tractor.',
      color: COLOR_NODE,
    },
    {
      id: 'caravan-axle',
      name: 'Axle_Center (Caravana)',
      blenderCoords: `d=${caravanSpec.axleDist.toFixed(3)}m`,
      threePos: new THREE.Vector3(caravanAxlePt.x, vd.wheelRadius, caravanAxlePt.z),
      desc: 'Eje de la caravana remolcada.',
      color: COLOR_NODE,
    },
  ]);
}

// ============================================================
// X-Ray & Model Mounting
// ============================================================
function makeXRayMat(mat) {
  const m = mat.clone();
  m.transparent = true;
  m.opacity = 0.22;
  m.depthWrite = false;
  return m;
}

function applyXRay(enabled) {
  activeProceduralModels.forEach((m) => {
    m.bodyMeshes.forEach((mesh) => {
      const orig = m.origMats.get(mesh);
      mesh.material = enabled ? makeXRayMat(orig) : orig;
      mesh.castShadow = !enabled;
    });
  });

  Object.values(glbCache).forEach((entry) => {
    entry.bodyMeshes.forEach((mesh) => {
      const orig = entry.origMats.get(mesh);
      mesh.material = enabled ? (Array.isArray(orig) ? orig.map(makeXRayMat) : makeXRayMat(orig)) : orig;
      mesh.castShadow = !enabled;
    });
  });
}

async function mountEntry(kind, id, targetGroup) {
  const entry = findModelEntry(kind, id);
  if (!entry.isSaved) {
    const loaded = await loadCatalogGlb(kind, entry.key);
    if (loaded) {
      targetGroup.add(loaded.scene);
      return { root: loaded.scene, spec: loaded.spec, entry: findModelEntry(kind, id) };
    }
  }
  // Procedural build for saved models or fallback
  const baseStyle = entry.isSaved ? entry.baseKey : entry.key;
  const built =
    kind === 'car'
      ? buildParametricCar(entry.spec, baseStyle)
      : buildParametricCaravan(entry.spec, baseStyle);
  activeProceduralModels.push(built);
  targetGroup.add(built.root);
  return { root: built.root, spec: entry.spec, entry };
}

// ============================================================
// Scene Refresh Orchestrator
// ============================================================
async function refreshSceneAndUI(recenterCamera = false) {
  detachAllModels();

  if (currentMode === 'caravans') {
    const mounted = await mountEntry('caravan', selectedCaravanId, soloHost);
    rebuildCaravanAnnotations(mounted.spec);
    updateViewerUI('caravan', mounted.entry, mounted.spec);
    renderDimList(dimListEl);
    renderNodesList();
  } else if (currentMode === 'cars') {
    const mounted = await mountEntry('car', selectedCarId, soloHost);
    rebuildCarAnnotations(mounted.spec);
    updateViewerUI('car', mounted.entry, mounted.spec);
    renderDimList(dimListEl);
    renderNodesList();
  } else if (currentMode === 'coupled') {
    const carMounted = await mountEntry('car', coupledCarId, coupledCarSlot);
    const caravanMounted = await mountEntry('caravan', coupledCaravanId, coupledCaravanPivot);
    const cd = getCarDerived(carMounted.spec);

    // Position car so its exact Hitch_Ball / Hitch_Pivot node sits at Z = 0
    coupledCarSlot.position.set(0, 0, 0);
    coupledCarSlot.updateMatrixWorld(true);
    const hitchObj =
      carMounted.root.getObjectByName('Hitch_Ball') ||
      carMounted.root.getObjectByName('Hitch_Pivot');
    let actualHitchZ = cd.hitchBallZ;
    if (hitchObj) {
      const wp = new THREE.Vector3();
      hitchObj.getWorldPosition(wp);
      actualHitchZ = wp.z;
    }
    coupledCarSlot.position.set(0, 0, -actualHitchZ);

    // Clamp articulation & steer sliders to current models' limits
    const maxArt = Math.round(caravanMounted.spec.jackknifeAngle);
    const maxSteer = Math.round(carMounted.spec.maxSteerAngle);
    coupledArticRange.min = -maxArt;
    coupledArticRange.max = maxArt;
    coupledArticulationDeg = clamp(coupledArticulationDeg, -maxArt, maxArt);
    coupledArticRange.value = coupledArticulationDeg;
    coupledArticVal.textContent = `${coupledArticulationDeg}°`;

    coupledSteerRange.min = -maxSteer;
    coupledSteerRange.max = maxSteer;
    coupledSteerDeg = clamp(coupledSteerDeg, -maxSteer, maxSteer);
    coupledSteerRange.value = coupledSteerDeg;
    coupledSteerVal.textContent = `${coupledSteerDeg}°`;

    coupledCaravanPivot.rotation.y = THREE.MathUtils.degToRad(coupledArticulationDeg);
    setFrontWheelSteer(carMounted.root, coupledSteerDeg);

    rebuildCoupledAnnotations(carMounted.spec, caravanMounted.spec);
    updateCoupledUI(carMounted.entry, carMounted.spec, caravanMounted.entry, caravanMounted.spec);
    renderDimList(coupledDimListEl);
  } else if (currentMode === 'custom') {
    const baseEntry = findModelEntry(customKind, customBaseId);
    const styleKey = baseEntry.isSaved ? baseEntry.baseKey : baseEntry.key;
    let built;
    if (customKind === 'car') {
      clampCarParams(customParams);
      built = buildParametricCar(customParams, styleKey);
      rebuildCarAnnotations(customParams);
    } else {
      clampCaravanParams(customParams);
      built = buildParametricCaravan(customParams, styleKey);
      rebuildCaravanAnnotations(customParams);
    }
    activeProceduralModels.push(built);
    activeExportRoot = built.root;
    soloHost.add(built.root);
    updateCustomHeaderAndDerived();
  }

  applyXRay(chkXray.checked);
  officialGroup.visible = chkOfficial.checked;
  estimatedGroup.visible = chkEstimated.checked;
  nodesGroup.visible = chkNodes.checked;
  jackknifeGroup.visible = chkJackknife.checked;

  if (recenterCamera) {
    const iso = getCameraView('iso');
    animateCameraTo(iso.pos, iso.target);
  }
}

// ============================================================
// Mode Switching & UI Rendering
// ============================================================
async function setMode(mode) {
  currentMode = mode;

  document.querySelectorAll('.tab-btn').forEach((b) => {
    const act = b.dataset.mode === mode;
    b.classList.toggle('active', act);
    b.setAttribute('aria-selected', String(act));
  });
  document.querySelectorAll('.mode-pill').forEach((p) => {
    const act = p.dataset.mode === mode;
    p.classList.toggle('active', act);
    p.setAttribute('aria-selected', String(act));
  });

  paneViewer.classList.toggle('active', mode === 'caravans' || mode === 'cars');
  paneCoupled.classList.toggle('active', mode === 'coupled');
  paneCustom.classList.toggle('active', mode === 'custom');

  if (mode === 'caravans') {
    sidebarHeadingEl.textContent = 'Ficha Técnica · Caravanas';
    renderViewerModelSelector('caravan');
  } else if (mode === 'cars') {
    sidebarHeadingEl.textContent = 'Ficha Técnica · Coches';
    renderViewerModelSelector('car');
  } else if (mode === 'coupled') {
    sidebarHeadingEl.textContent = 'Conjunto · Coche + Caravana';
    populateCoupledSelects();
  } else if (mode === 'custom') {
    sidebarHeadingEl.textContent = 'Editor · Personalizar y Guardar';
    renderCustomBaseButtons();
    buildCustomParamUI();
    renderSavedLibraryList();
  }

  await refreshSceneAndUI(true);
}

function renderViewerModelSelector(kind) {
  const entries = getAllEntries(kind);
  const selectedId = kind === 'car' ? selectedCarId : selectedCaravanId;
  viewerSelectorTitle.textContent = kind === 'car' ? 'Selecciona coche tractor' : 'Selecciona caravana';
  viewerModelListEl.innerHTML = '';

  entries.forEach((entry) => {
    const btn = document.createElement('button');
    btn.className = `model-choice${entry.id === selectedId ? ' active' : ''}${entry.isSaved ? ' saved' : ''}`;
    btn.innerHTML = `
      <span>${entry.title}</span>
      <span class="choice-tag">${entry.isSaved ? '★ Guardado' : 'Original .glb'}</span>
    `;
    btn.addEventListener('click', () => {
      if (kind === 'car') selectedCarId = entry.id;
      else selectedCaravanId = entry.id;
      renderViewerModelSelector(kind);
      refreshSceneAndUI(true);
    });
    viewerModelListEl.appendChild(btn);
  });
}

function updateViewerUI(kind, entry, spec) {
  modelTitleEl.textContent = entry.title;

  if (kind === 'car') {
    const d = getCarDerived(spec);
    const badge = entry.isSaved ? 'Coche guardado' : 'Modelo .glb original';
    modelSubtitleEl.textContent = `${badge} · ${Math.round(d.totalLength * 1000).toLocaleString('es-ES')} × ${Math.round(spec.widthWithMirrors * 1000).toLocaleString('es-ES')} × ${Math.round(spec.height * 1000).toLocaleString('es-ES')} mm`;
    bannerTitleEl.textContent = `${entry.title} ${entry.isSaved ? '(Guardado)' : '(Original)'}`;
    bannerDescEl.innerHTML = entry.fileName
      ? `${entry.desc} (<code>${entry.fileName}</code>)`
      : entry.desc;
    document.getElementById('btn-customize-from-current').textContent =
      entry.id === 'xtrail' ? 'Personalizar Tucson →' : 'Personalizar coche →';

    vehicleSpecsSection.style.display = 'block';
    vehicleSpecsGrid.innerHTML = `
      <div class="derived-card">
        <div class="derived-label">Tara (orden marcha)</div>
        <div class="derived-val">${spec.curbWeight.toLocaleString('es-ES')} kg</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">MMR con freno</div>
        <div class="derived-val">${spec.maxTowCapacity.toLocaleString('es-ES')} kg</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Stützlast (valor S)</div>
        <div class="derived-val">${spec.maxNoseWeight} kg</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Tracción</div>
        <div class="derived-val">${DRIVETRAIN_LABELS[spec.drivetrain] || spec.drivetrain}</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Giro / Radio ext.</div>
        <div class="derived-val">${Math.round(spec.maxSteerAngle)}° · ${d.turningRadiusOuter.toFixed(2).replace('.', ',')} m</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Dirección (tope-tope)</div>
        <div class="derived-val">${spec.steeringTurns.toFixed(1)} v. (${d.steeringRatio.toFixed(1)}:1)</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Rigidez susp. trasera</div>
        <div class="derived-val">${spec.rearSuspensionStiffness} kN/m</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Hundimiento máx. S</div>
        <div class="derived-val">≈ ${d.rearSagMm.toFixed(1).replace('.', ',')} mm</div>
      </div>
    `;
    nodesNoteEl.innerHTML =
      'Origen <code>(0, 0, 0)</code> en el suelo al centro del vehículo. <code>Hitch_Ball</code> marca el anclaje exacto del remolque.';
  } else {
    const d = getCaravanDerived(spec);
    const badge = entry.isSaved ? 'Caravana guardada' : 'Modelo .glb original';
    modelSubtitleEl.textContent = `${badge} · ${Math.round(d.totalLength * 1000).toLocaleString('es-ES')} × ${Math.round(spec.width * 1000).toLocaleString('es-ES')} × ${Math.round(spec.roofHeight * 1000).toLocaleString('es-ES')} mm`;
    bannerTitleEl.textContent = `${entry.title} ${entry.isSaved ? '(Guardada)' : '(Original)'}`;
    bannerDescEl.innerHTML = entry.fileName
      ? `${entry.desc} (<code>${entry.fileName}</code>)`
      : entry.desc;
    document.getElementById('btn-customize-from-current').textContent = 'Personalizar caravana →';
    vehicleSpecsSection.style.display = 'none';
    nodesNoteEl.innerHTML =
      'Origen <code>(0, 0, 0)</code> en el suelo bajo la punta de la lanza (rótula). Al exportar a <code>.glb (+Y Up)</code>, el eje <code>-Y</code> de Blender pasa a <code>-Z</code> en Godot/WebGL.';
  }
}

// ============================================================
// Coupled Mode UI
// ============================================================
function populateCoupledSelects() {
  const cars = getAllEntries('car');
  const caravans = getAllEntries('caravan');

  if (!cars.some((c) => c.id === coupledCarId)) coupledCarId = cars[0].id;
  if (!caravans.some((c) => c.id === coupledCaravanId)) coupledCaravanId = caravans[0].id;

  coupledCarSelect.innerHTML = cars
    .map((c) => `<option value="${c.id}"${c.id === coupledCarId ? ' selected' : ''}>${c.isSaved ? '★ ' : ''}${c.title}</option>`)
    .join('');

  coupledCaravanSelect.innerHTML = caravans
    .map((c) => `<option value="${c.id}"${c.id === coupledCaravanId ? ' selected' : ''}>${c.isSaved ? '★ ' : ''}${c.title}</option>`)
    .join('');
}

function updateCoupledUI(carEntry, carSpec, caravanEntry, caravanSpec) {
  const cd = getCarDerived(carSpec);
  const vd = getCaravanDerived(caravanSpec);
  const rigLen = cd.totalLengthWithHitch + vd.totalLength;
  const hitchDeltaMm = Math.round((carSpec.hitchHeight - caravanSpec.hitchHeight) * 1000);
  const widthDiffMm = Math.round((caravanSpec.width - carSpec.widthWithMirrors) * 1000);

  modelTitleEl.textContent = `${carEntry.title} + ${caravanEntry.title}`;
  modelSubtitleEl.textContent = `Conjunto enganchado · Largo total ${Math.round(rigLen * 1000).toLocaleString('es-ES')} mm · Articulación ${coupledArticulationDeg}°`;

  const alerts = [];
  if (Math.abs(hitchDeltaMm) <= 25) {
    alerts.push({ cls: 'ok', text: `✓ Altura bola ↔ rótula alineada (diferencia ${Math.abs(hitchDeltaMm)} mm).` });
  } else {
    alerts.push({
      cls: 'warn',
      text: `⚠ Diferencia de altura bola (${Math.round(carSpec.hitchHeight * 1000)} mm) vs rótula (${Math.round(caravanSpec.hitchHeight * 1000)} mm): ${hitchDeltaMm > 0 ? '+' : ''}${hitchDeltaMm} mm.`,
    });
  }

  if (widthDiffMm > 0) {
    alerts.push({
      cls: 'warn',
      text: `⚠ La caravana es ${widthDiffMm} mm más ancha que el coche con retrovisores: requiere espejos suplementarios.`,
    });
  } else {
    alerts.push({
      cls: 'ok',
      text: `✓ Visibilidad lateral adecuada (retrovisores superan/igualan la caja por ${Math.abs(widthDiffMm)} mm).`,
    });
  }

  if (Math.abs(coupledArticulationDeg) >= caravanSpec.jackknifeAngle - 8) {
    alerts.push({
      cls: 'danger',
      text: `⚠ Cerca del ángulo límite de tijera (±${Math.round(caravanSpec.jackknifeAngle)}°): riesgo de contacto lanza-paragolpes.`,
    });
  }

  coupledAlertsEl.innerHTML = alerts.map((a) => `<div class="compat-alert ${a.cls}">${a.text}</div>`).join('');

  coupledSummaryGrid.innerHTML = `
    <div class="derived-card">
      <div class="derived-label">Largo total conjunto</div>
      <div class="derived-val">${fmtLength(rigLen)}</div>
    </div>
    <div class="derived-card">
      <div class="derived-label">Ancho máx. conjunto</div>
      <div class="derived-val">${fmtLength(Math.max(carSpec.widthWithMirrors, caravanSpec.width))}</div>
    </div>
    <div class="derived-card">
      <div class="derived-label">MMR / Tara tractor</div>
      <div class="derived-val">${carSpec.maxTowCapacity} / ${carSpec.curbWeight} kg</div>
    </div>
    <div class="derived-card">
      <div class="derived-label">Stützlast / Tracción</div>
      <div class="derived-val">${carSpec.maxNoseWeight} kg · ${carSpec.drivetrain}</div>
    </div>
    <div class="derived-card">
      <div class="derived-label">Radio giro tractor</div>
      <div class="derived-val">${cd.turningRadiusOuter.toFixed(2).replace('.', ',')} m (±${Math.round(carSpec.maxSteerAngle)}°)</div>
    </div>
    <div class="derived-card">
      <div class="derived-label">Eje tras. → Eje caravana</div>
      <div class="derived-val">${fmtLength(carSpec.rearOverhangToHitch + caravanSpec.axleDist)}</div>
    </div>
  `;
}

// ============================================================
// Parametric Editor Schemas (Caravan & Car)
// ============================================================
const CARAVAN_PARAM_GROUPS = [
  {
    title: 'Caja principal (Caravan_Body)',
    items: [
      { key: 'bodyLength', label: 'Largo de caja', min: 2.5, max: 8.0, step: 0.01, unit: 'm' },
      { key: 'width', label: 'Ancho total', min: 1.7, max: 2.6, step: 0.01, unit: 'm' },
      { key: 'roofHeight', label: 'Altura total (techo)', min: 2.0, max: 3.1, step: 0.01, unit: 'm' },
      { key: 'floorHeight', label: 'Altura suelo', min: 0.35, max: 0.85, step: 0.01, unit: 'm' },
      { key: 'frontSlope', label: 'Inclinación frontal', min: 0.0, max: 0.65, step: 0.01, unit: 'm' },
    ],
  },
  {
    title: 'Lanza y enganche (Hitch_Pivot)',
    items: [
      { key: 'drawbarLength', label: 'Largo lanza en V', min: 0.7, max: 1.8, step: 0.01, unit: 'm' },
      { key: 'hitchHeight', label: 'Altura rótula', min: 0.28, max: 0.55, step: 0.005, unit: 'm' },
      { key: 'jackknifeAngle', label: 'Ángulo máx. tijera', min: 55, max: 88, step: 1, unit: '°' },
    ],
  },
  {
    title: 'Eje y ruedas (Axle / Wheels)',
    items: [
      { key: 'axleDist', label: 'Distancia rótula – eje', min: 1.8, max: 7.5, step: 0.01, unit: 'm' },
      { key: 'trackWidth', label: 'Vía entre ruedas', min: 1.2, max: 2.35, step: 0.01, unit: 'm' },
      { key: 'wheelDiameter', label: 'Diámetro de rueda', min: 0.45, max: 0.82, step: 0.005, unit: 'm' },
      { key: 'wheelWidth', label: 'Ancho de neumático', min: 0.135, max: 0.265, step: 0.005, unit: 'm' },
      { key: 'suspensionTravel', label: 'Recorrido suspensión', min: 0.02, max: 0.15, step: 0.005, unit: 'm' },
    ],
  },
  {
    title: 'Centro de gravedad (CG_Marker)',
    items: [
      { key: 'cgHeight', label: 'Altura centro gravedad', min: 0.55, max: 1.85, step: 0.01, unit: 'm' },
      { key: 'cgOffset', label: 'CG delante del eje', min: -0.5, max: 0.8, step: 0.01, unit: 'm' },
    ],
  },
];

const CAR_PARAM_GROUPS = [
  {
    title: 'Geometría longitudinal y enganche',
    items: [
      { key: 'rearOverhangToHitch', label: 'Voladizo trasero (eje → bola)', min: 0.65, max: 1.65, step: 0.005, unit: 'm' },
      { key: 'wheelbase', label: 'Batalla (entre ejes)', min: 2.10, max: 3.60, step: 0.005, unit: 'm' },
      { key: 'frontOverhang', label: 'Voladizo delantero', min: 0.55, max: 1.35, step: 0.005, unit: 'm' },
      { key: 'hitchHeight', label: 'Altura bola respecto al suelo', min: 0.30, max: 0.52, step: 0.005, unit: 'm' },
    ],
  },
  {
    title: 'Anchura y carrocería',
    items: [
      { key: 'widthNoMirrors', label: 'Anchura sin retrovisores', min: 1.55, max: 2.20, step: 0.005, unit: 'm' },
      { key: 'widthWithMirrors', label: 'Anchura con retrovisores', min: 1.70, max: 2.55, step: 0.005, unit: 'm' },
      { key: 'height', label: 'Altura total', min: 1.30, max: 2.25, step: 0.01, unit: 'm' },
    ],
  },
  {
    title: 'Dirección y maniobrabilidad',
    items: [
      { key: 'maxSteerAngle', label: 'Ángulo máx. giro ruedas del.', min: 25, max: 48, step: 0.5, unit: '°' },
      { key: 'steeringTurns', label: 'Desmultiplicación (vueltas tope)', min: 1.8, max: 4.2, step: 0.1, unit: 'v.' },
    ],
  },
  {
    title: 'Masas, remolque y dinámica',
    items: [
      { key: 'curbWeight', label: 'Masa en orden de marcha (tara)', min: 1000, max: 3200, step: 10, unit: 'kg' },
      { key: 'maxTowCapacity', label: 'MMR con freno', min: 750, max: 3500, step: 25, unit: 'kg' },
      { key: 'maxNoseWeight', label: 'Carga vertical bola (Stützlast)', min: 50, max: 180, step: 5, unit: 'kg' },
      {
        key: 'drivetrain',
        label: 'Tipo de tracción',
        type: 'select',
        options: [
          { value: 'FWD', label: 'Delantera (FWD)' },
          { value: 'RWD', label: 'Trasera (RWD)' },
          { value: 'AWD', label: 'Total (AWD / 4×4)' },
        ],
      },
      { key: 'rearSuspensionStiffness', label: 'Rigidez suspensión trasera', min: 18, max: 90, step: 1, unit: 'kN/m' },
    ],
  },
];

let paramInputs = {};

function renderCustomBaseButtons() {
  const entries = getAllEntries(customKind).filter((entry) => !(customKind === 'car' && entry.id === 'xtrail'));
  customBaseListEl.innerHTML = '';
  entries.forEach((entry) => {
    const btn = document.createElement('button');
    btn.className = `preset-btn${entry.id === customBaseId ? ' active' : ''}`;
    btn.textContent = `${entry.isSaved ? '★ ' : ''}${entry.shortTitle}`;
    btn.addEventListener('click', () => loadCustomBase(customKind, entry.id));
    customBaseListEl.appendChild(btn);
  });
}

function buildCustomParamUI() {
  customParamsContainer.innerHTML = '';
  paramInputs = {};
  const groups = customKind === 'car' ? CAR_PARAM_GROUPS : CARAVAN_PARAM_GROUPS;

  groups.forEach((group) => {
    const heading = document.createElement('div');
    heading.className = 'sub-heading';
    heading.textContent = group.title;
    customParamsContainer.appendChild(heading);

    const container = document.createElement('div');
    container.className = 'param-group';

    group.items.forEach((item) => {
      const wrap = document.createElement('div');
      wrap.className = 'param-item';

      if (item.type === 'select') {
        wrap.innerHTML = `
          <div class="param-top">
            <span class="param-label">${item.label}</span>
          </div>
          <select class="param-select">
            ${item.options
              .map((o) => `<option value="${o.value}"${customParams[item.key] === o.value ? ' selected' : ''}>${o.label}</option>`)
              .join('')}
          </select>
        `;
        const sel = wrap.querySelector('.param-select');
        sel.addEventListener('change', (e) => {
          customParams[item.key] = e.target.value;
          refreshSceneAndUI(false);
        });
        paramInputs[item.key] = { select: sel };
      } else {
        const decimals = item.step < 0.01 ? 3 : item.step < 1 ? 2 : 0;
        const val = customParams[item.key];
        wrap.innerHTML = `
          <div class="param-top">
            <span class="param-label">${item.label}</span>
            <span class="param-input-wrap">
              <input type="number" class="param-num" min="${item.min}" max="${item.max}" step="${item.step}" value="${Number(val).toFixed(decimals)}" />
              <span class="param-unit">${item.unit}</span>
            </span>
          </div>
          <input type="range" class="param-range" min="${item.min}" max="${item.max}" step="${item.step}" value="${val}" />
        `;
        const numInput = wrap.querySelector('.param-num');
        const rangeInput = wrap.querySelector('.param-range');

        const onChange = (rawVal) => {
          const parsed = parseFloat(rawVal);
          if (Number.isNaN(parsed)) return;
          customParams[item.key] = parsed;
          refreshSceneAndUI(false);
          syncParamInputs();
        };

        rangeInput.addEventListener('input', (e) => onChange(e.target.value));
        numInput.addEventListener('change', (e) => onChange(e.target.value));
        paramInputs[item.key] = { range: rangeInput, num: numInput, decimals };
      }
      container.appendChild(wrap);
    });

    customParamsContainer.appendChild(container);
  });
}

function syncParamInputs() {
  Object.entries(paramInputs).forEach(([key, ctrl]) => {
    const v = customParams[key];
    if (ctrl.select) {
      ctrl.select.value = v;
    } else if (v !== undefined) {
      ctrl.range.value = v;
      if (document.activeElement !== ctrl.num) {
        ctrl.num.value = Number(v).toFixed(ctrl.decimals);
      }
    }
  });
}

async function loadCustomBase(kind, id) {
  customKind = kind;
  customBaseId = id;

  document.querySelectorAll('.kind-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.kind === kind);
  });

  const entry = findModelEntry(kind, id);
  if (!entry.isSaved) {
    await loadCatalogGlb(kind, entry.key);
  }
  const refreshed = findModelEntry(kind, id);
  customParams = {
    ...refreshed.spec,
    name: refreshed.isSaved ? refreshed.title : `${refreshed.title} (A medida)`,
  };
  customNameInput.value = customParams.name;
  exportStatus.textContent = '';

  renderCustomBaseButtons();
  buildCustomParamUI();
  renderSavedLibraryList();

  if (currentMode === 'custom') {
    await refreshSceneAndUI(true);
  }
}

function updateCustomHeaderAndDerived() {
  modelTitleEl.textContent = customParams.name;
  const baseEntry = findModelEntry(customKind, customBaseId);

  if (customKind === 'car') {
    const d = getCarDerived(customParams);
    modelSubtitleEl.textContent = `Coche a medida (base ${baseEntry.shortTitle}) · ${Math.round(d.totalLength * 1000).toLocaleString('es-ES')} × ${Math.round(customParams.widthWithMirrors * 1000).toLocaleString('es-ES')} × ${Math.round(customParams.height * 1000).toLocaleString('es-ES')} mm`;
    derivedEl.innerHTML = `
      <div class="derived-card">
        <div class="derived-label">Longitud total carrocería</div>
        <div class="derived-val">${fmtLength(d.totalLength)}</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Largo total (con bola)</div>
        <div class="derived-val">${fmtLength(d.totalLengthWithHitch)}</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Radio de giro exterior</div>
        <div class="derived-val">${d.turningRadiusOuter.toFixed(2).replace('.', ',')} m</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Relación de dirección</div>
        <div class="derived-val">${d.steeringRatio.toFixed(1).replace('.', ',')} : 1</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Hundimiento máx. (S)</div>
        <div class="derived-val">≈ ${d.rearSagMm.toFixed(1).replace('.', ',')} mm</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Relación MMR / Tara</div>
        <div class="derived-val">${Math.round((customParams.maxTowCapacity / customParams.curbWeight) * 100)} %</div>
      </div>
    `;
  } else {
    const d = getCaravanDerived(customParams);
    modelSubtitleEl.textContent = `Caravana a medida (base ${baseEntry.shortTitle}) · ${Math.round(d.totalLength * 1000).toLocaleString('es-ES')} × ${Math.round(customParams.width * 1000).toLocaleString('es-ES')} × ${Math.round(customParams.roofHeight * 1000).toLocaleString('es-ES')} mm`;
    derivedEl.innerHTML = `
      <div class="derived-card">
        <div class="derived-label">Largo total (con lanza)</div>
        <div class="derived-val">${fmtLength(d.totalLength)}</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Voladizo trasero</div>
        <div class="derived-val">${fmtLength(d.rearOverhang)}</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Altura interior aprox.</div>
        <div class="derived-val">${fmtLength(customParams.roofHeight - customParams.floorHeight - 0.12)}</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Radio rueda</div>
        <div class="derived-val">${fmtLength(d.wheelRadius)}</div>
      </div>
    `;
  }
}

// ============================================================
// Saved Library Actions (Save, Load, Use in Conjunto, Delete)
// ============================================================
function saveCurrentCustomToLibrary() {
  const cleanName = (customNameInput.value || '').trim() || (customKind === 'car' ? 'Mi Coche' : 'Mi Caravana');
  customParams.name = cleanName;
  const baseEntry = findModelEntry(customKind, customBaseId);
  const rootBaseKey = baseEntry.isSaved ? baseEntry.baseKey : baseEntry.key;

  const list = savedLibrary[customKind];
  const existingIdx = list.findIndex((item) => item.name.toLowerCase() === cleanName.toLowerCase());
  const id = existingIdx >= 0 ? list[existingIdx].id : `saved_${customKind}_${Date.now()}`;

  const record = {
    id,
    kind: customKind,
    baseKey: rootBaseKey,
    name: cleanName,
    spec: { ...customParams },
    savedAt: new Date().toISOString(),
  };

  if (existingIdx >= 0) list[existingIdx] = record;
  else list.push(record);

  persistSavedList(customKind, list);
  customBaseId = id;
  renderCustomBaseButtons();
  renderSavedLibraryList();
  populateCoupledSelects();

  exportStatus.textContent = `✓ Guardado "${cleanName}" en biblioteca. Ya disponible en ${customKind === 'car' ? 'Coches' : 'Caravanas'} y Conjunto.`;
  return record;
}

function renderSavedLibraryList() {
  const list = savedLibrary[customKind];
  savedLibraryHeading.textContent =
    customKind === 'car' ? `Coches guardados (${list.length})` : `Caravanas guardadas (${list.length})`;

  if (list.length === 0) {
    savedLibraryListEl.innerHTML = `<p class="note">Todavía no has guardado ningún modelo de este tipo. Modifica los parámetros y pulsa <strong>Guardar en biblioteca</strong>.</p>`;
    return;
  }

  savedLibraryListEl.innerHTML = '';
  list.forEach((item) => {
    const meta =
      customKind === 'car'
        ? `Batalla ${fmtLength(item.spec.wheelbase)} · MMR ${item.spec.maxTowCapacity} kg · ${item.spec.drivetrain}`
        : `Caja ${fmtLength(item.spec.bodyLength)} · Ancho ${fmtLength(item.spec.width)}`;

    const card = document.createElement('div');
    card.className = 'saved-card';
    card.innerHTML = `
      <div class="saved-card-top">
        <span class="saved-name">★ ${item.name}</span>
      </div>
      <div class="saved-meta">${meta}</div>
      <div class="saved-actions">
        <button class="mini-btn" data-act="edit">Editar</button>
        <button class="mini-btn" data-act="view">Ver solo</button>
        <button class="mini-btn" data-act="coupled">Usar en Conjunto</button>
        <button class="mini-btn danger" data-act="delete" title="Eliminar">✕</button>
      </div>
    `;

    card.querySelector('[data-act="edit"]').addEventListener('click', () => loadCustomBase(customKind, item.id));
    card.querySelector('[data-act="view"]').addEventListener('click', () => {
      if (customKind === 'car') {
        selectedCarId = item.id;
        setMode('cars');
      } else {
        selectedCaravanId = item.id;
        setMode('caravans');
      }
    });
    card.querySelector('[data-act="coupled"]').addEventListener('click', () => {
      if (customKind === 'car') coupledCarId = item.id;
      else coupledCaravanId = item.id;
      setMode('coupled');
    });
    card.querySelector('[data-act="delete"]').addEventListener('click', () => {
      savedLibrary[customKind] = savedLibrary[customKind].filter((x) => x.id !== item.id);
      persistSavedList(customKind, savedLibrary[customKind]);
      if (customBaseId === item.id) customBaseId = customKind === 'car' ? 'tucson' : 'hobby';
      if (selectedCarId === item.id) selectedCarId = 'tucson';
      if (selectedCaravanId === item.id) selectedCaravanId = 'hobby';
      if (coupledCarId === item.id) coupledCarId = 'tucson';
      if (coupledCaravanId === item.id) coupledCaravanId = 'hobby';
      renderCustomBaseButtons();
      renderSavedLibraryList();
      populateCoupledSelects();
    });

    savedLibraryListEl.appendChild(card);
  });
}

// ============================================================
// Export .GLB & .JSON
// ============================================================
document.getElementById('btn-save-library').addEventListener('click', () => {
  saveCurrentCustomToLibrary();
});

document.getElementById('btn-export-glb').addEventListener('click', async () => {
  if (!activeExportRoot) await refreshSceneAndUI(false);
  saveCurrentCustomToLibrary();
  exportStatus.textContent = 'Generando archivo .glb…';

  const wasXray = chkXray.checked;
  if (wasXray) applyXRay(false);

  try {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const exporter = new GLTFExporter();
    exporter.parse(
      activeExportRoot,
      (result) => {
        if (wasXray) applyXRay(true);
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        const slug = (customParams.name || 'modelo_medida')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '');
        const fname = `${slug || 'modelo_medida'}.glb`;
        triggerDownload(blob, fname);
        exportStatus.textContent = `Guardado en biblioteca y exportado ${fname} (listo para Godot 4).`;
      },
      (err) => {
        if (wasXray) applyXRay(true);
        console.error('Error exportando GLB:', err);
        exportStatus.textContent = 'Error al exportar el .glb.';
      },
      { binary: true }
    );
  } catch (err) {
    if (wasXray) applyXRay(true);
    console.error('Error cargando GLTFExporter:', err);
    exportStatus.textContent = 'No se pudo cargar el exportador .glb.';
  }
});

document.getElementById('btn-export-json').addEventListener('click', () => {
  const payload =
    customKind === 'car'
      ? {
          kind: 'car',
          name: customParams.name,
          parameters: { ...customParams },
          derived: getCarDerived(customParams),
        }
      : {
          kind: 'caravan',
          name: customParams.name,
          parameters: { ...customParams },
          derived: getCaravanDerived(customParams),
        };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${customKind}_parametros.json`);
  exportStatus.textContent = `Descargado ${customKind}_parametros.json.`;
});

document.getElementById('btn-export-coupled-json').addEventListener('click', () => {
  const carEntry = findModelEntry('car', coupledCarId);
  const caravanEntry = findModelEntry('caravan', coupledCaravanId);
  const payload = {
    kind: 'coupled_rig',
    articulationDeg: coupledArticulationDeg,
    steerDeg: coupledSteerDeg,
    car: { name: carEntry.title, spec: carEntry.spec, derived: getCarDerived(carEntry.spec) },
    caravan: { name: caravanEntry.title, spec: caravanEntry.spec, derived: getCaravanDerived(caravanEntry.spec) },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, 'conjunto_coche_caravana.json');
});

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================
// Camera Presets & Smooth Transition
// ============================================================
function getCameraView(viewKey) {
  if (currentMode === 'coupled') {
    const carSpec = findModelEntry('car', coupledCarId).spec;
    const caravanSpec = findModelEntry('caravan', coupledCaravanId).spec;
    const cd = getCarDerived(carSpec);
    const vd = getCaravanDerived(caravanSpec);
    const rigLen = cd.totalLengthWithHitch + vd.totalLength;
    const midZ = (cd.totalLengthWithHitch - vd.totalLength) / 2;
    const sc = Math.max(1.0, rigLen / 10.5);

    const views = {
      iso: { pos: new THREE.Vector3(9.5 * sc, 4.2 * sc, midZ + 6.5 * sc), target: new THREE.Vector3(0, 1.15, midZ) },
      side: { pos: new THREE.Vector3(15.5 * sc, 1.8, midZ), target: new THREE.Vector3(0, 1.25, midZ) },
      top: { pos: new THREE.Vector3(0.01, 16.5 * sc, midZ), target: new THREE.Vector3(0, 0.2, midZ) },
      front: { pos: new THREE.Vector3(0, 2.0, cd.totalLengthWithHitch + 5.5), target: new THREE.Vector3(0, 1.1, 0) },
      rear: { pos: new THREE.Vector3(0, 2.1, -vd.totalLength - 5.5), target: new THREE.Vector3(0, 1.2, -vd.totalLength / 2) },
      axle: { pos: new THREE.Vector3(3.4, 1.4, 1.8), target: new THREE.Vector3(0, 0.45, 0) },
    };
    return views[viewKey];
  }

  const isCar = currentMode === 'cars' || (currentMode === 'custom' && customKind === 'car');
  if (isCar) {
    const spec = currentMode === 'custom' ? customParams : findModelEntry('car', selectedCarId).spec;
    const d = getCarDerived(spec);
    const sc = Math.max(0.72, d.totalLength / 4.6);

    const views = {
      iso: { pos: new THREE.Vector3(4.8 * sc, 2.3 * sc, 4.2 * sc), target: new THREE.Vector3(0, 0.85, 0) },
      side: { pos: new THREE.Vector3(7.6 * sc, 1.25, 0), target: new THREE.Vector3(0, 0.85, 0) },
      top: { pos: new THREE.Vector3(0.01, 8.2 * sc, 0), target: new THREE.Vector3(0, 0.2, 0) },
      front: { pos: new THREE.Vector3(0, 1.35, d.frontBumperZ + 4.0), target: new THREE.Vector3(0, 0.85, 0) },
      rear: { pos: new THREE.Vector3(0, 1.35, d.hitchBallZ - 3.8), target: new THREE.Vector3(0, 0.75, d.rearAxleZ) },
      axle: { pos: new THREE.Vector3(2.8, 1.0, d.hitchBallZ - 1.1), target: new THREE.Vector3(0, 0.42, (d.rearAxleZ + d.hitchBallZ) / 2) },
    };
    return views[viewKey];
  }

  // Caravan views
  const spec = currentMode === 'custom' ? customParams : findModelEntry('caravan', selectedCaravanId).spec;
  const d = getCaravanDerived(spec);
  const midZ = -d.totalLength / 2;
  const scale = Math.max(0.75, d.totalLength / 6.64);

  const views = {
    iso: { pos: new THREE.Vector3(6.2 * scale, 3.2 * scale, 3.0), target: new THREE.Vector3(0, 1.25, midZ) },
    side: { pos: new THREE.Vector3(10.5 * scale, 1.55, midZ), target: new THREE.Vector3(0, 1.35, midZ) },
    top: { pos: new THREE.Vector3(0.01, 11.2 * scale, midZ), target: new THREE.Vector3(0, 0.2, midZ) },
    front: { pos: new THREE.Vector3(0, 1.75, 4.8), target: new THREE.Vector3(0, 1.2, -spec.drawbarLength - 1.0) },
    rear: { pos: new THREE.Vector3(0, 1.85, -d.totalLength - 4.6), target: new THREE.Vector3(0, 1.2, -d.totalLength + 1.0) },
    axle: { pos: new THREE.Vector3(3.6, 1.35, d.axleZ + 1.3), target: new THREE.Vector3(0, 0.72, d.axleZ) },
  };
  return views[viewKey];
}

let camAnim = null;

function animateCameraTo(pos, target, duration = 600) {
  camAnim = {
    startPos: camera.position.clone(),
    endPos: pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: target.clone(),
    startTime: performance.now(),
    duration,
  };
}

controls.addEventListener('start', () => {
  camAnim = null;
});

// ============================================================
// Dimensions & Nodes Sidebar Lists + Highlighting
// ============================================================
function renderDimList(containerEl) {
  containerEl.innerHTML = '';
  dimensionRecords.forEach((d) => {
    const row = document.createElement('div');
    row.className = `dim-row ${d.type}${activeHighlightId === d.id ? ' active' : ''}`;
    row.dataset.id = d.id;
    row.innerHTML = `
      <span class="dim-name">
        <span class="dim-dot ${d.type}"></span>
        ${d.name}
      </span>
      <span class="dim-val">${d.formatFn()}</span>
    `;
    row.addEventListener('click', () => {
      highlightItem(d.id);
      if (d.focusPos && d.focusTarget) animateCameraTo(d.focusPos, d.focusTarget);
      if (d.type === 'official' && !chkOfficial.checked) {
        chkOfficial.checked = true;
        officialGroup.visible = true;
      }
      if (d.type === 'estimated' && !chkEstimated.checked) {
        chkEstimated.checked = true;
        estimatedGroup.visible = true;
      }
    });
    containerEl.appendChild(row);
  });
}

function renderNodesList() {
  nodesListEl.innerHTML = '';
  nodeRecords.forEach((n) => {
    const card = document.createElement('div');
    card.className = `node-card${activeHighlightId === `node-${n.id}` ? ' active' : ''}`;
    card.dataset.id = `node-${n.id}`;
    card.innerHTML = `
      <div class="node-card-top">
        <span class="node-title">${n.name}</span>
        <span class="node-coords">${n.blenderCoords}</span>
      </div>
      <p class="node-desc">${n.desc}</p>
    `;
    card.addEventListener('click', () => {
      highlightItem(`node-${n.id}`);
      if (!chkNodes.checked) {
        chkNodes.checked = true;
        nodesGroup.visible = true;
      }
      animateCameraTo(n.threePos.clone().add(new THREE.Vector3(2.4, 1.1, 1.8)), n.threePos);
    });
    nodesListEl.appendChild(card);
  });
}

function highlightItem(id) {
  activeHighlightId = activeHighlightId === id ? null : id;
  dimensionRecords.forEach((d) => d.labelEl.classList.toggle('highlight', activeHighlightId === d.id));
  nodeRecords.forEach((n) => {
    if (n.labelEl) n.labelEl.classList.toggle('highlight', activeHighlightId === `node-${n.id}`);
  });
  document.querySelectorAll('.dim-row').forEach((el) => el.classList.toggle('active', el.dataset.id === activeHighlightId));
  document.querySelectorAll('.node-card').forEach((el) => el.classList.toggle('active', el.dataset.id === activeHighlightId));
}

// ============================================================
// Event Wiring
// ============================================================
document.querySelectorAll('.tab-btn, .mode-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetMode = btn.dataset.mode;
    if (targetMode === currentMode) return;
    setMode(targetMode);
  });
});

document.getElementById('btn-customize-from-current').addEventListener('click', async () => {
  const kind = currentMode === 'cars' ? 'car' : 'caravan';
  const id = kind === 'car' ? (selectedCarId === 'xtrail' ? 'tucson' : selectedCarId) : selectedCaravanId;
  await loadCustomBase(kind, id);
  setMode('custom');
});

document.getElementById('btn-use-in-coupled').addEventListener('click', () => {
  if (currentMode === 'cars') coupledCarId = selectedCarId;
  else coupledCaravanId = selectedCaravanId;
  setMode('coupled');
});

document.querySelectorAll('.kind-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const newKind = btn.dataset.kind;
    if (newKind === customKind) return;
    const defaultId = newKind === 'car' ? (selectedCarId === 'xtrail' ? 'tucson' : selectedCarId) : selectedCaravanId;
    loadCustomBase(newKind, defaultId);
  });
});

customNameInput.addEventListener('input', () => {
  customParams.name = customNameInput.value.trim() || (customKind === 'car' ? 'Coche a medida' : 'Caravana a medida');
  updateCustomHeaderAndDerived();
});

// Coupled mode controls
coupledCarSelect.addEventListener('change', (e) => {
  coupledCarId = e.target.value;
  refreshSceneAndUI(true);
});

coupledCaravanSelect.addEventListener('change', (e) => {
  coupledCaravanId = e.target.value;
  refreshSceneAndUI(true);
});

coupledArticRange.addEventListener('input', (e) => {
  coupledArticulationDeg = parseFloat(e.target.value) || 0;
  coupledArticVal.textContent = `${coupledArticulationDeg}°`;
  coupledCaravanPivot.rotation.y = THREE.MathUtils.degToRad(coupledArticulationDeg);
  const carEntry = findModelEntry('car', coupledCarId);
  const caravanEntry = findModelEntry('caravan', coupledCaravanId);
  rebuildCoupledAnnotations(carEntry.spec, caravanEntry.spec);
  updateCoupledUI(carEntry, carEntry.spec, caravanEntry, caravanEntry.spec);
  renderDimList(coupledDimListEl);
});

coupledSteerRange.addEventListener('input', (e) => {
  coupledSteerDeg = parseFloat(e.target.value) || 0;
  coupledSteerVal.textContent = `${coupledSteerDeg}°`;
  if (coupledCarSlot.children[0]) {
    setFrontWheelSteer(coupledCarSlot.children[0], coupledSteerDeg);
  }
});

document.getElementById('btn-coupled-reset').addEventListener('click', () => {
  coupledArticulationDeg = 0;
  coupledSteerDeg = 0;
  coupledArticRange.value = 0;
  coupledSteerRange.value = 0;
  coupledArticVal.textContent = '0°';
  coupledSteerVal.textContent = '0°';
  refreshSceneAndUI(false);
});

// Layer toggles
chkOfficial.addEventListener('change', () => { officialGroup.visible = chkOfficial.checked; });
chkEstimated.addEventListener('change', () => { estimatedGroup.visible = chkEstimated.checked; });
chkNodes.addEventListener('change', () => { nodesGroup.visible = chkNodes.checked; });
chkJackknife.addEventListener('change', () => { jackknifeGroup.visible = chkJackknife.checked; });
chkXray.addEventListener('change', () => { applyXRay(chkXray.checked); });
chkGrid.addEventListener('change', () => { gridGroup.visible = chkGrid.checked; });

unitSelect.addEventListener('change', () => {
  unitMode = unitSelect.value;
  dimensionRecords.forEach((d) => { d.labelEl.textContent = d.formatFn(); });
  if (currentMode === 'coupled') {
    const carEntry = findModelEntry('car', coupledCarId);
    const caravanEntry = findModelEntry('caravan', coupledCaravanId);
    updateCoupledUI(carEntry, carEntry.spec, caravanEntry, caravanEntry.spec);
    renderDimList(coupledDimListEl);
  } else if (currentMode === 'custom') {
    updateCustomHeaderAndDerived();
    renderSavedLibraryList();
  } else {
    renderDimList(dimListEl);
  }
});

// Camera buttons
const camButtons = document.querySelectorAll('.cam-btn');
camButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = getCameraView(btn.dataset.view);
    if (!preset) return;
    camButtons.forEach((b) => b.classList.toggle('active', b === btn));
    animateCameraTo(preset.pos, preset.target);
  });
});

// Sidebar collapse & Resize
const sidebar = document.getElementById('sidebar');
const togglePanelBtn = document.getElementById('toggle-panel-btn');
const closePanelBtn = document.getElementById('close-panel-btn');

function resizeViewport() {
  const w = viewport.clientWidth;
  const h = viewport.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}

closePanelBtn.addEventListener('click', () => {
  sidebar.classList.add('collapsed');
  togglePanelBtn.classList.add('visible');
  resizeViewport();
});

togglePanelBtn.addEventListener('click', () => {
  sidebar.classList.remove('collapsed');
  togglePanelBtn.classList.remove('visible');
  resizeViewport();
});

window.addEventListener('resize', resizeViewport);

// ============================================================
// Init & Render Loop
// ============================================================
try {
  if (localStorage.getItem(THEME_STORAGE_KEY) === 'light') {
    applyTheme(true, false);
  }
} catch {
  // ignore storage errors
}

setMode('caravans').catch((err) => {
  console.error('Error iniciando visor:', err);
  loadingOverlay.classList.add('hidden');
});

function animate(now) {
  requestAnimationFrame(animate);

  if (camAnim) {
    const t = Math.min(1, (now - camAnim.startTime) / camAnim.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    if (t >= 1) camAnim = null;
  }

  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

requestAnimationFrame(animate);
