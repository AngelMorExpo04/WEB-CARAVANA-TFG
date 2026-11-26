import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// ============================================================
// Base Models Catalog (Original GLBs + Default Specs)
// When each GLB loads, its exact nodes/bounding boxes refine its spec automatically.
// ============================================================
const CATALOG = {
  hobby: {
    key: 'hobby',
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

// App State
let currentMode = 'hobby'; // 'hobby' | 'adria' | 'custom'
let customBaseKey = 'hobby'; // 'hobby' | 'adria'
let customParams = { ...CATALOG.hobby.spec, name: 'Hobby 460 UFe (A medida)' };
let unitMode = 'mm';
let activeHighlightId = null;

// Loaded GLB cache: key -> { scene, bodyMeshes, origMats, spec }
const glbCache = {};
const glbLoader = new GLTFLoader();

// ============================================================
// Math & Spec Helpers
// ============================================================
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getActiveSpec() {
  if (currentMode === 'hobby') return CATALOG.hobby.spec;
  if (currentMode === 'adria') return CATALOG.adria.spec;
  return customParams;
}

function getDerived(p) {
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

function clampParams(p) {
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

// Automatically read exact nodes & dimensions from any loaded GLB
function extractSpecFromGlb(root, fallback) {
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

    // Find main body shell mesh to separate drawbarLength, bodyLength & floorHeight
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
      // Main shell spans almost full width & reaches near roofHeight, and doesn't reach Z=0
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

function round3(v) {
  return Math.round(v * 1000) / 1000;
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
const paneViewer = document.getElementById('pane-viewer');
const paneCustom = document.getElementById('pane-custom');
const dimListEl = document.getElementById('dim-list');
const nodesListEl = document.getElementById('nodes-list');
const derivedEl = document.getElementById('derived-readout');
const exportStatus = document.getElementById('export-status');
const customNameInput = document.getElementById('custom-name-input');

const chkOfficial = document.getElementById('chk-official');
const chkEstimated = document.getElementById('chk-estimated');
const chkNodes = document.getElementById('chk-nodes');
const chkJackknife = document.getElementById('chk-jackknife');
const chkXray = document.getElementById('chk-xray');
const chkGrid = document.getElementById('chk-grid');
const unitSelect = document.getElementById('unit-select');

// ============================================================
// Scene, Camera, Renderers
// ============================================================
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x111317, 18, 48);

const camera = new THREE.PerspectiveCamera(
  42,
  viewport.clientWidth / viewport.clientHeight,
  0.05,
  120
);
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
controls.minDistance = 1.2;
controls.maxDistance = 26;
controls.target.set(0, 1.25, -3.32);
controls.update();

// ============================================================
// Lighting & Studio Floor
// ============================================================
const hemiLight = new THREE.HemisphereLight(0xdce8ff, 0x262933, 0.95);
hemiLight.position.set(0, 15, 0);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.85);
keyLight.position.set(8, 12, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 32;
keyLight.shadow.camera.left = -10;
keyLight.shadow.camera.right = 10;
keyLight.shadow.camera.top = 10;
keyLight.shadow.camera.bottom = -10;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x8bb6ff, 0.65);
fillLight.position.set(-8, 6, -9);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffcb8c, 0.45);
rimLight.position.set(0, 4, -12);
scene.add(rimLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.ShadowMaterial({ opacity: 0.42 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const gridGroup = new THREE.Group();
const gridMain = new THREE.GridHelper(22, 22, 0x3b4252, 0x232833);
gridMain.position.set(0, 0.001, -3.5);
gridGroup.add(gridMain);
scene.add(gridGroup);

// ============================================================
// Layer Groups
// ============================================================
const modelHost = new THREE.Group();
const officialGroup = new THREE.Group();
const estimatedGroup = new THREE.Group();
const nodesGroup = new THREE.Group();
const jackknifeGroup = new THREE.Group();
scene.add(modelHost, officialGroup, estimatedGroup, nodesGroup, jackknifeGroup);

let parametricRoot = null;
let parametricBodyMeshes = [];
const parametricOriginalMats = new Map();

let dimensionRecords = [];
let nodeRecords = [];

// ============================================================
// Procedural 3D Caravan Builder (for Personalizar mode & GLB export)
// ============================================================
function createCaravanMaterials(styleKey = 'hobby') {
  const isAdria = styleKey === 'adria';
  return {
    shell: new THREE.MeshStandardMaterial({
      color: isAdria ? 0xf2efe6 : 0xeef1f5,
      roughness: 0.38,
      metalness: 0.05,
    }),
    skirt: new THREE.MeshStandardMaterial({
      color: isAdria ? 0x454952 : 0x3b414c,
      roughness: 0.55,
      metalness: 0.15,
    }),
    stripe: new THREE.MeshStandardMaterial({
      color: isAdria ? 0x2d6aa3 : 0xc97b32,
      roughness: 0.4,
      metalness: 0.12,
    }),
    windowGlass: new THREE.MeshStandardMaterial({
      color: 0x16202b,
      roughness: 0.12,
      metalness: 0.55,
    }),
    frame: new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.6,
      metalness: 0.25,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x6f7785,
      roughness: 0.45,
      metalness: 0.72,
    }),
    tire: new THREE.MeshStandardMaterial({
      color: 0x1c1e22,
      roughness: 0.85,
      metalness: 0.05,
    }),
    rim: new THREE.MeshStandardMaterial({
      color: 0xc8cfd9,
      roughness: 0.28,
      metalness: 0.82,
    }),
    tailRed: new THREE.MeshStandardMaterial({
      color: 0xc9302c,
      roughness: 0.25,
      metalness: 0.1,
    }),
    tailAmber: new THREE.MeshStandardMaterial({
      color: 0xe59a4a,
      roughness: 0.25,
      metalness: 0.1,
    }),
  };
}

function buildParametricCaravan(p, styleKey = 'hobby') {
  const d = getDerived(p);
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

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: p.width,
    bevelEnabled: false,
    curveSegments: 10,
  });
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
  const skirtMesh = new THREE.Mesh(
    new THREE.BoxGeometry(p.width + 0.012, skirtH, p.bodyLength + 0.008),
    mats.skirt
  );
  skirtMesh.position.set(0, p.floorHeight + skirtH / 2, -(frontZ + p.bodyLength / 2));
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  bodyGroup.add(skirtMesh);
  bodyMeshes.push(skirtMesh);

  const stripeY = p.floorHeight + bodyH * 0.44;
  const stripeLen = Math.max(0.5, p.bodyLength - 0.18);
  const stripeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(p.width + 0.014, 0.075, stripeLen),
    mats.stripe
  );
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

      const doorPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, doorH - 0.05, doorW - 0.05),
        mats.shell
      );
      doorPanel.position.set(d.halfWidth + 0.005, p.floorHeight + doorH / 2 + 0.04, wz);
      bodyGroup.add(doorPanel);
      bodyMeshes.push(doorPanel);

      const doorWin = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, doorH * 0.30, doorW * 0.62),
        mats.windowGlass
      );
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

  // Front window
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

  // Rear window & lights
  const rearWin = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(1.2, p.width * 0.52), winH * 0.9, 0.025),
    mats.windowGlass
  );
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

  const jockeyPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, Math.max(0.24, p.hitchHeight - 0.08), 12),
    mats.steel
  );
  jockeyPost.position.set(0.06, p.hitchHeight * 0.56, d.jockeyZ);
  bodyGroup.add(jockeyPost);

  const jockeyWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.048, 16), mats.tire);
  jockeyWheel.rotation.z = Math.PI / 2;
  jockeyWheel.position.set(0.06, Math.max(0.11, p.hitchHeight - 0.22), d.jockeyZ);
  bodyGroup.add(jockeyWheel);

  const axleTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, p.trackWidth - p.wheelWidth * 0.5, 14),
    mats.steel
  );
  axleTube.rotation.z = Math.PI / 2;
  axleTube.position.set(0, d.wheelRadius, d.axleZ);
  bodyGroup.add(axleTube);

  // Separate Wheel_L & Wheel_R objects
  function createWheel(name, xPos) {
    const wGroup = new THREE.Group();
    wGroup.name = name;
    wGroup.position.set(xPos, d.wheelRadius, d.axleZ);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(d.wheelRadius, d.wheelRadius, p.wheelWidth, 28),
      mats.tire
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    tire.receiveShadow = true;
    wGroup.add(tire);

    const rimR = d.wheelRadius * 0.58;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(rimR, rimR, p.wheelWidth + 0.008, 20),
      mats.rim
    );
    rim.rotation.z = Math.PI / 2;
    wGroup.add(rim);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(rimR * 0.28, rimR * 0.28, p.wheelWidth + 0.022, 14),
      mats.frame
    );
    hub.rotation.z = Math.PI / 2;
    wGroup.add(hub);

    return wGroup;
  }

  root.add(createWheel('Wheel_L', -d.halfTrack));
  root.add(createWheel('Wheel_R', +d.halfTrack));

  return { root, bodyMeshes };
}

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

// ============================================================
// GLB Loader with Cache & Automatic Spec Extraction
// ============================================================
async function loadCatalogGlb(key) {
  if (glbCache[key]) return glbCache[key];

  const item = CATALOG[key];
  loadingText.textContent = `Cargando ${item.title} (${item.fileName})…`;
  loadingOverlay.classList.remove('hidden');

  try {
    const gltf = await new Promise((resolve, reject) => {
      glbLoader.load(item.file, resolve, undefined, reject);
    });

    const model = gltf.scene;
    const bodyMeshes = [];
    const origMats = new Map();

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const isWheel =
          (child.name && child.name.toLowerCase().includes('wheel')) ||
          (child.parent && child.parent.name && child.parent.name.toLowerCase().includes('wheel'));
        if (!isWheel) {
          bodyMeshes.push(child);
          origMats.set(child, child.material);
        }
      }
    });

    // Extract exact dimensions from the GLB nodes/geometry (for Adria or any updated GLB)
    const extracted = extractSpecFromGlb(model, item.spec);
    CATALOG[key].spec = { ...extracted, name: item.title };

    model.visible = false;
    modelHost.add(model);

    glbCache[key] = {
      scene: model,
      bodyMeshes,
      origMats,
      spec: CATALOG[key].spec,
    };
    return glbCache[key];
  } catch (err) {
    console.warn(`No se pudo cargar ${item.fileName}:`, err);
    return null;
  } finally {
    loadingOverlay.classList.add('hidden');
  }
}

// ============================================================
// 3D Dimensions, Jackknife Arc & Technical Nodes
// ============================================================
const COLOR_OFFICIAL = 0xe8edf5;
const COLOR_ESTIMATED = 0xe59a4a;
const COLOR_NODE = 0x4fc3f7;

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

function rebuildDimensionsAndNodes(p) {
  clearGroup(officialGroup);
  clearGroup(estimatedGroup);
  clearGroup(nodesGroup);
  clearGroup(jackknifeGroup);
  dimensionRecords = [];
  nodeRecords = [];

  const d = getDerived(p);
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

  addDimension({
    id: 'suspension',
    name: 'Recorrido suspensión',
    type: 'estimated',
    p1: new THREE.Vector3(-d.halfWidth - 0.14, p.wheelDiameter, d.axleZ),
    p2: new THREE.Vector3(-d.halfWidth - 0.14, p.wheelDiameter + p.suspensionTravel, d.axleZ),
    ext1: new THREE.Vector3(-d.halfTrack, p.wheelDiameter, d.axleZ),
    ext2: new THREE.Vector3(-d.halfWidth, p.wheelDiameter + p.suspensionTravel, d.axleZ),
    labelPos: new THREE.Vector3(-d.halfWidth - 0.34, p.wheelDiameter + 0.14, d.axleZ),
    formatFn: () => `${fmtLength(p.suspensionTravel)} (suspensión)`,
    focusPos: new THREE.Vector3(-3.3, 0.95, d.axleZ + 0.4),
    focusTarget: new THREE.Vector3(-d.halfTrack, p.wheelDiameter, d.axleZ),
  });

  // Jackknife Angle Arc
  const radius = Math.min(0.88, p.drawbarLength * 0.78);
  const arcY = 0.03;
  const maxAngleRad = THREE.MathUtils.degToRad(p.jackknifeAngle);
  const pts = [];
  const segs = 48;
  for (let i = 0; i <= segs; i++) {
    const t = -maxAngleRad + (2 * maxAngleRad * i) / segs;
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

  // Technical Nodes
  const f3 = (v) => v.toFixed(3);
  const nodesSpec = [
    {
      id: 'origin',
      name: 'Origen (Suelo rótula)',
      blenderCoords: '(0.000, 0.000, 0.000)',
      threePos: new THREE.Vector3(0, 0, 0),
      desc: 'X: derecha (+)/izq (-), -Y: delante, +Z: arriba. Referencia suelo bajo punta de lanza.',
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
      id: 'body',
      name: 'Caravan_Body',
      blenderCoords: `Y:[+${f3(p.drawbarLength)}, +${f3(d.totalLength)}] Z:[${f3(p.floorHeight)}, ${f3(p.roofHeight)}]`,
      threePos: new THREE.Vector3(0, (p.floorHeight + p.roofHeight) / 2, -(p.drawbarLength + p.bodyLength / 2)),
      desc: `Ancho ${f3(p.width)} m, largo caja ${f3(p.bodyLength)} m, suelo ${f3(p.floorHeight)} m, techo ${f3(p.roofHeight)} m.`,
      color: COLOR_NODE,
      hideMarker: true,
    },
    {
      id: 'axle',
      name: 'Axle_Center',
      blenderCoords: `(0.000, +${f3(p.axleDist)}, ${f3(d.wheelRadius)})`,
      threePos: new THREE.Vector3(0, d.wheelRadius, d.axleZ),
      desc: `Situado a ${f3(p.axleDist)} m detrás de la rótula (voladizo trasero = ${f3(d.rearOverhang)} m).`,
      color: COLOR_NODE,
    },
    {
      id: 'wheel-l',
      name: 'Wheel_L',
      blenderCoords: `(-${f3(d.halfTrack)}, +${f3(p.axleDist)}, ${f3(d.wheelRadius)})`,
      threePos: new THREE.Vector3(-d.halfTrack, d.wheelRadius, d.axleZ),
      desc: `Objeto separado con origen en su centro. Radio ${f3(d.wheelRadius)} m (Ø ${f3(p.wheelDiameter)} m), ancho ${f3(p.wheelWidth)} m.`,
      color: COLOR_NODE,
    },
    {
      id: 'wheel-r',
      name: 'Wheel_R',
      blenderCoords: `(+${f3(d.halfTrack)}, +${f3(p.axleDist)}, ${f3(d.wheelRadius)})`,
      threePos: new THREE.Vector3(+d.halfTrack, d.wheelRadius, d.axleZ),
      desc: `Objeto separado con origen en su centro. Vía total ${f3(p.trackWidth)} m.`,
      color: COLOR_NODE,
    },
    {
      id: 'cg',
      name: 'CG_Marker',
      blenderCoords: `(0.000, +${f3(p.axleDist - p.cgOffset)}, ${f3(p.cgHeight)})`,
      threePos: new THREE.Vector3(0, p.cgHeight, d.cgZ),
      desc: `Centro de gravedad: ${f3(p.cgOffset)} m delante del eje y ${f3(p.cgHeight)} m de altura sobre el asfalto.`,
      color: COLOR_ESTIMATED,
    },
  ];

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

// ============================================================
// X-Ray & Active Model Display
// ============================================================
function makeXRayMat(mat) {
  const m = mat.clone();
  m.transparent = true;
  m.opacity = 0.22;
  m.depthWrite = false;
  return m;
}

function applyXRay(enabled) {
  parametricBodyMeshes.forEach((mesh) => {
    mesh.material = enabled ? makeXRayMat(parametricOriginalMats.get(mesh)) : parametricOriginalMats.get(mesh);
    mesh.castShadow = !enabled;
  });

  Object.values(glbCache).forEach((entry) => {
    entry.bodyMeshes.forEach((mesh) => {
      const orig = entry.origMats.get(mesh);
      mesh.material = enabled ? (Array.isArray(orig) ? orig.map(makeXRayMat) : makeXRayMat(orig)) : orig;
      mesh.castShadow = !enabled;
    });
  });
}

function rebuildParametricMesh() {
  clampParams(customParams);
  if (parametricRoot) {
    modelHost.remove(parametricRoot);
    disposeObject3D(parametricRoot);
    parametricRoot = null;
  }
  parametricOriginalMats.clear();

  const built = buildParametricCaravan(customParams, customBaseKey);
  parametricRoot = built.root;
  parametricBodyMeshes = built.bodyMeshes;
  parametricBodyMeshes.forEach((m) => parametricOriginalMats.set(m, m.material));
  parametricRoot.visible = currentMode === 'custom';
  modelHost.add(parametricRoot);
}

function syncVisibility() {
  Object.entries(glbCache).forEach(([key, entry]) => {
    entry.scene.visible = currentMode === key;
  });
  if (parametricRoot) {
    // Also show parametric as fallback if an original GLB failed to load
    const glbLoaded = currentMode !== 'custom' && !!glbCache[currentMode];
    parametricRoot.visible = currentMode === 'custom' || !glbLoaded;
  }
}

function refreshSceneAndUI(recenterCamera = false) {
  const spec = getActiveSpec();

  if (currentMode === 'custom') {
    rebuildParametricMesh();
  } else if (!glbCache[currentMode]) {
    // Fallback parametric mesh if GLB unavailable
    customParams = { ...spec };
    rebuildParametricMesh();
  }

  syncVisibility();
  applyXRay(chkXray.checked);
  rebuildDimensionsAndNodes(spec);
  renderDimList();
  renderNodesList();
  updateHeaderAndDerived(spec);

  if (recenterCamera) {
    const iso = getCameraView('iso');
    animateCameraTo(iso.pos, iso.target);
  }
}

// ============================================================
// Mode Switching (Hobby Original | Adria Original | Personalizar)
// ============================================================
async function setMode(mode, baseForCustom = null) {
  currentMode = mode;

  // Update tabs & HUD pills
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

  if (mode === 'hobby' || mode === 'adria') {
    paneViewer.classList.add('active');
    paneCustom.classList.remove('active');

    const item = CATALOG[mode];
    sidebarHeadingEl.textContent = `Ficha Técnica · ${item.shortTitle}`;
    bannerTitleEl.textContent = `${item.title} (Original)`;
    bannerDescEl.innerHTML = `${item.desc} (<code>${item.fileName}</code>)`;

    await loadCatalogGlb(mode);
    refreshSceneAndUI(true);
  } else {
    paneViewer.classList.remove('active');
    paneCustom.classList.add('active');
    sidebarHeadingEl.textContent = 'Editor · Personalizar y Exportar';

    if (baseForCustom) {
      await loadCustomBase(baseForCustom);
    } else {
      refreshSceneAndUI(true);
    }
  }
}

async function loadCustomBase(baseKey) {
  customBaseKey = baseKey;
  // Ensure we have extracted exact GLB specs for that base if available
  await loadCatalogGlb(baseKey);
  const base = CATALOG[baseKey];
  customParams = {
    ...base.spec,
    name: `${base.title} (A medida)`,
  };
  customNameInput.value = customParams.name;
  updatePresetButtons();
  syncParamInputs();
  refreshSceneAndUI(true);
}

// ============================================================
// Parametric Controls Definition & Binding
// ============================================================
const PARAM_SCHEMA = {
  body: [
    { key: 'bodyLength', label: 'Largo de caja', min: 2.5, max: 8.0, step: 0.01, unit: 'm' },
    { key: 'width', label: 'Ancho total', min: 1.7, max: 2.6, step: 0.01, unit: 'm' },
    { key: 'roofHeight', label: 'Altura total (techo)', min: 2.0, max: 3.1, step: 0.01, unit: 'm' },
    { key: 'floorHeight', label: 'Altura suelo', min: 0.35, max: 0.85, step: 0.01, unit: 'm' },
    { key: 'frontSlope', label: 'Inclinación frontal', min: 0.0, max: 0.65, step: 0.01, unit: 'm' },
  ],
  hitch: [
    { key: 'drawbarLength', label: 'Largo lanza en V', min: 0.7, max: 1.8, step: 0.01, unit: 'm' },
    { key: 'hitchHeight', label: 'Altura rótula', min: 0.28, max: 0.55, step: 0.005, unit: 'm' },
    { key: 'jackknifeAngle', label: 'Ángulo máx. tijera', min: 55, max: 88, step: 1, unit: '°' },
  ],
  axle: [
    { key: 'axleDist', label: 'Distancia rótula – eje', min: 1.8, max: 7.5, step: 0.01, unit: 'm' },
    { key: 'trackWidth', label: 'Vía entre ruedas', min: 1.2, max: 2.35, step: 0.01, unit: 'm' },
    { key: 'wheelDiameter', label: 'Diámetro de rueda', min: 0.45, max: 0.82, step: 0.005, unit: 'm' },
    { key: 'wheelWidth', label: 'Ancho de neumático', min: 0.135, max: 0.265, step: 0.005, unit: 'm' },
    { key: 'suspensionTravel', label: 'Recorrido suspensión', min: 0.02, max: 0.15, step: 0.005, unit: 'm' },
  ],
  cg: [
    { key: 'cgHeight', label: 'Altura centro gravedad', min: 0.55, max: 1.85, step: 0.01, unit: 'm' },
    { key: 'cgOffset', label: 'CG delante del eje', min: -0.5, max: 0.8, step: 0.01, unit: 'm' },
  ],
};

const paramInputs = {};

function buildParamUI() {
  Object.entries(PARAM_SCHEMA).forEach(([groupKey, items]) => {
    const container = document.getElementById(`params-${groupKey}`);
    container.innerHTML = '';

    items.forEach((item) => {
      const wrap = document.createElement('div');
      wrap.className = 'param-item';

      const decimals = item.step < 0.01 ? 3 : item.step < 1 ? 2 : 0;
      const val = customParams[item.key];

      wrap.innerHTML = `
        <div class="param-top">
          <span class="param-label">${item.label}</span>
          <span class="param-input-wrap">
            <input type="number" class="param-num" min="${item.min}" max="${item.max}" step="${item.step}" value="${val.toFixed(decimals)}" />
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
      container.appendChild(wrap);
    });
  });
}

function syncParamInputs() {
  Object.entries(paramInputs).forEach(([key, ctrl]) => {
    const v = customParams[key];
    ctrl.range.value = v;
    if (document.activeElement !== ctrl.num) {
      ctrl.num.value = v.toFixed(ctrl.decimals);
    }
  });
}

function updatePresetButtons() {
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.base === customBaseKey);
  });
}

function updateHeaderAndDerived(spec) {
  const d = getDerived(spec);
  modelTitleEl.textContent = spec.name;

  const badgeText =
    currentMode === 'custom'
      ? `Personalizada (base ${CATALOG[customBaseKey].shortTitle})`
      : `Modelo .glb original`;

  modelSubtitleEl.textContent = `${badgeText} · ${Math.round(d.totalLength * 1000).toLocaleString('es-ES')} × ${Math.round(spec.width * 1000).toLocaleString('es-ES')} × ${Math.round(spec.roofHeight * 1000).toLocaleString('es-ES')} mm`;

  if (currentMode === 'custom') {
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
        <div class="derived-val">${fmtLength(spec.roofHeight - spec.floorHeight - 0.12)}</div>
      </div>
      <div class="derived-card">
        <div class="derived-label">Radio rueda</div>
        <div class="derived-val">${fmtLength(d.wheelRadius)}</div>
      </div>
    `;
  }
}

// ============================================================
// Export New Caravan as .GLB (Godot 4) & .JSON
// ============================================================
document.getElementById('btn-export-glb').addEventListener('click', async () => {
  if (!parametricRoot) rebuildParametricMesh();
  exportStatus.textContent = 'Generando archivo .glb…';

  const wasXray = chkXray.checked;
  if (wasXray) applyXRay(false);

  try {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const exporter = new GLTFExporter();
    exporter.parse(
      parametricRoot,
      (result) => {
        if (wasXray) applyXRay(true);
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        const slug = (customParams.name || 'caravana_medida')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '');
        const fname = `${slug || 'caravana_medida'}.glb`;
        triggerDownload(blob, fname);
        exportStatus.textContent = `Guardado ${fname} con todos los nodos Godot 4.`;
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
  const d = getDerived(customParams);
  const payload = {
    name: customParams.name,
    base: CATALOG[customBaseKey].title,
    parameters_m: { ...customParams },
    derived_m: {
      totalLength: round3(d.totalLength),
      rearOverhang: round3(d.rearOverhang),
      wheelRadius: round3(d.wheelRadius),
    },
    godot_nodes_glTF: {
      Hitch_Pivot: [0, customParams.hitchHeight, 0],
      Axle_Center: [0, round3(d.wheelRadius), round3(d.axleZ)],
      Wheel_L: [round3(-d.halfTrack), round3(d.wheelRadius), round3(d.axleZ)],
      Wheel_R: [round3(+d.halfTrack), round3(d.wheelRadius), round3(d.axleZ)],
      CG_Marker: [0, customParams.cgHeight, round3(d.cgZ)],
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, 'caravana_parametros.json');
  exportStatus.textContent = 'Descargado caravana_parametros.json.';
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
  const spec = getActiveSpec();
  const d = getDerived(spec);
  const midZ = -d.totalLength / 2;
  const scale = Math.max(0.75, d.totalLength / 6.64);

  const views = {
    iso: {
      pos: new THREE.Vector3(6.2 * scale, 3.2 * scale, 3.0),
      target: new THREE.Vector3(0, 1.25, midZ),
    },
    side: {
      pos: new THREE.Vector3(10.5 * scale, 1.55, midZ),
      target: new THREE.Vector3(0, 1.35, midZ),
    },
    top: {
      pos: new THREE.Vector3(0.01, 11.2 * scale, midZ),
      target: new THREE.Vector3(0, 0.2, midZ),
    },
    front: {
      pos: new THREE.Vector3(0, 1.75, 4.8),
      target: new THREE.Vector3(0, 1.2, -spec.drawbarLength - 1.0),
    },
    rear: {
      pos: new THREE.Vector3(0, 1.85, -d.totalLength - 4.6),
      target: new THREE.Vector3(0, 1.2, -d.totalLength + 1.0),
    },
    axle: {
      pos: new THREE.Vector3(3.6, 1.35, d.axleZ + 1.3),
      target: new THREE.Vector3(0, 0.72, d.axleZ),
    },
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
// Render Lists & Event Wiring
// ============================================================
function renderDimList() {
  dimListEl.innerHTML = '';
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
    dimListEl.appendChild(row);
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
      const offset = n.id === 'body' ? new THREE.Vector3(6.0, 2.1, 2.6) : new THREE.Vector3(2.4, 1.1, 1.8);
      animateCameraTo(n.threePos.clone().add(offset), n.threePos);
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

// Mode switcher buttons (sidebar tabs + HUD pills)
document.querySelectorAll('.tab-btn, .mode-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetMode = btn.dataset.mode;
    if (targetMode === currentMode) return;
    setMode(targetMode);
  });
});

// "Personalizar esta caravana →" button inside Hobby/Adria viewer
document.getElementById('btn-customize-from-current').addEventListener('click', () => {
  const baseKey = currentMode === 'adria' ? 'adria' : 'hobby';
  setMode('custom', baseKey);
});

// Base model selector inside Personalizar tab
document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    loadCustomBase(btn.dataset.base);
  });
});

customNameInput.addEventListener('input', () => {
  customParams.name = customNameInput.value.trim() || 'Caravana a medida';
  updateHeaderAndDerived(customParams);
});

// Layer Toggles
chkOfficial.addEventListener('change', () => { officialGroup.visible = chkOfficial.checked; });
chkEstimated.addEventListener('change', () => { estimatedGroup.visible = chkEstimated.checked; });
chkNodes.addEventListener('change', () => { nodesGroup.visible = chkNodes.checked; });
chkJackknife.addEventListener('change', () => { jackknifeGroup.visible = chkJackknife.checked; });
chkXray.addEventListener('change', () => { applyXRay(chkXray.checked); });
chkGrid.addEventListener('change', () => { gridGroup.visible = chkGrid.checked; });
unitSelect.addEventListener('change', () => {
  unitMode = unitSelect.value;
  dimensionRecords.forEach((d) => { d.labelEl.textContent = d.formatFn(); });
  renderDimList();
  updateHeaderAndDerived(getActiveSpec());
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

// Sidebar collapse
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
buildParamUI();
setMode('hobby').catch((err) => {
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
