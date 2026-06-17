import { Weapon, CANVAS_WIDTH, CANVAS_HEIGHT } from '@/types';
import { weaponPixelPos, getWallBounds, getSectorPath } from './geometry';

let offscreenCtx: CanvasRenderingContext2D | null = null;

function getOffscreenCtx(): CanvasRenderingContext2D {
  if (!offscreenCtx) {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    offscreenCtx = canvas.getContext('2d', { willReadFrequently: true })!;
  }
  return offscreenCtx;
}

export interface HeatmapResult {
  coveragePercent: number;
  imageUrl: string;
  canvasSource: HTMLCanvasElement;
}

export function computeHeatmap(
  weapons: Weapon[],
  wallHeightRatio: number
): HeatmapResult {
  const ctx = getOffscreenCtx();
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const bounds = getWallBounds(wallHeightRatio);
  const baseAlpha = 0.1;

  for (const weapon of weapons) {
    const pos = weaponPixelPos(weapon, bounds);
    const { points } = getSectorPath(pos.x, pos.y, weapon.range, weapon.angle, weapon.spread);

    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) {
      ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(255, 140, 30, ${baseAlpha})`;
    ctx.fill();
  }

  const imgData = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const data = imgData.data;
  let covered = 0;
  const sampleStep = 4;
  const totalSamples = Math.floor((CANVAS_WIDTH * CANVAS_HEIGHT) / (sampleStep * sampleStep));

  for (let y = 0; y < CANVAS_HEIGHT; y += sampleStep) {
    for (let x = 0; x < CANVAS_WIDTH; x += sampleStep) {
      const idx = (y * CANVAS_WIDTH + x) * 4 + 3;
      if (data[idx] > 10) covered++;
    }
  }

  const coveragePercent = Math.min(100, (covered / totalSamples) * 100);

  const canvas = ctx.canvas as HTMLCanvasElement;
  return {
    coveragePercent,
    imageUrl: canvas.toDataURL(),
    canvasSource: canvas,
  };
}
