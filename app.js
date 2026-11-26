import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// ============================================================
// Technical Specification (Blender -> glTF +Y Up / Three.js)
// Blender (X, Y, Z) maps to Three.js (X, Z, -Y)
// Origin (0, 0, 0) = ground directly under hitch ball (rótula)
// ============================================================
const SPEC = {
  totalLength: 6.640,
  bodyLength: 5.464,
  drawbarLength: 1.176,
  width: 2.300,
  halfWidth: 1.150,
  floorHeight: 0.580,
  roofHeight: 2.631,
  hitchHeight: 0.390,
  axleZ: -4.080,
  rearOverhang: 2.560,
  wheelRadius: 0.315,
  wheelWidth: 0.195,
  trackWidth: 1.850,
  halfTrack: 0.925,
  cgZ: -3.800,
  cgY: 1.100,
  cgOffsetFromAxle: 0.280,
  jockeyZ: -0.450,
  suspensionTravel: 0.060,
};

// ============================================================
// Scene, Camera, Renderers
// ============================================================
const viewport = document.getElementById('viewport');
const loadingOverlay = document.getElementById('loading-overlay');

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x111317, 18, 45);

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
controls.maxDistance = 24;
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
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 30;
keyLight.shadow.camera.left = -9;
keyLight.shadow.camera.right = 9;
keyLight.shadow.camera.top = 9;
keyLight.shadow.camera.bottom = -9;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x8bb6ff, 0.65);
fillLight.position.set(-8, 6, -9);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffcb8c, 0.45);
rimLight.position.set(0, 4, -12);
scene.add(rimLight);

// Ground shadow catcher
const groundGeo = new THREE.PlaneGeometry(60, 60);
const groundMat = new THREE.ShadowMaterial({ opacity: 0.42 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Metric Grid (1m major, 0.5m minor)
const gridGroup = new THREE.Group();
const gridMain = new THREE.GridHelper(20, 20, 0x3b4252, 0x232833);
gridMain.position.set(0, 0.001, -3.5);
gridGroup.add(gridMain);
scene.add(gridGroup);

// ============================================================
// Layer Groups
// ============================================================
const officialGroup = new THREE.Group();
const estimatedGroup = new THREE.Group();
const nodesGroup = new THREE.Group();
const jackknifeGroup = new THREE.Group();

scene.add(officialGroup, estimatedGroup, nodesGroup, jackknifeGroup);

let unitMode = 'mm'; // 'mm' | 'm'
const dimensionRecords = []; // { id, name, type, valueM, formatFn, labelEl, group, focusTarget, focusPos }
const nodeRecords = [];      // { id, name, blenderCoords, desc, labelEl, markerMesh, pos }
let activeHighlightId = null;

// ============================================================
// Helpers for 3D Dimension Lines & Labels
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
    ? new THREE.LineDashedMaterial({
        color,
        dashSize: 0.12,
        gapSize: 0.07,
        transparent: true,
        opacity,
      })
    : new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
      });
  const line = new THREE.Line(geo, mat);
  if (dashed) line.computeLineDistances();
  return line;
}

function createArrowCone(pos, dir, color) {
  const geo = new THREE.ConeGeometry(0.032, 0.11, 10);
  const mat = new THREE.MeshBasicMaterial({ color });
  const cone = new THREE.Mesh(geo, mat);
  cone.position.copy(pos);
  const up = new THREE.Vector3(0, 1, 0);
  cone.quaternion.setFromUnitVectors(up, dir.clone().normalize());
  return cone;
}

function addDimension({
  id,
  name,
  type = 'official', // 'official' | 'estimated'
  p1,
  p2,
  ext1 = null,
  ext2 = null,
  labelPos = null,
  formatFn,
  focusPos,
  focusTarget,
}) {
  const isEst = type === 'estimated';
  const color = isEst ? COLOR_ESTIMATED : COLOR_OFFICIAL;
  const parent = isEst ? estimatedGroup : officialGroup;

  const itemGroup = new THREE.Group();

  // Main dimension line
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const unitDir = dir.clone().normalize();

  // Shorten line slightly so arrow tips sit cleanly at p1 and p2
  const inset = Math.min(0.055, len * 0.25);
  const lineStart = p1.clone().addScaledVector(unitDir, inset);
  const lineEnd = p2.clone().addScaledVector(unitDir, -inset);
  itemGroup.add(createLine(lineStart, lineEnd, color, isEst, 0.95));

  // Arrowheads at both ends
  if (len > 0.16) {
    itemGroup.add(createArrowCone(p1.clone().addScaledVector(unitDir, 0.055), unitDir.clone().negate(), color));
    itemGroup.add(createArrowCone(p2.clone().addScaledVector(unitDir, -0.055), unitDir, color));
  } else {
    // Small tick dots for very short dimensions (like 60mm suspension)
    const dotGeo = new THREE.SphereGeometry(0.02, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color });
    const d1 = new THREE.Mesh(dotGeo, dotMat);
    d1.position.copy(p1);
    const d2 = new THREE.Mesh(dotGeo, dotMat);
    d2.position.copy(p2);
    itemGroup.add(d1, d2);
  }

  // Extension lines
  if (ext1) {
    itemGroup.add(createLine(ext1, p1, color, true, 0.42));
  }
  if (ext2) {
    itemGroup.add(createLine(ext2, p2, color, true, 0.42));
  }

  // Floating CSS2D Label
  const el = document.createElement('div');
  el.className = `dim-label ${type}`;
  el.textContent = formatFn();
  const labelObj = new CSS2DObject(el);
  labelObj.position.copy(
    labelPos || new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5)
  );
  itemGroup.add(labelObj);

  parent.add(itemGroup);

  dimensionRecords.push({
    id,
    name,
    type,
    formatFn,
    labelEl: el,
    group: itemGroup,
    focusPos,
    focusTarget,
  });
}

// ============================================================
// Build All 3D Dimensions (matching blueprint & Blender table)
// ============================================================
function buildDimensions() {
  const X_SIDE = SPEC.halfWidth + 0.35; // +1.50m (right side of caravan for clean visibility)

  // 1. Largo total con lanza: 6.640 mm
  addDimension({
    id: 'total-length',
    name: 'Largo total (con lanza)',
    type: 'official',
    p1: new THREE.Vector3(0, SPEC.roofHeight + 0.58, 0),
    p2: new THREE.Vector3(0, SPEC.roofHeight + 0.58, -SPEC.totalLength),
    ext1: new THREE.Vector3(0, SPEC.hitchHeight, 0),
    ext2: new THREE.Vector3(0, SPEC.roofHeight, -SPEC.totalLength),
    formatFn: () => `${fmtLength(SPEC.totalLength)} (total con lanza)`,
    focusPos: new THREE.Vector3(8.5, 2.2, -3.32),
    focusTarget: new THREE.Vector3(0, 1.5, -3.32),
  });

  // 2. Largo caja (Caravan_Body): 5.464 mm
  addDimension({
    id: 'body-length',
    name: 'Largo caja (Caravan_Body)',
    type: 'official',
    p1: new THREE.Vector3(0, SPEC.roofHeight + 0.26, -SPEC.drawbarLength),
    p2: new THREE.Vector3(0, SPEC.roofHeight + 0.26, -SPEC.totalLength),
    ext1: new THREE.Vector3(0, SPEC.roofHeight, -SPEC.drawbarLength),
    ext2: new THREE.Vector3(0, SPEC.roofHeight, -SPEC.totalLength),
    formatFn: () => `${fmtLength(SPEC.bodyLength)} (caja)`,
    focusPos: new THREE.Vector3(8.0, 2.1, -3.9),
    focusTarget: new THREE.Vector3(0, 1.6, -3.9),
  });

  // 3. Lanza en V (A-Frame): 1.176 mm
  addDimension({
    id: 'drawbar-length',
    name: 'Lanza en V (A-Frame)',
    type: 'official',
    p1: new THREE.Vector3(0.55, SPEC.hitchHeight + 0.32, 0),
    p2: new THREE.Vector3(0.55, SPEC.hitchHeight + 0.32, -SPEC.drawbarLength),
    ext1: new THREE.Vector3(0, SPEC.hitchHeight, 0),
    ext2: new THREE.Vector3(0.55, SPEC.hitchHeight, -SPEC.drawbarLength),
    formatFn: () => `${fmtLength(SPEC.drawbarLength)} (lanza)`,
    focusPos: new THREE.Vector3(2.8, 1.4, 1.2),
    focusTarget: new THREE.Vector3(0, 0.5, -0.6),
  });

  // 4. Altura total (techo): 2.631 mm
  addDimension({
    id: 'total-height',
    name: 'Altura total (techo)',
    type: 'official',
    p1: new THREE.Vector3(0, 0, -SPEC.totalLength - 0.42),
    p2: new THREE.Vector3(0, SPEC.roofHeight, -SPEC.totalLength - 0.42),
    ext1: new THREE.Vector3(0, 0, -SPEC.totalLength),
    ext2: new THREE.Vector3(0, SPEC.roofHeight, -SPEC.totalLength),
    formatFn: () => `${fmtLength(SPEC.roofHeight)} (altura)`,
    focusPos: new THREE.Vector3(5.0, 1.6, -7.8),
    focusTarget: new THREE.Vector3(0, 1.3, -6.5),
  });

  // 5. Altura suelo caja: 580 mm
  addDimension({
    id: 'floor-height',
    name: 'Altura suelo caja',
    type: 'official',
    p1: new THREE.Vector3(X_SIDE, 0, -2.0),
    p2: new THREE.Vector3(X_SIDE, SPEC.floorHeight, -2.0),
    ext1: new THREE.Vector3(SPEC.halfWidth, 0, -2.0),
    ext2: new THREE.Vector3(SPEC.halfWidth, SPEC.floorHeight, -2.0),
    formatFn: () => `${fmtLength(SPEC.floorHeight)} (suelo)`,
    focusPos: new THREE.Vector3(3.8, 0.9, -1.2),
    focusTarget: new THREE.Vector3(1.0, 0.4, -2.0),
  });

  // 6. Ancho total: 2.300 mm
  addDimension({
    id: 'total-width',
    name: 'Ancho total',
    type: 'official',
    p1: new THREE.Vector3(-SPEC.halfWidth, 0.04, -SPEC.totalLength - 0.45),
    p2: new THREE.Vector3(SPEC.halfWidth, 0.04, -SPEC.totalLength - 0.45),
    ext1: new THREE.Vector3(-SPEC.halfWidth, 0.04, -SPEC.totalLength),
    ext2: new THREE.Vector3(SPEC.halfWidth, 0.04, -SPEC.totalLength),
    formatFn: () => `${fmtLength(SPEC.width)} (ancho)`,
    focusPos: new THREE.Vector3(0, 2.6, -10.5),
    focusTarget: new THREE.Vector3(0, 1.1, -6.6),
  });

  // 7. Rueda Ø 630 × 195 mm
  addDimension({
    id: 'wheel-size',
    name: 'Rueda (195/70 R14)',
    type: 'official',
    p1: new THREE.Vector3(SPEC.halfWidth + 0.16, 0, SPEC.axleZ),
    p2: new THREE.Vector3(SPEC.halfWidth + 0.16, SPEC.wheelRadius * 2, SPEC.axleZ),
    ext1: new THREE.Vector3(SPEC.halfTrack, 0, SPEC.axleZ),
    ext2: new THREE.Vector3(SPEC.halfTrack, SPEC.wheelRadius * 2, SPEC.axleZ),
    labelPos: new THREE.Vector3(SPEC.halfWidth + 0.32, SPEC.wheelRadius, SPEC.axleZ + 0.55),
    formatFn: () =>
      unitMode === 'mm'
        ? 'Ø 630 × 195 mm'
        : 'Ø 0,630 × 0,195 m',
    focusPos: new THREE.Vector3(3.4, 0.85, -3.1),
    focusTarget: new THREE.Vector3(0.9, 0.35, SPEC.axleZ),
  });

  // ---- ESTIMATED / REFERENCE DIMENSIONS (AMBER DASHED) ----

  // 8. Rótula - Eje: 4.080 mm
  addDimension({
    id: 'hitch-to-axle',
    name: 'Distancia rótula – eje',
    type: 'estimated',
    p1: new THREE.Vector3(X_SIDE, 0.04, 0),
    p2: new THREE.Vector3(X_SIDE, 0.04, SPEC.axleZ),
    ext1: new THREE.Vector3(0, 0.04, 0),
    ext2: new THREE.Vector3(SPEC.halfTrack, 0.04, SPEC.axleZ),
    formatFn: () => `${fmtLength(Math.abs(SPEC.axleZ), true)} (rótula–eje)`,
    focusPos: new THREE.Vector3(7.2, 2.0, -2.0),
    focusTarget: new THREE.Vector3(0.4, 0.5, -2.04),
  });

  // 9. Voladizo trasero: 2.560 mm
  addDimension({
    id: 'rear-overhang',
    name: 'Voladizo trasero',
    type: 'estimated',
    p1: new THREE.Vector3(X_SIDE, 0.04, SPEC.axleZ),
    p2: new THREE.Vector3(X_SIDE, 0.04, -SPEC.totalLength),
    ext1: new THREE.Vector3(SPEC.halfTrack, 0.04, SPEC.axleZ),
    ext2: new THREE.Vector3(SPEC.halfWidth, 0.04, -SPEC.totalLength),
    formatFn: () => `${fmtLength(SPEC.rearOverhang, true)} (voladizo)`,
    focusPos: new THREE.Vector3(6.0, 1.8, -5.4),
    focusTarget: new THREE.Vector3(0.4, 0.6, -5.36),
  });

  // 10. Vía entre ruedas: 1.850 mm
  addDimension({
    id: 'track-width',
    name: 'Vía (entre centros de rueda)',
    type: 'estimated',
    p1: new THREE.Vector3(-SPEC.halfTrack, 0.06, SPEC.axleZ),
    p2: new THREE.Vector3(SPEC.halfTrack, 0.06, SPEC.axleZ),
    labelPos: new THREE.Vector3(0, 0.14, SPEC.axleZ),
    formatFn: () => `Vía ${fmtLength(SPEC.trackWidth, true)}`,
    focusPos: new THREE.Vector3(0, 6.2, SPEC.axleZ + 0.01),
    focusTarget: new THREE.Vector3(0, 0.3, SPEC.axleZ),
  });

  // 11. Altura rótula: 390 mm (norma 0,35-0,42 m)
  addDimension({
    id: 'hitch-height',
    name: 'Altura rótula (norma 0,35–0,42 m)',
    type: 'estimated',
    p1: new THREE.Vector3(-0.35, 0, 0),
    p2: new THREE.Vector3(-0.35, SPEC.hitchHeight, 0),
    ext1: new THREE.Vector3(0, 0, 0),
    ext2: new THREE.Vector3(0, SPEC.hitchHeight, 0),
    labelPos: new THREE.Vector3(-0.62, SPEC.hitchHeight * 0.65, 0.15),
    formatFn: () => `Rótula ${fmtLength(SPEC.hitchHeight)}`,
    focusPos: new THREE.Vector3(-2.0, 0.85, 1.8),
    focusTarget: new THREE.Vector3(0, 0.35, -0.2),
  });

  // 12. Centro de gravedad altura: 1,10 m
  addDimension({
    id: 'cg-height',
    name: 'Centro de gravedad (altura)',
    type: 'estimated',
    p1: new THREE.Vector3(0, 0, SPEC.cgZ),
    p2: new THREE.Vector3(0, SPEC.cgY, SPEC.cgZ),
    labelPos: new THREE.Vector3(0, SPEC.cgY + 0.18, SPEC.cgZ),
    formatFn: () => `CG altura ${fmtLength(SPEC.cgY, true)}`,
    focusPos: new THREE.Vector3(3.6, 1.5, -3.5),
    focusTarget: new THREE.Vector3(0, 0.9, -3.9),
  });

  // 13. CG adelantado respecto al eje: 0,28 m
  addDimension({
    id: 'cg-offset',
    name: 'CG delante del eje',
    type: 'estimated',
    p1: new THREE.Vector3(0, SPEC.cgY, SPEC.cgZ),
    p2: new THREE.Vector3(0, SPEC.cgY, SPEC.axleZ),
    ext2: new THREE.Vector3(0, SPEC.wheelRadius, SPEC.axleZ),
    labelPos: new THREE.Vector3(0, SPEC.cgY - 0.16, (SPEC.cgZ + SPEC.axleZ) / 2),
    formatFn: () => `${fmtLength(SPEC.cgOffsetFromAxle)} (CG–eje)`,
    focusPos: new THREE.Vector3(3.2, 1.4, -3.95),
    focusTarget: new THREE.Vector3(0, 0.95, -3.95),
  });

  // 14. Suspensión estimada: 60 mm
  addDimension({
    id: 'suspension',
    name: 'Recorrido suspensión (est.)',
    type: 'estimated',
    p1: new THREE.Vector3(-SPEC.halfWidth - 0.14, SPEC.wheelRadius * 2, SPEC.axleZ),
    p2: new THREE.Vector3(-SPEC.halfWidth - 0.14, SPEC.wheelRadius * 2 + SPEC.suspensionTravel, SPEC.axleZ),
    ext1: new THREE.Vector3(-SPEC.halfTrack, SPEC.wheelRadius * 2, SPEC.axleZ),
    ext2: new THREE.Vector3(-SPEC.halfWidth, SPEC.wheelRadius * 2 + SPEC.suspensionTravel, SPEC.axleZ),
    labelPos: new THREE.Vector3(-SPEC.halfWidth - 0.34, SPEC.wheelRadius * 2 + 0.14, SPEC.axleZ),
    formatFn: () => `${fmtLength(SPEC.suspensionTravel)} (suspensión)`,
    focusPos: new THREE.Vector3(-3.3, 0.95, -3.7),
    focusTarget: new THREE.Vector3(-0.95, 0.6, SPEC.axleZ),
  });
}

// ============================================================
// Jackknife Angle Arc (75° - 80° máx. tijera at hitch)
// ============================================================
function buildJackknifeArc() {
  const radius = 0.88;
  const y = 0.03;
  const maxAngleRad = THREE.MathUtils.degToRad(78);

  // Arc curve on ground plane around hitch (0, y, 0) pointing toward -Z
  const pts = [];
  const segs = 48;
  for (let i = 0; i <= segs; i++) {
    const t = -maxAngleRad + (2 * maxAngleRad * i) / segs;
    pts.push(new THREE.Vector3(Math.sin(t) * radius, y, -Math.cos(t) * radius));
  }
  const arcGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const arcMat = new THREE.LineDashedMaterial({
    color: COLOR_ESTIMATED,
    dashSize: 0.09,
    gapSize: 0.05,
    transparent: true,
    opacity: 0.85,
  });
  const arcLine = new THREE.Line(arcGeo, arcMat);
  arcLine.computeLineDistances();
  jackknifeGroup.add(arcLine);

  // Side rays showing limit angle
  const leftEnd = new THREE.Vector3(-Math.sin(maxAngleRad) * radius, y, -Math.cos(maxAngleRad) * radius);
  const rightEnd = new THREE.Vector3(Math.sin(maxAngleRad) * radius, y, -Math.cos(maxAngleRad) * radius);
  const origin = new THREE.Vector3(0, y, 0);
  jackknifeGroup.add(createLine(origin, leftEnd, COLOR_ESTIMATED, true, 0.65));
  jackknifeGroup.add(createLine(origin, rightEnd, COLOR_ESTIMATED, true, 0.65));

  // Label
  const el = document.createElement('div');
  el.className = 'dim-label estimated';
  el.textContent = '75° – 80° (máx. tijera)';
  const lbl = new CSS2DObject(el);
  lbl.position.set(0, y + 0.08, -radius - 0.14);
  jackknifeGroup.add(lbl);
}

// ============================================================
// Blender / Godot 4 Technical Nodes (Empties)
// ============================================================
const TECHNICAL_NODES = [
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
    blenderCoords: '(0.000, 0.000, 0.390)',
    threePos: new THREE.Vector3(0, SPEC.hitchHeight, 0),
    desc: 'Punto exacto donde ancla el HingeJoint3D en Godot 4.',
    color: COLOR_NODE,
  },
  {
    id: 'body',
    name: 'Caravan_Body',
    blenderCoords: 'Y:[+1.176, +6.640] Z:[0.580, 2.631]',
    threePos: new THREE.Vector3(0, 1.60, -3.90),
    desc: 'Ancho 2.300 m, largo 5.464 m, suelo 0.580 m, techo 2.631 m. Frontal inclinado 0.35 m desde Z=1.45 m.',
    color: COLOR_NODE,
    hideMarker: true,
  },
  {
    id: 'axle',
    name: 'Axle_Center',
    blenderCoords: '(0.000, +4.080, 0.315)',
    threePos: new THREE.Vector3(0, SPEC.wheelRadius, SPEC.axleZ),
    desc: 'Situado a 4.080 m detrás de la rótula (voladizo trasero = 2.560 m).',
    color: COLOR_NODE,
  },
  {
    id: 'wheel-l',
    name: 'Wheel_L',
    blenderCoords: '(-0.925, +4.080, 0.315)',
    threePos: new THREE.Vector3(-SPEC.halfTrack, SPEC.wheelRadius, SPEC.axleZ),
    desc: 'Objeto separado con origen en su centro. Radio 0.315 m (Ø 0.630 m), ancho 0.195 m (195/70 R14).',
    color: COLOR_NODE,
  },
  {
    id: 'wheel-r',
    name: 'Wheel_R',
    blenderCoords: '(+0.925, +4.080, 0.315)',
    threePos: new THREE.Vector3(SPEC.halfTrack, SPEC.wheelRadius, SPEC.axleZ),
    desc: 'Objeto separado con origen en su centro. Vía total 1.850 m.',
    color: COLOR_NODE,
  },
  {
    id: 'cg',
    name: 'CG_Marker',
    blenderCoords: '(0.000, +3.800, 1.100)',
    threePos: new THREE.Vector3(0, SPEC.cgY, SPEC.cgZ),
    desc: 'Centro de gravedad: 0.280 m por delante del eje y 1.100 m de altura sobre el asfalto.',
    color: COLOR_ESTIMATED,
  },
];

function buildTechnicalNodes() {
  TECHNICAL_NODES.forEach((n) => {
    let markerMesh = null;
    let labelEl = null;

    if (!n.hideMarker) {
      const grp = new THREE.Group();
      grp.position.copy(n.threePos);

      // Glowing sphere
      const sphGeo = new THREE.SphereGeometry(n.id === 'cg' ? 0.068 : 0.048, 16, 16);
      const sphMat = new THREE.MeshBasicMaterial({
        color: n.color,
        depthTest: false,
        transparent: true,
        opacity: 0.92,
      });
      markerMesh = new THREE.Mesh(sphGeo, sphMat);
      markerMesh.renderOrder = 10;
      grp.add(markerMesh);

      // Ring halo for CG & Origin
      if (n.id === 'cg' || n.id === 'hitch') {
        const ringGeo = new THREE.RingGeometry(0.085, 0.105, 24);
        const ringMat = new THREE.MeshBasicMaterial({
          color: n.color,
          side: THREE.DoubleSide,
          depthTest: false,
          transparent: true,
          opacity: 0.75,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.renderOrder = 10;
        grp.add(ring);
      }

      // Mini axes on origin & hitch
      if (n.id === 'origin') {
        const axes = new THREE.AxesHelper(0.45);
        grp.add(axes);
      }

      // Label
      labelEl = document.createElement('div');
      labelEl.className = 'dim-label node';
      labelEl.textContent = `${n.name} ${n.blenderCoords}`;
      const lbl = new CSS2DObject(labelEl);
      lbl.position.set(0, n.id === 'origin' ? -0.1 : 0.14, 0);
      grp.add(lbl);

      nodesGroup.add(grp);
    }

    nodeRecords.push({
      ...n,
      markerMesh,
      labelEl,
    });
  });
}

// ============================================================
// Load GLB Model (hobby_460_ufe.glb)
// ============================================================
let caravanBodyMeshes = [];
const originalMaterials = new Map();

const loader = new GLTFLoader();
loader.load(
  './hobby_460_ufe.glb',
  (gltf) => {
    const model = gltf.scene;
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        // Track Caravan_Body meshes for X-Ray toggle
        const isBody =
          child.name.toLowerCase().includes('body') ||
          (child.parent && child.parent.name.toLowerCase().includes('body'));
        if (isBody) {
          caravanBodyMeshes.push(child);
          originalMaterials.set(child, child.material);
        }
      }
    });

    scene.add(model);
    loadingOverlay.classList.add('hidden');
  },
  undefined,
  (err) => {
    console.error('Error cargando GLB:', err);
    loadingOverlay.innerHTML = `
      <p style="color:#f7ba74;max-width:340px;text-align:center;line-height:1.5;">
        No se pudo cargar <code>hobby_460_ufe.glb</code>.<br/>
        Asegúrate de abrir la web desde un servidor local (no <code>file://</code>).
      </p>`;
  }
);

function setXRayMode(enabled) {
  caravanBodyMeshes.forEach((mesh) => {
    if (enabled) {
      const orig = originalMaterials.get(mesh);
      const clone = Array.isArray(orig)
        ? orig.map((m) => makeXRayMat(m))
        : makeXRayMat(orig);
      mesh.material = clone;
      mesh.castShadow = false;
    } else {
      mesh.material = originalMaterials.get(mesh);
      mesh.castShadow = true;
    }
  });
}

function makeXRayMat(mat) {
  const m = mat.clone();
  m.transparent = true;
  m.opacity = 0.24;
  m.depthWrite = false;
  return m;
}

// ============================================================
// Camera Presets & Smooth Transition
// ============================================================
const CAMERA_VIEWS = {
  iso: {
    pos: new THREE.Vector3(6.2, 3.3, 3.2),
    target: new THREE.Vector3(0, 1.25, -3.32),
  },
  side: {
    pos: new THREE.Vector3(10.5, 1.6, -3.32),
    target: new THREE.Vector3(0, 1.35, -3.32),
  },
  top: {
    pos: new THREE.Vector3(0.01, 11.2, -3.32),
    target: new THREE.Vector3(0, 0.2, -3.32),
  },
  front: {
    pos: new THREE.Vector3(0, 1.8, 5.2),
    target: new THREE.Vector3(0, 1.25, -2.5),
  },
  rear: {
    pos: new THREE.Vector3(0, 1.9, -11.4),
    target: new THREE.Vector3(0, 1.25, -5.0),
  },
  axle: {
    pos: new THREE.Vector3(3.6, 1.35, -2.7),
    target: new THREE.Vector3(0, 0.72, -3.95),
  },
};

let camAnim = null;

function animateCameraTo(pos, target, duration = 650) {
  camAnim = {
    startPos: camera.position.clone(),
    endPos: pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: target.clone(),
    startTime: performance.now(),
    duration,
  };
}

// Cancel camera transition if user grabs controls
controls.addEventListener('start', () => {
  camAnim = null;
});

// ============================================================
// Build UI Lists & Event Wiring
// ============================================================
buildDimensions();
buildJackknifeArc();
buildTechnicalNodes();

const dimListEl = document.getElementById('dim-list');
const nodesListEl = document.getElementById('nodes-list');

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
      if (d.focusPos && d.focusTarget) {
        animateCameraTo(d.focusPos, d.focusTarget);
      }
      // Make sure its layer is visible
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
      const offset = n.id === 'body'
        ? new THREE.Vector3(6.2, 2.2, 2.8)
        : new THREE.Vector3(2.4, 1.1, 1.8);
      animateCameraTo(n.threePos.clone().add(offset), n.threePos);
    });
    nodesListEl.appendChild(card);
  });
}

function highlightItem(id) {
  activeHighlightId = activeHighlightId === id ? null : id;

  dimensionRecords.forEach((d) => {
    d.labelEl.classList.toggle('highlight', activeHighlightId === d.id);
  });
  nodeRecords.forEach((n) => {
    if (n.labelEl) {
      n.labelEl.classList.toggle('highlight', activeHighlightId === `node-${n.id}`);
    }
  });

  document.querySelectorAll('.dim-row').forEach((el) => {
    el.classList.toggle('active', el.dataset.id === activeHighlightId);
  });
  document.querySelectorAll('.node-card').forEach((el) => {
    el.classList.toggle('active', el.dataset.id === activeHighlightId);
  });
}

function refreshLabels() {
  dimensionRecords.forEach((d) => {
    d.labelEl.textContent = d.formatFn();
  });
  renderDimList();
}

renderDimList();
renderNodesList();

// Checkboxes & Controls
const chkOfficial = document.getElementById('chk-official');
const chkEstimated = document.getElementById('chk-estimated');
const chkNodes = document.getElementById('chk-nodes');
const chkJackknife = document.getElementById('chk-jackknife');
const chkXray = document.getElementById('chk-xray');
const chkGrid = document.getElementById('chk-grid');
const unitSelect = document.getElementById('unit-select');

chkOfficial.addEventListener('change', () => {
  officialGroup.visible = chkOfficial.checked;
});
chkEstimated.addEventListener('change', () => {
  estimatedGroup.visible = chkEstimated.checked;
});
chkNodes.addEventListener('change', () => {
  nodesGroup.visible = chkNodes.checked;
});
chkJackknife.addEventListener('change', () => {
  jackknifeGroup.visible = chkJackknife.checked;
});
chkXray.addEventListener('change', () => {
  setXRayMode(chkXray.checked);
});
chkGrid.addEventListener('change', () => {
  gridGroup.visible = chkGrid.checked;
});
unitSelect.addEventListener('change', () => {
  unitMode = unitSelect.value;
  refreshLabels();
});

// Camera preset buttons
const camButtons = document.querySelectorAll('.cam-btn');
camButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const viewKey = btn.dataset.view;
    const preset = CAMERA_VIEWS[viewKey];
    if (!preset) return;
    camButtons.forEach((b) => b.classList.toggle('active', b === btn));
    animateCameraTo(preset.pos, preset.target);
  });
});

// Sidebar collapse toggle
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
// Render Loop
// ============================================================
function animate(now) {
  requestAnimationFrame(animate);

  if (camAnim) {
    const t = Math.min(1, (now - camAnim.startTime) / camAnim.duration);
    // Smooth cubic ease-out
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
