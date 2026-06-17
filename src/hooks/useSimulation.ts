import { useMemo, useRef, useEffect, useState } from 'react';
import { Weapon, AttackUnit, SimulationStats, DefenseScheme, WEAPON_CONFIGS, ATTACK_CONFIGS } from '@/types';
import { computeHeatmap } from '@/utils/heatmap';
import { computeSimulation } from '@/utils/simulation';

export function useSimulation(scheme: DefenseScheme) {
  const rafRef = useRef<number | null>(null);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => setFrame((f) => f + 1));
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [scheme.weapons, scheme.attacks, scheme.wallHeight, frame]);

  const wallHeightRatio = scheme.wallHeight / 100;

  const heatmap = useMemo(() => {
    void frame;
    return computeHeatmap(scheme.weapons, wallHeightRatio);
  }, [scheme.weapons, wallHeightRatio]);

  const stats = useMemo((): SimulationStats => {
    void frame;
    const base = computeSimulation(scheme.weapons, scheme.attacks, wallHeightRatio);
    return { ...base, coveragePercent: heatmap.coveragePercent };
  }, [scheme.weapons, scheme.attacks, wallHeightRatio, heatmap.coveragePercent]);

  const weaponCosts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const w of scheme.weapons) {
      const cfg = WEAPON_CONFIGS[w.type];
      map[w.id] = Math.round(
        w.range * cfg.costPerRange + w.fireRate * cfg.costPerFireRate + w.damage * cfg.costPerDamage
      );
    }
    return map;
  }, [scheme.weapons]);

  const totalCost = useMemo(
    () => Object.values(weaponCosts).reduce((a, b) => a + b, 0),
    [weaponCosts]
  );

  const totalSpace = useMemo(() => {
    return scheme.weapons.reduce((s, w) => s + WEAPON_CONFIGS[w.type].spaceOccupancy, 0);
  }, [scheme.weapons]);

  return { stats, heatmap, weaponCosts, totalCost, totalSpace };
}

export { WEAPON_CONFIGS, ATTACK_CONFIGS };
export type { Weapon, AttackUnit };
