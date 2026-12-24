import * as THREE from 'three';
import { OrnamentKind } from '../types/christmas';

let candyTextureCache: THREE.CanvasTexture | null = null;

function getCandyStripeTexture(): THREE.CanvasTexture {
  if (candyTextureCache) return candyTextureCache;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff5f5';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#dc2626';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i + 144, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  candyTextureCache = tex;
  return tex;
}

let sharedGoldMat: THREE.MeshPhysicalMaterial | null = null;
let sharedHookGeo: THREE.TorusGeometry | null = null;

function getSharedGoldMat(): THREE.MeshPhysicalMaterial {
  if (!sharedGoldMat) {
    sharedGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 0.6,
    });
  }
  return sharedGoldMat;
}

function getSharedHookGeo(): THREE.TorusGeometry {
  if (!sharedHookGeo) {
    sharedHookGeo = new THREE.TorusGeometry(0.032, 0.008, 8, 18);
  }
  return sharedHookGeo;
}

export function disposeSharedOrnamentCaches(): void {
  sharedGoldMat?.dispose();
  sharedGoldMat = null;
  sharedHookGeo?.dispose();
  sharedHookGeo = null;
  candyTextureCache?.dispose();
  candyTextureCache = null;
  woodTextureCache?.dispose();
  woodTextureCache = null;
}

export function createCompositeOrnament(
  kind: OrnamentKind,
  tintHex?: string,
): THREE.Group {
  const group = new THREE.Group();
  const goldMat = getSharedGoldMat();

  const hookMesh = new THREE.Mesh(getSharedHookGeo(), goldMat);
  hookMesh.position.y = 0.21;
  group.add(hookMesh);

  if (kind === 'bauble') {
    const color = new THREE.Color(tintHex || '#e11d48');
    const sphereGeo = new THREE.SphereGeometry(0.15, 24, 24);
    const sphereMat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.35,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: color.clone().multiplyScalar(0.22),
    });
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    group.add(sphere);

    const capGeo = new THREE.CylinderGeometry(0.035, 0.048, 0.045, 16);
    const cap = new THREE.Mesh(capGeo, goldMat);
    cap.position.y = 0.155;
    group.add(cap);

    const bandGeo = new THREE.TorusGeometry(0.152, 0.009, 8, 32);
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      metalness: 0.85,
      roughness: 0.42,
    });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.rotation.x = Math.PI / 2;
    group.add(band);
  } else if (kind === 'star') {
    const starShape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.17;
    const innerR = 0.072;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    starGeo.center();

    const starColor = new THREE.Color(tintHex || '#fbbf24');
    const starMat = new THREE.MeshPhysicalMaterial({
      color: starColor,
      metalness: 0.88,
      roughness: 0.18,
      emissive: starColor.clone().multiplyScalar(0.35),
      clearcoat: 0.8,
    });
    const starMesh = new THREE.Mesh(starGeo, starMat);
    group.add(starMesh);

    const gemGeo = new THREE.OctahedronGeometry(0.045, 0);
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.1,
      roughness: 0.05,
      emissive: 0xfef08a,
      emissiveIntensity: 0.65,
    });
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.z = 0.025;
    group.add(gem);
  } else if (kind === 'bell') {
    const pts = [
      new THREE.Vector2(0.01, 0.16),
      new THREE.Vector2(0.06, 0.14),
      new THREE.Vector2(0.08, 0.04),
      new THREE.Vector2(0.11, -0.08),
      new THREE.Vector2(0.145, -0.14),
      new THREE.Vector2(0.13, -0.15),
    ];
    const bellGeo = new THREE.LatheGeometry(pts, 24);
    const bellMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(tintHex || '#f59e0b'),
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
    });
    const bell = new THREE.Mesh(bellGeo, bellMat);
    group.add(bell);

    const clapper = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0x92400e,
        metalness: 0.7,
        roughness: 0.45,
      }),
    );
    clapper.position.y = -0.14;
    group.add(clapper);

    const bowMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.62,
      metalness: 0.05,
    });
    const loopL = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 16), bowMat);
    loopL.position.set(-0.038, 0.15, 0.02);
    loopL.rotation.z = 0.4;
    const loopR = loopL.clone();
    loopR.position.x = 0.038;
    loopR.rotation.z = -0.4;
    group.add(loopL, loopR);
  } else if (kind === 'gift') {
    const boxColor = new THREE.Color(tintHex || '#10b981');
    const boxGeo = new THREE.BoxGeometry(0.22, 0.2, 0.22);
    const boxMat = new THREE.MeshStandardMaterial({
      color: boxColor,
      roughness: 0.55,
      metalness: 0.15,
      emissive: boxColor.clone().multiplyScalar(0.18),
    });
    const box = new THREE.Mesh(boxGeo, boxMat);
    group.add(box);

    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef08a,
      metalness: 0.75,
      roughness: 0.22,
      clearcoat: 0.5,
    });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.232, 0.208, 0.042), ribbonMat);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.208, 0.232), ribbonMat);
    group.add(r1, r2);

    const bow1 = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 16), ribbonMat);
    bow1.position.set(-0.04, 0.125, 0);
    bow1.rotation.y = Math.PI / 4;
    const bow2 = bow1.clone();
    bow2.position.x = 0.04;
    bow2.rotation.y = -Math.PI / 4;
    group.add(bow1, bow2);
  } else if (kind === 'candy') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.17, 0),
      new THREE.Vector3(0, 0.06, 0),
      new THREE.Vector3(0.025, 0.145, 0),
      new THREE.Vector3(0.085, 0.155, 0),
      new THREE.Vector3(0.115, 0.1, 0),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.028, 12, false);
    const tubeMat = new THREE.MeshPhysicalMaterial({
      map: getCandyStripeTexture(),
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.9,
      emissive: 0x3f0c0c,
      emissiveIntensity: 0.25,
    });
    const cane = new THREE.Mesh(tubeGeo, tubeMat);
    cane.position.x = -0.04;
    group.add(cane);

    const tie = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.011, 8, 16),
      new THREE.MeshStandardMaterial({
        color: 0x16a34a,
        roughness: 0.65,
        metalness: 0.05,
      }),
    );
    tie.position.set(-0.04, 0.02, 0);
    tie.rotation.x = Math.PI / 2;
    group.add(tie);
  } else if (kind === 'snowflake') {
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(tintHex || '#7dd3fc'),
      metalness: 0.25,
      roughness: 0.1,
      clearcoat: 1.0,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
    });
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.024, 0.018), iceMat);
      arm.rotation.z = (i * Math.PI) / 3;
      group.add(arm);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), goldMat);
    group.add(core);
  }

  return group;
}

/**
 * Builds the Secret Red Gift Box tied with a Golden Bow,
 * placed on the ground right under the Christmas tree pot.
 * Contains the secret New Year letter with a subtle fading shimmer.
 */
export function createSecretGiftBox(): THREE.Group {
  const group = new THREE.Group();
  const shimmerMaterials: THREE.Material[] = [];

  const boxMat = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    roughness: 0.45,
    metalness: 0.15,
    clearcoat: 0.45,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.96,
  });
  shimmerMaterials.push(boxMat);

  const lidMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.38,
    metalness: 0.18,
    clearcoat: 0.55,
    emissive: 0x991b1b,
    emissiveIntensity: 0.38,
    transparent: true,
    opacity: 0.96,
  });
  shimmerMaterials.push(lidMat);

  const goldRibbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    metalness: 0.88,
    roughness: 0.2,
    clearcoat: 0.8,
    emissive: 0xd97706,
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.98,
  });
  shimmerMaterials.push(goldRibbonMat);

  // Main red box base (grounded bottom-center at y=0)
  const baseW = 0.52;
  const baseH = 0.4;
  const baseD = 0.52;
  const base = new THREE.Mesh(new THREE.BoxGeometry(baseW, baseH, baseD), boxMat);
  base.position.y = baseH / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Overhanging red lid
  const lidH = 0.1;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.56, lidH, 0.56), lidMat);
  lid.position.y = baseH + lidH / 2 - 0.01;
  lid.castShadow = true;
  group.add(lid);

  // Vertical crossed gold ribbons wrapping the box
  const ribbonX = new THREE.Mesh(new THREE.BoxGeometry(0.57, baseH + lidH + 0.01, 0.085), goldRibbonMat);
  ribbonX.position.y = (baseH + lidH) / 2;
  const ribbonZ = new THREE.Mesh(new THREE.BoxGeometry(0.085, baseH + lidH + 0.01, 0.57), goldRibbonMat);
  ribbonZ.position.y = (baseH + lidH) / 2;
  group.add(ribbonX, ribbonZ);

  // Sculptural 4-loop gold bow on top of the lid
  const bowY = baseH + lidH + 0.04;
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.024, 10, 22),
      goldRibbonMat,
    );
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    loop.position.set(Math.cos(angle) * 0.085, bowY, Math.sin(angle) * 0.085);
    loop.rotation.y = -angle;
    loop.rotation.x = Math.PI / 3;
    group.add(loop);
  }

  // Center knot
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 16), goldRibbonMat);
  knot.position.y = bowY - 0.01;
  group.add(knot);

  // Subtle golden glow ring under the box so it catches the eye softly ("vừa ẩn vừa hiện")
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  shimmerMaterials.push(auraMat);
  const aura = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.48, 36), auraMat);
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.025;
  group.add(aura);

  group.userData.shimmerMaterials = shimmerMaterials;
  group.userData.auraRing = aura;

  return group;
}

/**
 * Builds the 8-point composite golden topper star for the Christmas tree apex.
 */
export function createTreeTopperStar(): THREE.Group {
  const group = new THREE.Group();

  const starShape = new THREE.Shape();
  const points = 8;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? (i % 4 === 0 ? 0.52 : 0.34) : 0.14;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();

  const geo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();

  const mainMat = new THREE.MeshPhysicalMaterial({
    color: 0xfde047,
    metalness: 0.92,
    roughness: 0.14,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    clearcoat: 1.0,
  });

  const mainStar = new THREE.Mesh(geo, mainMat);
  group.add(mainStar);

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfffbeb,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), coreMat);
  group.add(core);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.88,
    roughness: 0.25,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.014, 8, 48), ringMat);
  group.add(halo);

  group.userData.mainMat = mainMat;
  return group;
}

let woodTextureCache: THREE.CanvasTexture | null = null;

function getWoodenPlankTexture(): THREE.CanvasTexture {
  if (woodTextureCache) return woodTextureCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5c3820';
  ctx.fillRect(0, 0, 256, 128);

  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 128;
    const tone = i % 3 === 0 ? '#472814' : i % 3 === 1 ? '#6e4529' : '#3d2211';
    ctx.strokeStyle = tone;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (i % 2 === 0 ? 4 : -4), 170, y - (i % 2 === 0 ? 3 : -3), 256, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  woodTextureCache = tex;
  return tex;
}

/**
 * Builds a composite wooden park bench (grounded bottom-center at y=0, facing +Z).
 * Built from wooden planks, wrought-iron frame legs, curved armrests, and soft snow dusting.
 */
export function createWoodenBench(): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    map: getWoodenPlankTexture(),
    color: 0xa46b42,
    roughness: 0.78,
    metalness: 0.04,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.36,
    metalness: 0.84,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.92,
    metalness: 0.02,
  });

  const benchWidth = 1.46;
  const seatY = 0.44;
  const legZFront = 0.19;
  const legZBack = -0.19;
  const sideX = 0.58;

  // 1. Cast-iron leg frames & foot pads (left and right)
  for (const sx of [-sideX, sideX]) {
    const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.055, seatY, 0.055), ironMat);
    frontLeg.position.set(sx, seatY / 2, legZFront);
    frontLeg.castShadow = true;
    group.add(frontLeg);

    const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.055, seatY, 0.055), ironMat);
    backLeg.position.set(sx, seatY / 2, legZBack);
    backLeg.castShadow = true;
    group.add(backLeg);

    const sideBrace = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.05, 0.44), ironMat);
    sideBrace.position.set(sx, seatY - 0.03, 0);
    group.add(sideBrace);

    const lowerRail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.035, 0.38), ironMat);
    lowerRail.position.set(sx, 0.14, 0);
    group.add(lowerRail);

    // Backrest angled support strut
    const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.56, 0.048), ironMat);
    backPost.position.set(sx, seatY + 0.25, legZBack - 0.04);
    backPost.rotation.x = -0.18;
    backPost.castShadow = true;
    group.add(backPost);

    // Armrest upright + curved wooden armrest top
    const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.21, 0.042), ironMat);
    armPost.position.set(sx, seatY + 0.105, legZFront - 0.02);
    group.add(armPost);

    const armTop = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.035, 0.44), woodMat);
    armTop.position.set(sx, seatY + 0.21, -0.01);
    armTop.castShadow = true;
    group.add(armTop);
  }

  // 2. Wooden seat planks (4 slats)
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(benchWidth, 0.042, 0.088), woodMat);
    slat.position.set(0, seatY, -0.155 + i * 0.108);
    slat.castShadow = true;
    slat.receiveShadow = true;
    group.add(slat);
  }

  // 3. Wooden backrest planks (3 tilted slats)
  for (let i = 0; i < 3; i++) {
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(benchWidth, 0.1, 0.036), woodMat);
    const h = seatY + 0.16 + i * 0.14;
    const zOffset = legZBack - 0.025 - i * 0.026;
    backSlat.position.set(0, h, zOffset);
    backSlat.rotation.x = -0.18;
    backSlat.castShadow = true;
    backSlat.receiveShadow = true;
    group.add(backSlat);
  }

  // 4. Subtle snow dusting along top backrest & outer edges
  const topSnow = new THREE.Mesh(new THREE.BoxGeometry(benchWidth * 0.92, 0.022, 0.042), snowMat);
  topSnow.position.set(0, seatY + 0.495, legZBack - 0.085);
  topSnow.rotation.x = -0.18;
  group.add(topSnow);

  return group;
}

