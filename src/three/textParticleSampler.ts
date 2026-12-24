export interface SampledTextPoint {
  x: number;
  y: number;
  z: number;
  role: number; // 0 = primary/text, 1 = secondary/gold, 2 = heart/accent
}

/**
 * Renders "Merry Christmas" + a small festive heart onto an offscreen canvas
 * and samples filled pixels into 3D coordinates for particle morphing.
 */
export function sampleMerryChristmasPoints(targetCount: number): SampledTextPoint[] {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');

  if (!ctx) return [];

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Heart emblem at top center
  const hx = canvas.width / 2;
  const hy = 72;
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath();
  ctx.moveTo(hx, hy + 28);
  ctx.bezierCurveTo(hx - 48, hy - 8, hx - 40, hy - 48, hx, hy - 22);
  ctx.bezierCurveTo(hx + 40, hy - 48, hx + 48, hy - 8, hx, hy + 28);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'italic 700 132px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Merry', canvas.width / 2, 198);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 700 148px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Christmas', canvas.width / 2, 336);

  return sampleFromCanvas(ctx, canvas.width, canvas.height, targetCount, 9.8, 3.8, 1.25, 4);
}

/**
 * Renders two lines:
 * "Giáng sinh vui vẻ"
 * "Hổ Ngốc"
 * with clear Vietnamese diacritics for 3D particle coalescence after the fireworks.
 */
export function sampleHoNgocPoints(targetCount: number): SampledTextPoint[] {
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');

  if (!ctx) return [];

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Line 1: "Giáng sinh vui vẻ" in luminous gold
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 112px "Plus Jakarta Sans", "Cormorant Garamond", sans-serif';
  ctx.fillText('Giáng sinh vui vẻ', canvas.width / 2, 170);

  // Line 2: "Hổ Ngốc" larger & accented in warm rose-amber
  ctx.fillStyle = '#ff4d6d';
  ctx.font = '700 156px "Plus Jakarta Sans", "Cormorant Garamond", sans-serif';
  ctx.fillText('Hổ Ngốc', canvas.width / 2, 365);

  return sampleFromCanvas(ctx, canvas.width, canvas.height, targetCount, 8.4, 3.25, 2.025, 4);
}

function sampleFromCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  targetCount: number,
  worldWidth: number,
  worldHeight: number,
  yOffset: number,
  step: number,
): SampledTextPoint[] {
  const imgData = ctx.getImageData(0, 0, width, height).data;
  const candidates: SampledTextPoint[] = [];

  for (let py = 0; py < height; py += step) {
    for (let px = 0; px < width; px += step) {
      const idx = (py * width + px) * 4;
      const r = imgData[idx];
      const g = imgData[idx + 1];
      const b = imgData[idx + 2];
      const a = imgData[idx + 3];
      if (a > 85) {
        const nx = (px / width - 0.5) * worldWidth;
        const ny = (1 - py / height) * worldHeight + yOffset;
        const nz = (Math.random() - 0.5) * 0.22;

        let role = 0;
        if (r > 230 && g < 130) {
          role = 2; // Accent / Rose-red
        } else if (r > 230 && g > 180 && b < 150) {
          role = 1; // Gold
        } else {
          role = 0;
        }
        candidates.push({ x: nx, y: ny, z: nz, role });
      }
    }
  }

  if (candidates.length === 0) return [];

  const result: SampledTextPoint[] = [];
  const mainRatio = Math.floor(targetCount * 0.9);
  for (let i = 0; i < targetCount; i++) {
    if (i < mainRatio) {
      const src = candidates[Math.floor((i * candidates.length) / mainRatio) % candidates.length];
      result.push({
        x: src.x + (Math.random() - 0.5) * 0.04,
        y: src.y + (Math.random() - 0.5) * 0.04,
        z: src.z + (Math.random() - 0.5) * 0.08,
        role: src.role,
      });
    } else {
      // Soft starry halo sparkles framing the message
      const angle = Math.random() * Math.PI * 2;
      const rx = worldWidth * 0.51 + Math.random() * 0.85;
      const ry = worldHeight * 0.52 + Math.random() * 0.55;
      result.push({
        x: Math.cos(angle) * rx,
        y: yOffset + worldHeight * 0.5 + Math.sin(angle) * ry,
        z: (Math.random() - 0.5) * 1.5,
        role: Math.random() > 0.5 ? 1 : 2,
      });
    }
  }

  return result;
}
