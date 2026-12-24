import * as THREE from 'three';

/**
 * Shared perimeter geometry constants so the evergreen hedges, arched welcome
 * gates, crowd particles, and post-letter explosion/collapse particles all
 * respect the exact same spatial boundaries.
 */
export const GARDEN_FENCE = {
  groundRadius: 14.0,
  hedgeRadius: 12.2,
  hedgeDepth: 1.05,
  hedgeHeight: 1.68,
  get hedgeInnerRadius() {
    return this.hedgeRadius - this.hedgeDepth * 0.5; // 11.675
  },
  get hedgeOuterRadius() {
    return this.hedgeRadius + this.hedgeDepth * 0.5; // 12.725
  },
  // Keep standing crowd silhouettes comfortably inside the inner hedge face
  get safeCrowdMaxRadius() {
    return this.hedgeInnerRadius - 1.15; // 10.525
  },
  // 2 symmetrical arch gates facing -Z (behind tree) and +Z (open foreground)
  gateAngles: [-Math.PI / 2, Math.PI / 2] as readonly number[],
  gateHalfOpening: 1.56, // 3.12m clear opening width
  gatePillarOffset: 1.84, // Center of straight left/right wing columns
  gateWingHeight: 2.55, // Straight vertical wing height before arch curves
  get gateGapHalfAngle() {
    return Math.atan2(this.gatePillarOffset + 0.16, this.hedgeRadius);
  },
  benchPos: { x: -7.2, z: -4.4 },
  benchClearanceRadius: 2.05,
} as const;

export interface GardenPerimeterBuildResult {
  group: THREE.Group;
  bulbMaterial: THREE.MeshStandardMaterial;
  lanternGlowMaterial: THREE.MeshStandardMaterial;
  gateLights: THREE.PointLight[];
}

function normalizeAngleDiff(a: number, b: number): number {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

/**
 * Returns true if a 2D point sits inside/on the evergreen hedge ring or too close
 * to either arched gate's straight wing pillars.
 */
export function isPointNearFenceOrGate(x: number, z: number, margin = 0.35): boolean {
  const r = Math.hypot(x, z);
  const angle = Math.atan2(z, x);

  // Near or beyond the curved hedge ring
  if (r >= GARDEN_FENCE.hedgeInnerRadius - margin) {
    return true;
  }

  // Inside the threshold directly adjacent to either arch gate's pillars
  for (let i = 0; i < GARDEN_FENCE.gateAngles.length; i++) {
    const ga = GARDEN_FENCE.gateAngles[i];
    if (normalizeAngleDiff(angle, ga) < GARDEN_FENCE.gateGapHalfAngle + 0.08 && r > GARDEN_FENCE.hedgeInnerRadius - 1.45 - margin) {
      return true;
    }
  }

  return false;
}

/**
 * Ensures a crowd person center `(x, z)` sits safely inside the garden fence,
 * clear of both arch gate entrances/pillars and clear of the wooden bench with
 * the seated watcher. Returns `null` if no safe spot can be found.
 */
export function resolveSafeCrowdCenter(
  radius: number,
  initialAngle: number,
): { x: number; z: number; angle: number } | null {
  const clampedR = Math.min(radius, GARDEN_FENCE.safeCrowdMaxRadius);
  let angle = initialAngle;

  for (let attempt = 0; attempt < 24; attempt++) {
    const cx = Math.cos(angle) * clampedR;
    const cz = Math.sin(angle) * clampedR;

    const nearBench =
      Math.hypot(cx - GARDEN_FENCE.benchPos.x, cz - GARDEN_FENCE.benchPos.z) <
      GARDEN_FENCE.benchClearanceRadius;

    let nearGate = false;
    if (clampedR > GARDEN_FENCE.hedgeInnerRadius - 2.35) {
      for (let i = 0; i < GARDEN_FENCE.gateAngles.length; i++) {
        if (normalizeAngleDiff(angle, GARDEN_FENCE.gateAngles[i]) < GARDEN_FENCE.gateGapHalfAngle + 0.09) {
          nearGate = true;
          break;
        }
      }
    }

    if (!nearBench && !nearGate && !isPointNearFenceOrGate(cx, cz, 0.72)) {
      return { x: cx, z: cz, angle };
    }

    angle += 0.14;
  }

  return null;
}

/**
 * Builds the circular curved hedge fence (with low stone curb, dense evergreen
 * foliage puffs, subtle snow caps, decorative posts, and warm fairy lights) plus
 * 2 composite U-arched welcome gates (straight vertical wings curving into a
 * smooth semicircular arch on top).
 */
export function createGardenPerimeter(): GardenPerimeterBuildResult {
  const group = new THREE.Group();
  const R = GARDEN_FENCE.hedgeRadius;
  const depth = GARDEN_FENCE.hedgeDepth;
  const halfDepth = depth * 0.5;
  const innerR = R - halfDepth;
  const outerR = R + halfDepth;
  const gap = GARDEN_FENCE.gateGapHalfAngle;

  // Two continuous curved hedge arcs spanning the perimeter between the 2 arch gates
  const hedgeArcs: Array<[number, number]> = [
    [-Math.PI / 2 + gap, Math.PI / 2 - gap], // East arc (+X, opposite the bench)
    [Math.PI / 2 + gap, (Math.PI * 3) / 2 - gap], // West arc (-X, behind the bench)
  ];

  // --- Shared PBR materials with distinct roughness / metalness contrast (calm night brightness) ---
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x243044,
    roughness: 0.9,
    metalness: 0.06,
  });

  const stoneCapMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.84,
    metalness: 0.06,
  });

  const hedgeCoreMat = new THREE.MeshStandardMaterial({
    color: 0x0d2e1c,
    roughness: 0.94,
    metalness: 0.02,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.96,
    metalness: 0.02,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x161f2e,
    roughness: 0.44,
    metalness: 0.78,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2922a,
    roughness: 0.36,
    metalness: 0.86,
    clearcoat: 0.22,
  });

  const bulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xe2c792,
    emissive: 0xc8963e,
    emissiveIntensity: 0.42,
    roughness: 0.35,
    metalness: 0.05,
  });

  const lanternGlowMaterial = new THREE.MeshStandardMaterial({
    color: 0xe5c17d,
    emissive: 0xb87420,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.04,
  });

  // --- 1. Curved low stone curb + clean sculpted hedge wall (no round green puffs) ---
  for (const [startA, endA] of hedgeArcs) {
    // Low stone curb grounded flush at y = 0
    const curbShape = new THREE.Shape();
    curbShape.absarc(0, 0, outerR + 0.14, startA, endA, false);
    curbShape.absarc(0, 0, innerR - 0.14, endA, startA, true);
    curbShape.closePath();

    const curbGeo = new THREE.ExtrudeGeometry(curbShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
      curveSegments: 56,
    });
    // Rotate so XY shape lies flat on XZ ground and extrudes upward (+Y)
    curbGeo.rotateX(Math.PI / 2);
    curbGeo.translate(0, 0.26, 0);
    const curbMesh = new THREE.Mesh(curbGeo, curbMat);
    curbMesh.receiveShadow = true;
    group.add(curbMesh);

    // Clean trimmed evergreen hedge wall with smooth beveled top
    const hedgeShape = new THREE.Shape();
    hedgeShape.absarc(0, 0, outerR - 0.04, startA + 0.005, endA - 0.005, false);
    hedgeShape.absarc(0, 0, innerR + 0.04, endA - 0.005, startA + 0.005, true);
    hedgeShape.closePath();

    const hedgeCoreGeo = new THREE.ExtrudeGeometry(hedgeShape, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 3,
      curveSegments: 56,
    });
    hedgeCoreGeo.rotateX(Math.PI / 2);
    hedgeCoreGeo.translate(0, 1.48, 0);
    const hedgeCoreMesh = new THREE.Mesh(hedgeCoreGeo, hedgeCoreMat);
    hedgeCoreMesh.receiveShadow = true;
    group.add(hedgeCoreMesh);
  }

  // --- Collect transforms for snow caps, divider posts & dim warm fairy bulbs ---
  const snowTransforms: { pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3 }[] = [];
  const bulbPositions: THREE.Vector3[] = [];
  const postPositions: Array<{ x: number; z: number; angle: number }> = [];

  for (const [startA, endA] of hedgeArcs) {
    const arcLen = (endA - startA) * R;
    const steps = Math.max(24, Math.round(arcLen / 0.62));

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = startA + (endA - startA) * t;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);

      // Soft snow caps resting flush along the trimmed hedge top (top sits at y ≈ 1.60)
      if (i % 2 === 0 || i === steps) {
        snowTransforms.push({
          pos: new THREE.Vector3(cosA * R, 1.61, sinA * R),
          rot: new THREE.Euler(0, -a, 0),
          scale: new THREE.Vector3(0.48 + (i % 3) * 0.06, 0.075, 0.54),
        });
      }

      // Soft warm fairy light festoon facing inward along the hedge
      const rBulb = innerR - 0.11;
      const festoonY = 1.06 + Math.sin(t * Math.PI * 16) * 0.2;
      if (i % 2 === 0) {
        bulbPositions.push(new THREE.Vector3(cosA * rBulb, festoonY, sinA * rBulb));
      }
    }

    // Periodic wrought-iron divider posts along the hedge perimeter
    const postCount = 5;
    for (let p = 1; p < postCount; p++) {
      const a = startA + ((endA - startA) * p) / postCount;
      postPositions.push({
        x: Math.cos(a) * R,
        z: Math.sin(a) * R,
        angle: a,
      });
    }
  }

  // Build fence divider posts with brass finial caps
  const postShaftGeo = new THREE.BoxGeometry(0.16, 1.88, 0.16);
  const postCapGeo = new THREE.BoxGeometry(0.24, 0.07, 0.24);
  const postFinialGeo = new THREE.SphereGeometry(0.064, 10, 10);
  for (const pp of postPositions) {
    const postGroup = new THREE.Group();
    postGroup.position.set(pp.x, 0, pp.z);
    postGroup.rotation.y = -pp.angle;

    const shaft = new THREE.Mesh(postShaftGeo, ironMat);
    shaft.position.y = 0.94;
    const cap = new THREE.Mesh(postCapGeo, stoneCapMat);
    cap.position.y = 1.9;
    const finial = new THREE.Mesh(postFinialGeo, brassMat);
    finial.position.y = 1.99;

    postGroup.add(shaft, cap, finial);
    group.add(postGroup);
  }

  // --- 2. Build the 2 Composite U-Arch Welcome Gates ---
  // Straight vertical left & right wings curving smoothly into a semicircular top arch!
  const gateLights: THREE.PointLight[] = [];
  const halfSpan = GARDEN_FENCE.gatePillarOffset; // 1.84m from center -> total width 3.68m
  const wingH = GARDEN_FENCE.gateWingHeight; // 2.55m straight wings
  const archRadius = halfSpan; // Semicircle center at (0, 2.55, 0), apex at y = 4.39m

  // Reusable geometries shared across both arch gates
  const plinthBaseGeo = new THREE.BoxGeometry(0.68, 0.26, 0.72);
  const plinthStepGeo = new THREE.BoxGeometry(0.58, 0.14, 0.62);
  const pillarGeo = new THREE.BoxGeometry(0.42, wingH - 0.34, 0.46);
  const collarGeo = new THREE.BoxGeometry(0.5, 0.08, 0.54);
  const imposterCapGeo = new THREE.BoxGeometry(0.56, 0.12, 0.6);

  // Smooth U-arch path points (straight left wing -> semicircle arch -> straight right wing)
  const buildArchCurve = (rOffset: number, zOffset: number): THREE.CurvePath<THREE.Vector3> => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    const r = archRadius + rOffset;
    const leftX = -r;
    const rightX = r;

    // Left straight vertical segment
    path.add(
      new THREE.LineCurve3(
        new THREE.Vector3(leftX, 0.28, zOffset),
        new THREE.Vector3(leftX, wingH, zOffset),
      ),
    );
    // Semicircular top arch (sample via CatmullRomCurve3 for smooth 3D tube)
    const arcPts: THREE.Vector3[] = [];
    const arcSegs = 28;
    for (let i = 0; i <= arcSegs; i++) {
      const theta = Math.PI - (i / arcSegs) * Math.PI; // PI (left) -> 0 (right)
      arcPts.push(
        new THREE.Vector3(
          Math.cos(theta) * r,
          wingH + Math.sin(theta) * r,
          zOffset,
        ),
      );
    }
    path.add(new THREE.CatmullRomCurve3(arcPts));
    // Right straight vertical segment
    path.add(
      new THREE.LineCurve3(
        new THREE.Vector3(rightX, wingH, zOffset),
        new THREE.Vector3(rightX, 0.28, zOffset),
      ),
    );
    return path;
  };

  const innerArchTubeGeo = new THREE.TubeGeometry(buildArchCurve(-0.22, 0), 56, 0.048, 8, false);
  const outerArchTubeGeo = new THREE.TubeGeometry(buildArchCurve(0.22, 0), 56, 0.048, 8, false);
  const frontRailGeo = new THREE.TubeGeometry(buildArchCurve(0, 0.24), 56, 0.036, 8, false);
  const backRailGeo = new THREE.TubeGeometry(buildArchCurve(0, -0.24), 56, 0.036, 8, false);
  const rungGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.46, 6);

  // Keystone star finial at apex of each arch
  const keystoneStarShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 0.26 : 0.11;
    const ang = (i * Math.PI) / 5 + Math.PI / 2;
    const sx = Math.cos(ang) * rad;
    const sy = Math.sin(ang) * rad;
    if (i === 0) keystoneStarShape.moveTo(sx, sy);
    else keystoneStarShape.lineTo(sx, sy);
  }
  keystoneStarShape.closePath();
  const keystoneStarGeo = new THREE.ExtrudeGeometry(keystoneStarShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  keystoneStarGeo.center();

  const lanternFrameGeo = new THREE.BoxGeometry(0.18, 0.24, 0.18);
  const lanternRoofGeo = new THREE.ConeGeometry(0.15, 0.11, 4);
  const lanternCoreGeo = new THREE.BoxGeometry(0.11, 0.16, 0.11);
  const lanternArmGeo = new THREE.BoxGeometry(0.28, 0.04, 0.04);

  // Smooth intertwining climbing vines matching the exact hedge material (no round balls)
  const buildSpiralVine = (
    phase: number,
    turns: number,
    direction: number,
    tubeRadius: number,
  ): { geometry: THREE.TubeGeometry; samples: Array<{ pos: THREE.Vector3; normal: THREE.Vector3; tangent: THREE.Vector3 }> } => {
    const legH = wingH - 0.36;
    const arcLen = Math.PI * archRadius;
    const totalLen = legH * 2 + arcLen;
    const steps = 150;
    const pts: THREE.Vector3[] = [];
    const normals: THREE.Vector3[] = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const s = t * totalLen;

      let cx = 0;
      let cy = 0;
      let nx = 0;
      let ny = 0;

      if (s <= legH) {
        // Left straight vertical wing climbing upward
        cx = -archRadius;
        cy = 0.36 + s;
        nx = -1;
        ny = 0;
      } else if (s <= legH + arcLen) {
        // Semicircular arch curving smoothly over the top
        const u = (s - legH) / arcLen;
        const theta = Math.PI - u * Math.PI;
        cx = Math.cos(theta) * archRadius;
        cy = wingH + Math.sin(theta) * archRadius;
        nx = Math.cos(theta);
        ny = Math.sin(theta);
      } else {
        // Right straight vertical wing descending cleanly to plinth
        const u = s - legH - arcLen;
        cx = archRadius;
        cy = wingH - u;
        nx = 1;
        ny = 0;
      }

      const twist = direction * t * turns * Math.PI * 2 + phase;
      const radOffset = Math.cos(twist) * 0.275;
      const zOffset = Math.sin(twist) * 0.295;

      pts.push(new THREE.Vector3(cx + nx * radOffset, cy + ny * radOffset, zOffset));
      normals.push(
        new THREE.Vector3(nx * Math.cos(twist), ny * Math.cos(twist), Math.sin(twist)).normalize(),
      );
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const geometry = new THREE.TubeGeometry(curve, 140, tubeRadius, 7, false);

    // Sample leaf anchor frames along the vine curve
    const samples: Array<{ pos: THREE.Vector3; normal: THREE.Vector3; tangent: THREE.Vector3 }> = [];
    const leafStep = 3;
    for (let i = 2; i < pts.length - 2; i += leafStep) {
      const tangent = pts[i + 1].clone().sub(pts[i - 1]).normalize();
      samples.push({
        pos: pts[i].clone(),
        normal: normals[i].clone(),
        tangent,
      });
    }

    return { geometry, samples };
  };

  const primaryVine = buildSpiralVine(0, 7.2, 1, 0.048);
  const secondaryVine = buildSpiralVine(Math.PI, 6.2, -1, 0.033);

  // Flat pointed ivy leaf blade geometry (same smooth matte evergreen tone as hedge wall)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.068, 0.055, 0.045, 0.13);
  leafShape.quadraticCurveTo(0.015, 0.175, 0, 0.2);
  leafShape.quadraticCurveTo(-0.015, 0.175, -0.045, 0.13);
  leafShape.quadraticCurveTo(-0.068, 0.055, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 6,
  });

  const leafMatrices: THREE.Matrix4[] = [];
  const leafDummy = new THREE.Object3D();
  const leafQuat = new THREE.Quaternion();
  const leafBasisMat = new THREE.Matrix4();
  const leafSideVec = new THREE.Vector3();
  const leafWorldPos = new THREE.Vector3();
  const leafWorldNormal = new THREE.Vector3();
  const leafWorldTangent = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();

  const tmpPos = new THREE.Vector3();

  for (const gateAngle of GARDEN_FENCE.gateAngles) {
    const gateGroup = new THREE.Group();
    const gx = Math.cos(gateAngle) * R;
    const gz = Math.sin(gateAngle) * R;
    gateGroup.position.set(gx, 0, gz);
    // Orient gate tangentially along the circle, facing inward toward (0,0,0)
    gateGroup.lookAt(0, 0, 0);

    // Left & right straight vertical pillars + stepped stone plinths + carriage lanterns
    for (const side of [-1, 1]) {
      const px = side * halfSpan;

      const plinthBase = new THREE.Mesh(plinthBaseGeo, curbMat);
      plinthBase.position.set(px, 0.13, 0);
      gateGroup.add(plinthBase);

      const plinthStep = new THREE.Mesh(plinthStepGeo, stoneCapMat);
      plinthStep.position.set(px, 0.33, 0);
      gateGroup.add(plinthStep);

      const pillar = new THREE.Mesh(pillarGeo, ironMat);
      pillar.position.set(px, 0.4 + (wingH - 0.34) * 0.5, 0);
      gateGroup.add(pillar);

      const lowerCollar = new THREE.Mesh(collarGeo, brassMat);
      lowerCollar.position.set(px, 0.92, 0);
      gateGroup.add(lowerCollar);

      const upperCollar = new THREE.Mesh(collarGeo, brassMat);
      upperCollar.position.set(px, 2.02, 0);
      gateGroup.add(upperCollar);

      const imposterCap = new THREE.Mesh(imposterCapGeo, stoneCapMat);
      imposterCap.position.set(px, wingH, 0);
      gateGroup.add(imposterCap);

      // Inner hanging lantern illuminating the straight gate wings
      const lArm = new THREE.Mesh(lanternArmGeo, ironMat);
      lArm.position.set(px - side * 0.3, 2.26, 0);
      gateGroup.add(lArm);

      const lRoof = new THREE.Mesh(lanternRoofGeo, ironMat);
      lRoof.position.set(px - side * 0.42, 2.22, 0);
      lRoof.rotation.y = Math.PI / 4;
      gateGroup.add(lRoof);

      const lCore = new THREE.Mesh(lanternCoreGeo, lanternGlowMaterial);
      lCore.position.set(px - side * 0.42, 2.08, 0);
      gateGroup.add(lCore);

      const lBase = new THREE.Mesh(lanternFrameGeo, ironMat);
      lBase.scale.set(1, 0.22, 1);
      lBase.position.set(px - side * 0.42, 1.98, 0);
      gateGroup.add(lBase);
    }

    // Twin semicircular wrought-iron arch rails + cross braces
    gateGroup.add(
      new THREE.Mesh(innerArchTubeGeo, ironMat),
      new THREE.Mesh(outerArchTubeGeo, ironMat),
      new THREE.Mesh(frontRailGeo, ironMat),
      new THREE.Mesh(backRailGeo, ironMat),
      // Climbing evergreen vines wrapping around both wings and top semicircular arch
      new THREE.Mesh(primaryVine.geometry, hedgeCoreMat),
      new THREE.Mesh(secondaryVine.geometry, hedgeCoreMat),
    );

    const rungCount = 13;
    for (let i = 0; i <= rungCount; i++) {
      const theta = Math.PI - (i / rungCount) * Math.PI;
      const rung = new THREE.Mesh(rungGeo, brassMat);
      rung.position.set(
        Math.cos(theta) * archRadius,
        wingH + Math.sin(theta) * archRadius,
        0,
      );
      rung.rotation.z = theta - Math.PI / 2;
      gateGroup.add(rung);
    }

    // Keystone golden star crest at the exact top of the arch
    const keystoneStar = new THREE.Mesh(keystoneStarGeo, brassMat);
    keystoneStar.position.set(0, wingH + archRadius + 0.44, 0);
    gateGroup.add(keystoneStar);

    // Soft subdued warm point light illuminating the gate arch & adjacent hedges
    const gateLight = new THREE.PointLight(0xd99b38, 0.48, 4.8, 1.7);
    gateLight.position.set(0, wingH + archRadius - 0.55, 0.55);
    gateGroup.add(gateLight);
    gateLights.push(gateLight);

    // Add gate group first so matrixWorld calculation can transform vines/snow/bulb accents accurately
    group.add(gateGroup);
    gateGroup.updateMatrixWorld(true);
    normalMat.getNormalMatrix(gateGroup.matrixWorld);

    // Place flat sculpted ivy leaves gracefully along both spiral vines
    const pushLeafSamples = (
      samples: Array<{ pos: THREE.Vector3; normal: THREE.Vector3; tangent: THREE.Vector3 }>,
      scaleBase: number,
    ) => {
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        const sideSign = i % 2 === 0 ? 1 : -1;
        leafWorldPos.copy(s.pos).applyMatrix4(gateGroup.matrixWorld);
        leafWorldNormal.copy(s.normal).applyMatrix3(normalMat).normalize();
        leafWorldTangent.copy(s.tangent).applyMatrix3(normalMat).normalize();
        leafSideVec.crossVectors(leafWorldTangent, leafWorldNormal).normalize();

        // Tilt leaf outward gently along the vine coil
        leafWorldTangent
          .addScaledVector(leafSideVec, sideSign * 0.65)
          .addScaledVector(leafWorldNormal, 0.3)
          .normalize();
        leafSideVec.crossVectors(leafWorldTangent, leafWorldNormal).normalize();
        leafWorldNormal.crossVectors(leafSideVec, leafWorldTangent).normalize();

        leafBasisMat.makeBasis(leafSideVec, leafWorldTangent, leafWorldNormal);
        leafQuat.setFromRotationMatrix(leafBasisMat);

        leafDummy.position.copy(leafWorldPos);
        leafDummy.quaternion.copy(leafQuat);
        const sc = scaleBase * (0.85 + (i % 3) * 0.14);
        leafDummy.scale.setScalar(sc);
        leafDummy.updateMatrix();
        leafMatrices.push(leafDummy.matrix.clone());
      }
    };
    pushLeafSamples(primaryVine.samples, 1.0);
    pushLeafSamples(secondaryVine.samples, 0.78);

    const addLocalSnow = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number) => {
      tmpPos.set(lx, ly, lz).applyMatrix4(gateGroup.matrixWorld);
      snowTransforms.push({
        pos: tmpPos.clone(),
        rot: new THREE.Euler(0, gateAngle + Math.PI / 2, 0),
        scale: new THREE.Vector3(sx, sy, sz),
      });
    };
    const addLocalBulb = (lx: number, ly: number, lz: number) => {
      tmpPos.set(lx, ly, lz).applyMatrix4(gateGroup.matrixWorld);
      bulbPositions.push(tmpPos.clone());
    };

    // Subtle snow dusting and soft warm bulbs tracing the semicircular arch
    const garlandCount = 24;
    for (let i = 0; i <= garlandCount; i++) {
      const t = i / garlandCount;
      const theta = Math.PI - t * Math.PI;

      if (i % 2 === 0 && Math.sin(theta) > 0.32) {
        addLocalSnow(
          Math.cos(theta) * (archRadius + 0.24),
          wingH + Math.sin(theta) * (archRadius + 0.24) + 0.04,
          0,
          0.22,
          0.065,
          0.28,
        );
      }

      if (i % 3 === 0) {
        const innerBulbR = archRadius - 0.22;
        addLocalBulb(
          Math.cos(theta) * innerBulbR,
          wingH + Math.sin(theta) * innerBulbR,
          0.22,
        );
        addLocalBulb(
          Math.cos(theta) * innerBulbR,
          wingH + Math.sin(theta) * innerBulbR,
          -0.22,
        );
      }
    }
  }

  // --- 3. Assemble InstancedMeshes (minimal draw calls, crisp bounding spheres) ---
  const dummy = new THREE.Object3D();

  const leafInst = new THREE.InstancedMesh(leafGeo, hedgeCoreMat, leafMatrices.length);
  for (let i = 0; i < leafMatrices.length; i++) {
    leafInst.setMatrixAt(i, leafMatrices[i]);
  }
  leafInst.instanceMatrix.needsUpdate = true;
  leafInst.computeBoundingSphere();
  group.add(leafInst);

  const snowGeo = new THREE.SphereGeometry(0.42, 10, 8);
  const snowInst = new THREE.InstancedMesh(snowGeo, snowMat, snowTransforms.length);
  for (let i = 0; i < snowTransforms.length; i++) {
    const s = snowTransforms[i];
    dummy.position.copy(s.pos);
    dummy.rotation.copy(s.rot);
    dummy.scale.copy(s.scale);
    dummy.updateMatrix();
    snowInst.setMatrixAt(i, dummy.matrix);
  }
  snowInst.instanceMatrix.needsUpdate = true;
  snowInst.computeBoundingSphere();
  group.add(snowInst);

  const bulbGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMaterial, bulbPositions.length);
  for (let i = 0; i < bulbPositions.length; i++) {
    dummy.position.copy(bulbPositions[i]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  }
  bulbInst.instanceMatrix.needsUpdate = true;
  bulbInst.computeBoundingSphere();
  group.add(bulbInst);

  return {
    group,
    bulbMaterial,
    lanternGlowMaterial,
    gateLights,
  };
}
