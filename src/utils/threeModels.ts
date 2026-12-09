import * as THREE from 'three';
import { ShapeModelId } from '../types/catalog';

const thumbnailCache = new Map<string, string>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedLayerTexture: THREE.CanvasTexture | null = null;

function getLayerBumpTexture(): THREE.CanvasTexture {
  if (sharedLayerTexture) return sharedLayerTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let y = 0; y < canvas.height; y++) {
      const wave = Math.sin((y / canvas.height) * Math.PI * 32) * 0.5 + 0.5;
      const shade = Math.round(115 + wave * 35);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, canvas.width, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 14);
  sharedLayerTexture = tex;
  return tex;
}

export function createFilamentMaterial(hex: string, isSilk: boolean): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: isSilk ? 0.28 : 0.62,
    metalness: isSilk ? 0.34 : 0.04,
    bumpMap: getLayerBumpTexture(),
    bumpScale: isSilk ? 0.004 : 0.008,
  });
  return mat;
}

function createRibbedTrayGroup(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  // Stadium / elongated oval base matching bandeja_e067eda8.png
  const rx = 1.9;
  const rz = 0.72;
  const baseShape = new THREE.Shape();
  const baseSteps = 96;
  for (let i = 0; i <= baseSteps; i++) {
    const t = (i / baseSteps) * Math.PI * 2;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * rz;
    if (i === 0) baseShape.moveTo(x, y);
    else baseShape.lineTo(x, y);
  }

  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  baseGeo.rotateX(-Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, material);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Inner subtle lip
  const innerRingSteps = 120;
  const ribCount = 136;
  for (let i = 0; i < ribCount; i++) {
    const t = (i / ribCount) * Math.PI * 2;
    const x = Math.cos(t) * rx;
    const z = Math.sin(t) * rz;
    // Scalloped wave height around the perimeter
    const wave = 0.25 + 0.11 * Math.sin(t * 10);
    const ribGeo = new THREE.CylinderGeometry(0.032, 0.034, wave, 10);
    const rib = new THREE.Mesh(ribGeo, material);
    rib.position.set(x, wave / 2 + 0.02, z);
    rib.castShadow = true;
    rib.receiveShadow = true;
    group.add(rib);

    // Rounded bead cap on each rib
    const capGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const cap = new THREE.Mesh(capGeo, material);
    cap.position.set(x, wave + 0.02, z);
    group.add(cap);
  }

  // Smooth inner scalloped wall connecting ribs
  const wallVerts: number[] = [];
  const wallIndices: number[] = [];
  for (let i = 0; i <= innerRingSteps; i++) {
    const t = (i / innerRingSteps) * Math.PI * 2;
    const xOuter = Math.cos(t) * (rx - 0.015);
    const zOuter = Math.sin(t) * (rz - 0.015);
    const xInner = Math.cos(t) * (rx - 0.075);
    const zInner = Math.sin(t) * (rz - 0.075);
    const h = 0.25 + 0.11 * Math.sin(t * 10) + 0.02;
    wallVerts.push(xOuter, 0.05, zOuter);
    wallVerts.push(xOuter, h, zOuter);
    wallVerts.push(xInner, h, zInner);
    wallVerts.push(xInner, 0.07, zInner);
  }
  for (let i = 0; i < innerRingSteps; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    // Top rim
    wallIndices.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
    // Inner face
    wallIndices.push(a + 2, b + 2, b + 3, a + 2, b + 3, a + 3);
  }
  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallVerts, 3));
  wallGeo.setIndex(wallIndices);
  wallGeo.computeVertexNormals();
  const wallMesh = new THREE.Mesh(wallGeo, material);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  group.add(wallMesh);

  group.position.y = -0.15;
  return group;
}

function createPleatedTreeGroup(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const height = 2.35;
  const radialSegs = 120;
  const heightSegs = 48;
  const coneGeo = new THREE.CylinderGeometry(0.03, 0.92, height, radialSegs, heightSegs, false);
  const pos = coneGeo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    if (r > 0.04) {
      const angle = Math.atan2(z, x);
      const yNorm = (y + height / 2) / height;
      const twist = yNorm * 1.1;
      const pleat = Math.sin((angle + twist) * 20) * 0.08 * (1 - yNorm * 0.65);
      const tierStep = Math.sin(yNorm * Math.PI * 5) * 0.035 * (1 - yNorm * 0.4);
      const scale = (r + pleat + tierStep) / r;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    }
  }
  coneGeo.computeVertexNormals();
  const treeMesh = new THREE.Mesh(coneGeo, material);
  treeMesh.castShadow = true;
  treeMesh.receiveShadow = true;
  group.add(treeMesh);

  // Subtle plinth foot
  const footGeo = new THREE.CylinderGeometry(0.45, 0.48, 0.14, 40);
  const foot = new THREE.Mesh(footGeo, material);
  foot.position.y = -height / 2 - 0.05;
  foot.castShadow = true;
  foot.receiveShadow = true;
  group.add(foot);

  group.position.y = 0.04;
  return group;
}

function createFlutedCandleholderGroup(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const radius = 0.72;
  const ribCount = 56;

  // Base disc
  const baseGeo = new THREE.CylinderGeometry(radius, radius * 0.95, 0.14, 48);
  const baseMesh = new THREE.Mesh(baseGeo, material);
  baseMesh.position.y = -0.58;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Inner cup body
  const cupGeo = new THREE.CylinderGeometry(radius * 0.96, radius * 0.92, 1.05, 48, 1, false);
  const cupMesh = new THREE.Mesh(cupGeo, material);
  cupMesh.position.y = -0.05;
  cupMesh.castShadow = true;
  cupMesh.receiveShadow = true;
  group.add(cupMesh);

  // Dark inner candle recess
  const recessGeo = new THREE.CylinderGeometry(radius * 0.74, radius * 0.74, 0.05, 36);
  const recessMat = new THREE.MeshStandardMaterial({ color: '#2b2824', roughness: 0.9 });
  const recess = new THREE.Mesh(recessGeo, recessMat);
  recess.position.y = 0.46;
  group.add(recess);

  // Scalloped vertical ribs matching the tray
  for (let i = 0; i < ribCount; i++) {
    const t = (i / ribCount) * Math.PI * 2;
    const h = 1.12 + Math.sin(t * 7) * 0.14;
    const ribGeo = new THREE.CylinderGeometry(0.044, 0.044, h, 10);
    const rib = new THREE.Mesh(ribGeo, material);
    rib.position.set(Math.cos(t) * radius, -0.64 + h / 2, Math.sin(t) * radius);
    rib.castShadow = true;
    rib.receiveShadow = true;
    group.add(rib);

    const capGeo = new THREE.SphereGeometry(0.044, 8, 8);
    const cap = new THREE.Mesh(capGeo, material);
    cap.position.set(Math.cos(t) * radius, -0.64 + h, Math.sin(t) * radius);
    group.add(cap);
  }

  return group;
}

function createFacetedStarGroup(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const starShape = new THREE.Shape();
  const points = 8;
  const outerR = 1.15;
  const innerR = 0.45;

  for (let i = 0; i <= points * 2; i++) {
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }

  const extrudeGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  extrudeGeo.center();
  const starMesh = new THREE.Mesh(extrudeGeo, material);
  starMesh.position.y = 0.22;
  starMesh.castShadow = true;
  starMesh.receiveShadow = true;
  group.add(starMesh);

  // Tree topper cone mount
  const mountGeo = new THREE.CylinderGeometry(0.11, 0.24, 0.58, 24);
  const mount = new THREE.Mesh(mountGeo, material);
  mount.position.y = -0.95;
  mount.castShadow = true;
  group.add(mount);

  return group;
}

function createMinimalNativityGroup(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  // Outer arch
  const archShape = new THREE.Shape();
  archShape.absarc(0, 0.1, 1.15, 0, Math.PI, false);
  archShape.lineTo(-1.15, -0.85);
  archShape.lineTo(1.15, -0.85);
  archShape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0.1, 0.86, 0, Math.PI, false);
  hole.lineTo(-0.86, -0.85);
  hole.lineTo(0.86, -0.85);
  hole.closePath();
  archShape.holes.push(hole);

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  archGeo.center();
  const archMesh = new THREE.Mesh(archGeo, material);
  archMesh.position.y = 0.12;
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  group.add(archMesh);

  // Base platform
  const baseGeo = new THREE.BoxGeometry(2.45, 0.14, 0.65);
  const baseMesh = new THREE.Mesh(baseGeo, material);
  baseMesh.position.y = -0.92;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Minimalist figures inside arch
  const tallFigGeo = new THREE.CapsuleGeometry(0.16, 0.68, 8, 20);
  const tallFig = new THREE.Mesh(tallFigGeo, material);
  tallFig.position.set(-0.32, -0.35, 0);
  tallFig.castShadow = true;
  group.add(tallFig);

  const midFigGeo = new THREE.CapsuleGeometry(0.14, 0.5, 8, 20);
  const midFig = new THREE.Mesh(midFigGeo, material);
  midFig.position.set(0.28, -0.46, 0.02);
  midFig.castShadow = true;
  group.add(midFig);

  const cradleGeo = new THREE.CapsuleGeometry(0.09, 0.18, 6, 16);
  const cradle = new THREE.Mesh(cradleGeo, material);
  cradle.position.set(0, -0.72, 0.12);
  cradle.rotation.z = Math.PI / 2.2;
  cradle.castShadow = true;
  group.add(cradle);

  return group;
}

function createGeometricOrnamentsGroup(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.075, 16, 48), material);
  ring.castShadow = true;
  group.add(ring);

  // 6 snowflake arms
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const armGroup = new THREE.Group();
    armGroup.rotation.z = angle;

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.72, 0.11), material);
    spine.castShadow = true;
    armGroup.add(spine);

    const branch1 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.42, 0.1), material);
    branch1.position.set(0.15, 0.48, 0);
    branch1.rotation.z = -Math.PI / 4;
    armGroup.add(branch1);

    const branch2 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.42, 0.1), material);
    branch2.position.set(-0.15, 0.48, 0);
    branch2.rotation.z = Math.PI / 4;
    armGroup.add(branch2);

    group.add(armGroup);
  }

  // Top hanging loop
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 12, 24), material);
  loop.position.y = 1.05;
  group.add(loop);

  group.rotation.y = 0.25;
  group.rotation.x = -0.15;
  return group;
}

export function buildShapeGroup(shapeId: ShapeModelId, colorHex: string, isSilk: boolean): THREE.Group {
  const material = createFilamentMaterial(colorHex, isSilk);
  switch (shapeId) {
    case 'ribbed-tray':
      return createRibbedTrayGroup(material);
    case 'pleated-tree':
      return createPleatedTreeGroup(material);
    case 'fluted-candleholder':
      return createFlutedCandleholderGroup(material);
    case 'faceted-star':
      return createFacetedStarGroup(material);
    case 'minimal-nativity':
      return createMinimalNativityGroup(material);
    case 'geometric-ornaments':
    default:
      return createGeometricOrnamentsGroup(material);
  }
}

export function getStudioThumbnail(shapeId: ShapeModelId, colorHex: string, isSilk: boolean): string {
  const key = `${shapeId}:${colorHex}:${isSilk ? 'silk' : 'matte'}`;
  const cached = thumbnailCache.get(key);
  if (cached) return cached;

  try {
    if (!sharedRenderer) {
      sharedRenderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
      });
      sharedRenderer.setSize(720, 540);
      sharedRenderer.setPixelRatio(1);
      sharedRenderer.shadowMap.enabled = true;
      sharedRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      sharedRenderer.toneMappingExposure = 1.08;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EAEAEA');

    const camera = new THREE.PerspectiveCamera(32, 720 / 540, 0.1, 30);
    if (shapeId === 'ribbed-tray') {
      camera.position.set(2.5, 1.55, 3.35);
    } else if (shapeId === 'minimal-nativity') {
      camera.position.set(1.3, 0.75, 4.15);
    } else {
      camera.position.set(1.85, 1.25, 3.85);
    }
    camera.lookAt(0, 0, 0);

    // Studio softbox lighting
    const hemi = new THREE.HemisphereLight('#ffffff', '#d4d0c8', 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffaf2', 1.65);
    keyLight.position.set(3.5, 5.5, 4.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 512;
    keyLight.shadow.mapSize.height = 512;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#e8eef5', 0.65);
    fillLight.position.set(-4.0, 2.5, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffffff', 0.55);
    rimLight.position.set(0, 3.5, -4.5);
    scene.add(rimLight);

    // Ground shadow catcher matching #EAEAEA studio surface
    const floorGeo = new THREE.PlaneGeometry(14, 14);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.14 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = shapeId === 'ribbed-tray' ? -0.17 : shapeId === 'pleated-tree' ? -1.25 : -1.05;
    floor.receiveShadow = true;
    scene.add(floor);

    const model = buildShapeGroup(shapeId, colorHex, isSilk);
    scene.add(model);

    sharedRenderer.render(scene, camera);
    const dataUrl = sharedRenderer.domElement.toDataURL('image/png');
    thumbnailCache.set(key, dataUrl);

    // Dispose geometries/materials for this transient render
    model.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });

    return dataUrl;
  } catch {
    return '';
  }
}
