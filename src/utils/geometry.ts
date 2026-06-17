import { Weapon, CANVAS_WIDTH, CANVAS_HEIGHT, WALL_LEFT_RATIO, WALL_RIGHT_RATIO } from '@/types';

const degToRad = (deg: number) => (deg * Math.PI) / 180;

export interface WallBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
  topY: number;
}

export function getWallBounds(wallHeightRatio: number): WallBounds {
  const left = CANVAS_WIDTH * WALL_LEFT_RATIO;
  const right = CANVAS_WIDTH * WALL_RIGHT_RATIO;
  const bottom = CANVAS_HEIGHT - 30;
  const topY = bottom - wallHeightRatio * (CANVAS_HEIGHT - 100);
  return { left, right, top: topY, bottom, topY };
}

export function weaponPixelPos(
  weapon: Weapon,
  bounds: WallBounds
): { x: number; y: number } {
  const wallWidth = bounds.right - bounds.left;
  const wallHeight = bounds.bottom - bounds.top;
  return {
    x: bounds.left + (weapon.x / 100) * wallWidth,
    y: bounds.top + (1 - weapon.y / 100) * wallHeight * 0.15 + wallHeight * 0.02,
  };
}

export function pointInSector(
  px: number,
  py: number,
  cx: number,
  cy: number,
  range: number,
  angleDeg: number,
  spreadDeg: number
): boolean {
  const dx = px - cx;
  const dy = py - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > range || dist < 1) return false;

  const pointAngle = Math.atan2(dy, dx);
  const centerAngle = degToRad(angleDeg);
  const halfSpread = degToRad(spreadDeg) / 2;

  let diff = pointAngle - centerAngle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;

  return Math.abs(diff) <= halfSpread;
}

export function getSectorPath(
  cx: number,
  cy: number,
  range: number,
  angleDeg: number,
  spreadDeg: number
): { points: number[] } {
  const startAngle = degToRad(angleDeg - spreadDeg / 2);
  const endAngle = degToRad(angleDeg + spreadDeg / 2);

  const steps = Math.max(12, Math.ceil(spreadDeg / 3));
  const points: number[] = [cx, cy];

  for (let i = 0; i <= steps; i++) {
    const t = startAngle + (endAngle - startAngle) * (i / steps);
    points.push(cx + Math.cos(t) * range, cy + Math.sin(t) * range);
  }

  return { points };
}

export function getWeaponCost(
  type: Weapon['type'],
  range: number,
  fireRate: number,
  damage: number
): number {
  const configs: Record<Weapon['type'], { a: number; b: number; c: number }> = {
    crossbow: { a: 2, b: 15, c: 8 },
    jiche: { a: 3, b: 40, c: 5 },
    zhuanshe: { a: 2.5, b: 25, c: 6 },
  };
  const cfg = configs[type];
  return Math.round(range * cfg.a + fireRate * cfg.b + damage * cfg.c);
}
