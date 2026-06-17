import { Weapon, AttackUnit, SimulationStats, AttackType, CANVAS_WIDTH } from '@/types';
import { getWallBounds, weaponPixelPos, pointInSector } from './geometry';

export function weaponDPS(weapon: Weapon): number {
  return weapon.fireRate * weapon.damage;
}

export function computeTotalDPS(weapons: Weapon[]): number {
  return weapons.reduce((sum, w) => sum + weaponDPS(w), 0);
}

export function computeAttackUnitDPS(
  unit: AttackUnit,
  weapons: Weapon[],
  wallHeightRatio: number
): number {
  const bounds = getWallBounds(wallHeightRatio);
  const wallHeightPx = bounds.bottom - bounds.top;
  const unitX = bounds.right + 30;
  const unitY = bounds.bottom - (unit.position / 100) * wallHeightPx;

  let total = 0;
  for (const w of weapons) {
    const pos = weaponPixelPos(w, bounds);
    if (pointInSector(unitX, unitY, pos.x, pos.y, w.range, w.angle, w.spread)) {
      total += weaponDPS(w);
    }
  }
  return total;
}

export function computeSimulation(
  weapons: Weapon[],
  attacks: AttackUnit[],
  wallHeightRatio: number
): SimulationStats {
  const weaponDPSMap: Record<string, number> = {};
  weapons.forEach((w) => {
    weaponDPSMap[w.id] = weaponDPS(w);
  });

  const typeMinTime: Record<AttackType, number> = {
    ladder: Infinity,
    battering_ram: Infinity,
    mound: Infinity,
  };

  const attackBreakdown: Record<string, { time: number; dps: number }> = {};

  for (const unit of attacks) {
    const dps = computeAttackUnitDPS(unit, weapons, wallHeightRatio);
    const time = dps > 0 ? unit.hp / dps : 0.5;
    attackBreakdown[unit.id] = { time, dps };
    if (time < typeMinTime[unit.type]) {
      typeMinTime[unit.type] = time;
    }
  }

  (Object.keys(typeMinTime) as AttackType[]).forEach((k) => {
    if (typeMinTime[k] === Infinity) typeMinTime[k] = 0;
  });

  return {
    coveragePercent: 0,
    totalDPS: computeTotalDPS(weapons),
    weaponDPS: weaponDPSMap,
    breakthroughTime: typeMinTime,
    attackBreakdown,
  };
}
