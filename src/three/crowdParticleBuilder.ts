import {
  isPointNearFenceOrGate,
  resolveSafeCrowdCenter,
} from './gardenPerimeter';

export interface CrowdParticleData {
  positions: Float32Array;
  roles: Float32Array;
  phases: Float32Array;
  sizes: Float32Array;
}

/**
 * Generates glowing 3D particle human silhouettes arranged in 4 concentric
 * rings surrounding the Christmas tree, facing inward. Any silhouette or
 * particle that would overlap the bench, evergreen hedge fence, or arch gates
 * is shifted inward or removed.
 */
export function buildGlowingCrowdParticles(): CrowdParticleData {
  const ringConfigs = [
    { count: 16, minR: 3.65, maxR: 4.15 },
    { count: 26, minR: 4.75, maxR: 5.45 },
    { count: 34, minR: 6.15, maxR: 7.1 },
    { count: 42, minR: 7.85, maxR: 9.2 },
  ]; // Up to 118 people

  const personCount = ringConfigs.reduce((acc, r) => acc + r.count, 0);
  const particlesPerPerson = 92;
  const total = personCount * particlesPerPerson;

  const positions = new Float32Array(total * 3);
  const roles = new Float32Array(total);
  const phases = new Float32Array(total);
  const sizes = new Float32Array(total);

  let cursor = 0;
  let personIdx = 0;

  for (let rIdx = 0; rIdx < ringConfigs.length; rIdx++) {
    const ring = ringConfigs[rIdx];
    for (let idxInRing = 0; idxInRing < ring.count; idxInRing++) {
      const angleBase = (idxInRing / ring.count) * Math.PI * 2 + rIdx * 0.21;
      const initialAngle = angleBase + (Math.random() - 0.5) * 0.08;
      const radius = ring.minR + Math.random() * (ring.maxR - ring.minR);

      // Shift away from the wooden bench, hedge fence, and arch gate pillars (or skip if no room)
      const safeCenter = resolveSafeCrowdCenter(radius, initialAngle);
      if (!safeCenter) {
        personIdx++;
        continue;
      }

      const { x: cx, z: cz, angle } = safeCenter;

      // Facing inward toward (0,0,0)
      const forwardX = -Math.cos(angle);
      const forwardZ = -Math.sin(angle);
      const rightX = -forwardZ;
      const rightZ = forwardX;

      const heightScale = 0.86 + Math.random() * 0.24;
      const armsRaised = personIdx % 3 === 0;
      const personRole = personIdx % 3;

      for (let k = 0; k < particlesPerPerson; k++) {
        let lx = 0;
        let ly = 0;
        let lz = 0;

        const part = k / particlesPerPerson;
        if (part < 0.16) {
          // Head
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const r = 0.105 * Math.cbrt(Math.random());
          lx = r * Math.sin(phi) * Math.cos(theta);
          ly = 1.46 + r * Math.cos(phi);
          lz = r * Math.sin(phi) * Math.sin(theta);
        } else if (part < 0.52) {
          // Torso & shoulders
          const t = Math.random();
          const width = 0.13 + t * 0.075;
          lx = (Math.random() - 0.5) * 2 * width;
          ly = 0.76 + t * 0.55;
          lz = (Math.random() - 0.5) * 0.13;
        } else if (part < 0.74) {
          // Arms
          const side = k % 2 === 0 ? -1 : 1;
          const t = Math.random();
          if (armsRaised) {
            lx = side * (0.19 + t * 0.16);
            ly = 1.28 + t * 0.34;
            lz = t * 0.09;
          } else {
            lx = side * (0.2 + t * 0.06);
            ly = 1.28 - t * 0.42;
            lz = (Math.random() - 0.5) * 0.07;
          }
        } else {
          // Legs
          const side = k % 2 === 0 ? -1 : 1;
          const t = Math.random();
          lx = side * (0.07 + (Math.random() - 0.5) * 0.035);
          ly = 0.04 + t * 0.72;
          lz = (Math.random() - 0.5) * 0.07;
        }

        const px = cx + rightX * lx + forwardX * lz;
        const pz = cz + rightZ * lx + forwardZ * lz;
        if (isPointNearFenceOrGate(px, pz, 0.32)) {
          continue;
        }

        const i3 = cursor * 3;
        positions[i3] = px;
        positions[i3 + 1] = ly * heightScale;
        positions[i3 + 2] = pz;

        roles[cursor] = personRole;
        phases[cursor] = personIdx * 0.45 + Math.random() * 0.5;
        sizes[cursor] = 0.78 + Math.random() * 0.55;
        cursor++;
      }

      personIdx++;
    }
  }

  return {
    positions: positions.subarray(0, cursor * 3),
    roles: roles.subarray(0, cursor),
    phases: phases.subarray(0, cursor),
    sizes: sizes.subarray(0, cursor),
  };
}

/**
 * Generates a glowing particle silhouette of a person seated naturally on the
 * wooden bench (local +Z facing forward toward the Christmas tree) and looking
 * gently upward toward the illuminated tree.
 */
export function buildSeatedWatcherParticles(): CrowdParticleData {
  const count = 820;
  const positions = new Float32Array(count * 3);
  const roles = new Float32Array(count);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  const seatY = 0.47;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const part = i / count;
    let x = 0;
    let y = 0;
    let z = 0;
    let role = 0;

    if (part < 0.17) {
      // Head tilted slightly upward (+Z & +Y) gazing at the tree
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 0.115 * Math.cbrt(Math.random());
      x = r * Math.sin(phi) * Math.cos(theta);
      y = 1.18 + r * Math.cos(phi) * 1.06;
      z = -0.065 + r * Math.sin(phi) * Math.sin(theta) + 0.02;
      role = 0;
    } else if (part < 0.21) {
      // Neck
      const t = Math.random();
      x = (Math.random() - 0.5) * 0.075;
      y = 1.03 + t * 0.08;
      z = -0.08 + t * 0.015;
      role = 0;
    } else if (part < 0.56) {
      // Seated torso & winter coat leaning lightly back against backrest
      const t = Math.random();
      const shoulderW = 0.14 + t * 0.085;
      x = (Math.random() - 0.5) * 2 * shoulderW;
      y = seatY + 0.04 + t * 0.54;
      z = -0.03 - t * 0.085 + (Math.random() - 0.5) * 0.12;
      role = t > 0.6 ? 1 : 0;
    } else if (part < 0.74) {
      // Arms resting gently forward toward lap / knees
      const side = i % 2 === 0 ? -1 : 1;
      const t = Math.random();
      if (t < 0.5) {
        // Upper arm down
        const u = t * 2;
        x = side * (0.21 - u * 0.02 + (Math.random() - 0.5) * 0.045);
        y = 0.99 - u * 0.24;
        z = -0.10 + u * 0.11 + (Math.random() - 0.5) * 0.045;
      } else {
        // Forearm resting forward toward lap
        const u = (t - 0.5) * 2;
        x = side * (0.19 - u * 0.09 + (Math.random() - 0.5) * 0.04);
        y = 0.75 - u * 0.15;
        z = 0.01 + u * 0.18 + (Math.random() - 0.5) * 0.04;
      }
      role = 2;
    } else if (part < 0.88) {
      // Thighs extending forward on the bench seat
      const side = i % 2 === 0 ? -1 : 1;
      const t = Math.random();
      x = side * (0.095 + (Math.random() - 0.5) * 0.06);
      y = seatY + 0.04 - t * 0.03 + (Math.random() - 0.5) * 0.055;
      z = -0.01 + t * 0.28;
      role = 1;
    } else {
      // Lower legs & boots resting on snowy ground
      const side = i % 2 === 0 ? -1 : 1;
      const t = Math.random();
      x = side * (0.1 + (Math.random() - 0.5) * 0.05);
      y = 0.04 + t * (seatY - 0.02);
      z = 0.27 + (1 - t) * 0.05 + (Math.random() - 0.5) * 0.05;
      role = 2;
    }

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    roles[i] = role;
    phases[i] = i * 0.17 + Math.random() * 0.8;
    sizes[i] = 0.88 + Math.random() * 0.48;
  }

  return { positions, roles, phases, sizes };
}

