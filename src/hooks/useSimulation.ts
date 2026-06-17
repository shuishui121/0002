import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { DefenseScheme, WEAPON_CONFIGS, SimulationStats, ActiveUnit, WeaponState, WallDamage, UNIT_CONFIGS } from '@/types';
import { computeHeatmap, HeatmapResult } from '@/utils/heatmap';
import { SimulationEngine, EngineState, FireEvent } from '@/utils/simulationEngine';
import { useDefenseStore } from '@/store/useDefenseStore';

export function useSimulation(scheme: DefenseScheme) {
  const engineRef = useRef<SimulationEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const lastStateUpdateRef = useRef<number>(0);
  const [frame, setFrame] = useState(0);
  const [activeUnits, setActiveUnits] = useState<ActiveUnit[]>([]);
  const [weaponStates, setWeaponStates] = useState<Record<string, WeaponState>>({});
  const [wallDamage, setWallDamage] = useState<WallDamage | null>(null);
  const [fireEvents, setFireEvents] = useState<FireEvent[]>([]);
  const [heatmapData, setHeatmapData] = useState<Float32Array | null>(null);
  const [simulationStats, setSimulationStats] = useState<SimulationStats | null>(null);
  const [engineReady, setEngineReady] = useState(false);

  const wallHeightRatio = scheme.wallHeight / 100;

  const initEngine = useCallback(() => {
    const engine = new SimulationEngine({
      weapons: scheme.weapons,
      waves: scheme.timeline.waves,
      wallHeightRatio,
      wallMaxHp: scheme.wallMaxHp,
      totalDuration: scheme.timeline.totalDuration,
    });
    engineRef.current = engine;
    setEngineReady(true);
    setActiveUnits([]);
    setWeaponStates({});
    setWallDamage(null);
    setFireEvents([]);
    setHeatmapData(null);
    setSimulationStats(null);
    lastTimeRef.current = 0;
    lastStateUpdateRef.current = 0;
  }, [scheme.weapons, scheme.timeline.waves, scheme.timeline.totalDuration, scheme.wallMaxHp, wallHeightRatio]);

  useEffect(() => {
    initEngine();
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [initEngine]);

  const simulateTo = useCallback((targetTime: number) => {
    if (!engineRef.current) return;
    
    const startTime = performance.now();
    engineRef.current.simulateTo(targetTime, true);
    const state = engineRef.current.getState();
    const stats = engineRef.current.computeStats();
    const events = engineRef.current.getFireEvents();
    
    const elapsed = performance.now() - startTime;
    if (elapsed > 50) {
      console.debug(`[Simulation] Jump to ${targetTime.toFixed(1)}s took ${elapsed.toFixed(1)}ms`);
    }
    
    setActiveUnits(state.activeUnits);
    setWeaponStates(state.weaponStates);
    setWallDamage(state.wallDamage);
    setFireEvents(events.slice(-100));
    setHeatmapData(state.heatmapData);
    setSimulationStats(stats);
    setFrame((f) => f + 1);
    
    useDefenseStore.getState().updateSimulationState({
      currentTime: targetTime,
      activeUnits: state.activeUnits,
      weaponStates: state.weaponStates,
      wallDamage: state.wallDamage,
      unitsKilled: state.unitsKilled,
      totalDamageDealt: state.totalDamageDealt,
    });
  }, []);

  useEffect(() => {
    const { simulationState } = useDefenseStore.getState();
    if (simulationState.currentTime > 0 && engineReady) {
      simulateTo(simulationState.currentTime);
    }
  }, [engineReady]);

  useEffect(() => {
    const { isPlaying, speed } = useDefenseStore.getState().simulationState;

    if (!isPlaying || !engineRef.current) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    let lastRafTime = performance.now();

    const tick = (now: number) => {
      const deltaMs = now - lastRafTime;
      lastRafTime = now;
      const deltaSec = (deltaMs / 1000) * speed;

      if (engineRef.current) {
        const state = engineRef.current.getState();
        const newTime = state.currentTime + deltaSec;

        if (newTime >= scheme.timeline.totalDuration) {
          useDefenseStore.getState().setSimulationPlaying(false);
          simulateTo(scheme.timeline.totalDuration);
          return;
        }

        engineRef.current.step(deltaSec);
        const updatedState = engineRef.current.getState();
        const events = engineRef.current.getFireEvents();

        setActiveUnits(updatedState.activeUnits);
        setFireEvents(events.slice(-100));

        if (now - lastStateUpdateRef.current > 50) {
          const stats = engineRef.current.computeStats();
          setWeaponStates(updatedState.weaponStates);
          setWallDamage(updatedState.wallDamage);
          setHeatmapData(updatedState.heatmapData);
          setSimulationStats(stats);
          lastStateUpdateRef.current = now;
        }

        setFrame((f) => f + 1);

        useDefenseStore.getState().updateSimulationState({
          currentTime: updatedState.currentTime,
          activeUnits: updatedState.activeUnits,
          weaponStates: updatedState.weaponStates,
          wallDamage: updatedState.wallDamage,
          unitsKilled: updatedState.unitsKilled,
          totalDamageDealt: updatedState.totalDamageDealt,
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [useDefenseStore.getState().simulationState.isPlaying, engineReady, scheme.timeline.totalDuration, simulateTo]);

  useEffect(() => {
    let prevTime = useDefenseStore.getState().simulationState.currentTime;
    const unsubscribe = useDefenseStore.subscribe((state, prevState) => {
      const newTime = state.simulationState.currentTime;
      const oldTime = prevState.simulationState.currentTime;
      if (Math.abs(newTime - oldTime) > 0.1 && engineRef.current) {
        simulateTo(newTime);
      }
      prevTime = newTime;
    });
    return unsubscribe;
  }, [simulateTo, engineReady]);

  const staticHeatmap = useMemo((): HeatmapResult => {
    void frame;
    return computeHeatmap(scheme.weapons, wallHeightRatio);
  }, [scheme.weapons, wallHeightRatio]);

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

  const stats: SimulationStats = useMemo(() => {
    if (simulationStats) {
      return {
        ...simulationStats,
        coveragePercent: staticHeatmap.coveragePercent,
      };
    }
    const weaponDPS: Record<string, number> = {};
    scheme.weapons.forEach((w) => {
      weaponDPS[w.id] = w.fireRate * w.damage;
    });
    return {
      coveragePercent: staticHeatmap.coveragePercent,
      totalDPS: Object.values(weaponDPS).reduce((a, b) => a + b, 0),
      weaponDPS,
      estimatedWallHpRemaining: scheme.wallMaxHp,
      unitsRemaining: 0,
      totalUnitsSpawned: 0,
      totalUnitsKilled: 0,
      waveStats: {},
      ammoStatus: {},
      threatAssessment: {
        highestThreatUnitId: null,
        highestThreatValue: 0,
        criticalWaves: [],
      },
    };
  }, [simulationStats, staticHeatmap.coveragePercent, scheme.weapons, scheme.wallMaxHp]);

  const resetEngine = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.reset();
      const state = engineRef.current.getState();
      setActiveUnits([]);
      setWeaponStates({ ...state.weaponStates });
      setWallDamage({ ...state.wallDamage });
      setFireEvents([]);
      setHeatmapData(new Float32Array(state.heatmapData));
      setSimulationStats(null);
    }
  }, []);

  const getEngine = useCallback(() => engineRef.current, []);

  return {
    stats,
    heatmap: staticHeatmap,
    dynamicHeatmap: heatmapData,
    weaponCosts,
    totalCost,
    totalSpace,
    activeUnits,
    weaponStates,
    wallDamage,
    fireEvents,
    engineReady,
    resetEngine,
    simulateTo,
    getEngine,
  };
}

export { WEAPON_CONFIGS, UNIT_CONFIGS };
export type { ActiveUnit, WeaponState, WallDamage, FireEvent };
