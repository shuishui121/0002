import {
  Weapon,
  Wave,
  ActiveUnit,
  WeaponState,
  WallDamage,
  UNIT_CONFIGS,
  UnitType,
  SimulationStats,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  SPAWN_X_OFFSET,
  WALL_HIT_X_OFFSET,
  TRAIL_MAX_POINTS,
  MAX_UNITS_PER_LANE,
  LANE_SPACING,
  WEAPON_CONFIGS,
  HEATMAP_GRID_SIZE,
} from '@/types';
import { getWallBounds, weaponPixelPos, pointInSector, WallBounds } from './geometry';

const uid = () => Math.random().toString(36).slice(2, 10);

export interface EngineState {
  currentTime: number;
  activeUnits: ActiveUnit[];
  weaponStates: Record<string, WeaponState>;
  wallDamage: WallDamage;
  unitsKilled: number;
  totalDamageDealt: number;
  spawnedUnitIds: Set<string>;
  heatmapData: Float32Array;
  unitHeatmap: Map<string, number>;
}

export interface EngineConfig {
  weapons: Weapon[];
  waves: Wave[];
  wallHeightRatio: number;
  wallMaxHp: number;
  totalDuration: number;
}

export interface FireEvent {
  weaponId: string;
  targetId: string;
  time: number;
  damage: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface EngineResult {
  state: EngineState;
  stats: SimulationStats;
  fireEvents: FireEvent[];
}

function createInitialEngineState(weapons: Weapon[], wallMaxHp: number): EngineState {
  const weaponStates: Record<string, WeaponState> = {};
  weapons.forEach((w) => {
    weaponStates[w.id] = {
      weaponId: w.id,
      currentAmmo: w.maxAmmo,
      lastFireTime: -1,
      isReloading: false,
      reloadStartTime: -1,
      currentTargetId: null,
    };
  });

  const gridCols = Math.ceil(CANVAS_WIDTH / HEATMAP_GRID_SIZE);
  const gridRows = Math.ceil(CANVAS_HEIGHT / HEATMAP_GRID_SIZE);

  return {
    currentTime: 0,
    activeUnits: [],
    weaponStates,
    wallDamage: {
      totalDamage: 0,
      currentHp: wallMaxHp,
      maxHp: wallMaxHp,
      damageByWave: {},
    },
    unitsKilled: 0,
    totalDamageDealt: 0,
    spawnedUnitIds: new Set(),
    heatmapData: new Float32Array(gridCols * gridRows),
    unitHeatmap: new Map(),
  };
}

function spawnUnitsForWave(
  wave: Wave,
  bounds: WallBounds,
  currentTime: number,
  spawnedIds: Set<string>
): ActiveUnit[] {
  const units: ActiveUnit[] = [];
  const wallHeight = bounds.bottom - bounds.top;

  wave.units.forEach((waveUnit) => {
    for (let i = 0; i < waveUnit.count; i++) {
      const unitId = `${wave.id}_${waveUnit.type}_${i}`;
      if (spawnedIds.has(unitId)) continue;
      spawnedIds.add(unitId);

      const cfg = UNIT_CONFIGS[waveUnit.type];
      const laneIndex = i % MAX_UNITS_PER_LANE;
      const spawnOffsetY = laneIndex * LANE_SPACING - ((MAX_UNITS_PER_LANE - 1) * LANE_SPACING) / 2;
      const baseY = bounds.bottom - wallHeight * 0.5 + spawnOffsetY + (Math.random() - 0.5) * 10;
      const spawnY = Math.max(bounds.top + 20, Math.min(bounds.bottom - 20, baseY));

      units.push({
        id: unitId,
        type: waveUnit.type,
        waveId: wave.id,
        spawnTime: currentTime,
        hp: cfg.defaultHp,
        maxHp: cfg.defaultHp,
        x: CANVAS_WIDTH + SPAWN_X_OFFSET + Math.random() * 50,
        y: spawnY,
        targetX: bounds.right - WALL_HIT_X_OFFSET,
        isAlive: true,
        hasReachedWall: false,
        deathTime: null,
        trail: [],
        currentLane: laneIndex,
      });
    }
  });

  return units;
}

function calculateThreatLevel(
  unit: ActiveUnit,
  bounds: WallBounds,
  currentTime: number
): number {
  if (!unit.isAlive) return 0;

  const cfg = UNIT_CONFIGS[unit.type];
  const distanceToWall = unit.x - bounds.right;
  const normalizedDistance = Math.max(0, distanceToWall) / (CANVAS_WIDTH - bounds.right);
  const proximityBonus = (1 - normalizedDistance) * 3;
  const hpBonus = (unit.hp / unit.maxHp) * 2;
  const wallDamageBonus = cfg.damageToWallPerSecond * 0.5;

  let wallPenalty = 0;
  if (unit.hasReachedWall) {
    wallPenalty = 10;
  }

  return cfg.threatLevel * 2 + proximityBonus + hpBonus + wallDamageBonus + wallPenalty;
}

function selectTarget(
  weapon: Weapon,
  weaponState: WeaponState,
  units: ActiveUnit[],
  bounds: WallBounds,
  currentTime: number
): string | null {
  const weaponPos = weaponPixelPos(weapon, bounds);
  const aliveUnits = units.filter((u) => u.isAlive);

  if (aliveUnits.length === 0) return null;

  if (weaponState.currentTargetId) {
    const currentTarget = aliveUnits.find((u) => u.id === weaponState.currentTargetId);
    if (
      currentTarget &&
      pointInSector(
        currentTarget.x,
        currentTarget.y,
        weaponPos.x,
        weaponPos.y,
        weapon.range,
        weapon.angle,
        weapon.spread
      )
    ) {
      return weaponState.currentTargetId;
    }
  }

  const targetsInRange = aliveUnits.filter((u) =>
    pointInSector(u.x, u.y, weaponPos.x, weaponPos.y, weapon.range, weapon.angle, weapon.spread)
  );

  if (targetsInRange.length === 0) return null;

  let highestThreat = -1;
  let highestThreatId: string | null = null;

  for (const unit of targetsInRange) {
    const threat = calculateThreatLevel(unit, bounds, currentTime);
    if (threat > highestThreat) {
      highestThreat = threat;
      highestThreatId = unit.id;
    }
  }

  return highestThreatId;
}

function updateHeatmap(
  heatmap: Float32Array,
  unitHeatmap: Map<string, number>,
  units: ActiveUnit[],
  bounds: WallBounds
): void {
  const gridCols = Math.ceil(CANVAS_WIDTH / HEATMAP_GRID_SIZE);
  const gridRows = Math.ceil(CANVAS_HEIGHT / HEATMAP_GRID_SIZE);

  heatmap.fill(0);
  unitHeatmap.clear();

  units.forEach((unit) => {
    if (!unit.isAlive) return;

    const cfg = UNIT_CONFIGS[unit.type];
    const threat = cfg.threatLevel;
    const gridX = Math.floor(unit.x / HEATMAP_GRID_SIZE);
    const gridY = Math.floor(unit.y / HEATMAP_GRID_SIZE);

    const influenceRadius = 3;
    for (let dx = -influenceRadius; dx <= influenceRadius; dx++) {
      for (let dy = -influenceRadius; dy <= influenceRadius; dy++) {
        const gx = gridX + dx;
        const gy = gridY + dy;
        if (gx >= 0 && gx < gridCols && gy >= 0 && gy < gridRows) {
          const dist = Math.sqrt(dx * dx + dy * dy);
          const falloff = Math.max(0, 1 - dist / influenceRadius);
          const idx = gy * gridCols + gx;
          heatmap[idx] += threat * falloff * 0.5;
        }
      }
    }

    unitHeatmap.set(unit.id, unit.x + unit.y * CANVAS_WIDTH);
  });
}

export class SimulationEngine {
  private config: EngineConfig;
  private state: EngineState;
  private bounds: WallBounds;
  private fireEvents: FireEvent[] = [];
  private lastUpdateTime: number = 0;
  private activeUnitsMapCache: Map<string, ActiveUnit> = new Map();
  private lastHeatmapUpdate: number = 0;

  constructor(config: EngineConfig) {
    this.config = config;
    this.state = createInitialEngineState(config.weapons, config.wallMaxHp);
    this.bounds = getWallBounds(config.wallHeightRatio);
  }

  reset(): void {
    this.state = createInitialEngineState(this.config.weapons, this.config.wallMaxHp);
    this.fireEvents = [];
    this.lastUpdateTime = 0;
    this.lastHeatmapUpdate = 0;
    this.activeUnitsMapCache.clear();
  }

  getState(): EngineState {
    return this.state;
  }

  getFireEvents(): FireEvent[] {
    return this.fireEvents;
  }

  step(deltaTime: number): void {
    if (deltaTime <= 0) return;

    const newTime = this.state.currentTime + deltaTime;
    const cappedDelta = Math.min(deltaTime, 0.1);
    const currentTime = this.state.currentTime;

    const aliveUnits = this.state.activeUnits;
    const aliveCount = aliveUnits.length;

    let writeIndex = 0;
    for (let i = 0; i < aliveCount; i++) {
      const u = aliveUnits[i];
      if (u.isAlive || (currentTime - (u.deathTime || 0) < 2)) {
        aliveUnits[writeIndex++] = u;
      }
    }
    aliveUnits.length = writeIndex;

    const waves = this.config.waves;
    const waveCount = waves.length;
    for (let i = 0; i < waveCount; i++) {
      const wave = waves[i];
      if (wave.startTime <= newTime && wave.startTime > currentTime - 0.001) {
        const newUnits = spawnUnitsForWave(
          wave,
          this.bounds,
          wave.startTime,
          this.state.spawnedUnitIds
        );
        for (let j = 0; j < newUnits.length; j++) {
          aliveUnits.push(newUnits[j]);
        }
      }
    }

    let wallDamageThisFrame = 0;
    const damageByWaveThisFrame = this.state.wallDamage.damageByWave;

    const activeUnits = this.state.activeUnits;
    const unitCount = activeUnits.length;

    for (let i = 0; i < unitCount; i++) {
      const unit = activeUnits[i];
      if (!unit.isAlive) continue;

      const cfg = UNIT_CONFIGS[unit.type];

      if (!unit.hasReachedWall) {
        const moveDistance = cfg.speed * cappedDelta;
        unit.x = Math.max(unit.targetX, unit.x - moveDistance);

        const trail = unit.trail;
        if (trail.length === 0 || currentTime - trail[trail.length - 1].time >= 0.15) {
          trail.push({ x: unit.x, y: unit.y, time: currentTime });
          if (trail.length > TRAIL_MAX_POINTS) {
            trail.shift();
          }
        }

        if (unit.x <= unit.targetX) {
          unit.hasReachedWall = true;
        }
      } else {
        const damage = cfg.damageToWallPerSecond * cappedDelta;
        wallDamageThisFrame += damage;
        damageByWaveThisFrame[unit.waveId] = (damageByWaveThisFrame[unit.waveId] || 0) + damage;
      }
    }

    if (wallDamageThisFrame > 0) {
      this.state.wallDamage.totalDamage += wallDamageThisFrame;
      this.state.wallDamage.currentHp = Math.max(0, this.state.wallDamage.currentHp - wallDamageThisFrame);
    }

    const activeUnitsMap = this.activeUnitsMapCache;
    activeUnitsMap.clear();
    for (let i = 0; i < unitCount; i++) {
      const u = activeUnits[i];
      activeUnitsMap.set(u.id, u);
    }

    const weapons = this.config.weapons;
    const weaponCount = weapons.length;
    const weaponStates = this.state.weaponStates;

    for (let i = 0; i < weaponCount; i++) {
      const weapon = weapons[i];
      const ws = weaponStates[weapon.id];
      if (!ws) continue;

      if (ws.isReloading) {
        if (newTime - ws.reloadStartTime >= weapon.reloadTime) {
          ws.isReloading = false;
          ws.currentAmmo = weapon.maxAmmo;
          ws.reloadStartTime = -1;
        }
        continue;
      }

      if (ws.currentAmmo <= 0) continue;

      const targetId = selectTarget(weapon, ws, activeUnits, this.bounds, newTime);
      ws.currentTargetId = targetId;

      if (!targetId) continue;

      const fireInterval = 1 / weapon.fireRate;
      if (newTime - ws.lastFireTime < fireInterval) continue;

      const target = activeUnitsMap.get(targetId);
      if (!target || !target.isAlive) continue;

      target.hp -= weapon.damage;
      this.state.totalDamageDealt += weapon.damage;

      if (target.hp <= 0) {
        target.isAlive = false;
        target.deathTime = newTime;
        this.state.unitsKilled++;
      }

      const weaponPos = weaponPixelPos(weapon, this.bounds);
      if (this.fireEvents.length > 200) {
        this.fireEvents.shift();
      }
      this.fireEvents.push({
        weaponId: weapon.id,
        targetId,
        time: newTime,
        damage: weapon.damage,
        fromX: weaponPos.x,
        fromY: weaponPos.y,
        toX: target.x,
        toY: target.y,
      });

      ws.currentAmmo--;
      ws.lastFireTime = newTime;

      if (ws.currentAmmo <= 0) {
        ws.isReloading = true;
        ws.reloadStartTime = newTime;
      }
    }

    if (newTime - this.lastHeatmapUpdate > 0.05) {
      updateHeatmap(
        this.state.heatmapData,
        this.state.unitHeatmap,
        activeUnits,
        this.bounds
      );
      this.lastHeatmapUpdate = newTime;
    }

    this.state.currentTime = newTime;
    this.lastUpdateTime = performance.now();
  }

  simulateTo(targetTime: number, fastMode: boolean = false): void {
    if (targetTime < 0) targetTime = 0;
    if (targetTime > this.config.totalDuration) targetTime = this.config.totalDuration;

    const maxStep = fastMode ? 0.2 : 0.05;
    let current = this.state.currentTime;

    if (targetTime < current) {
      this.reset();
      current = 0;
    }

    if (fastMode) {
      while (current < targetTime) {
        const delta = Math.min(maxStep, targetTime - current);
        this.fastStep(delta);
        current = this.state.currentTime;
      }
    } else {
      while (current < targetTime) {
        const delta = Math.min(maxStep, targetTime - current);
        this.step(delta);
        current = this.state.currentTime;
      }
    }
  }

  fastStep(deltaTime: number): void {
    if (deltaTime <= 0) return;

    const newTime = this.state.currentTime + deltaTime;
    const cappedDelta = Math.min(deltaTime, 0.5);
    const currentTime = this.state.currentTime;

    const aliveUnits = this.state.activeUnits;
    const aliveCount = aliveUnits.length;

    let writeIndex = 0;
    for (let i = 0; i < aliveCount; i++) {
      const u = aliveUnits[i];
      if (u.isAlive) {
        aliveUnits[writeIndex++] = u;
      }
    }
    aliveUnits.length = writeIndex;

    const waves = this.config.waves;
    const waveCount = waves.length;
    for (let i = 0; i < waveCount; i++) {
      const wave = waves[i];
      if (wave.startTime <= newTime && wave.startTime > currentTime - 0.001) {
        const newUnits = spawnUnitsForWave(
          wave,
          this.bounds,
          wave.startTime,
          this.state.spawnedUnitIds
        );
        for (let j = 0; j < newUnits.length; j++) {
          aliveUnits.push(newUnits[j]);
        }
      }
    }

    let wallDamageThisFrame = 0;
    const damageByWaveThisFrame = this.state.wallDamage.damageByWave;

    const activeUnits = this.state.activeUnits;
    const unitCount = activeUnits.length;

    for (let i = 0; i < unitCount; i++) {
      const unit = activeUnits[i];
      if (!unit.isAlive) continue;

      const cfg = UNIT_CONFIGS[unit.type];

      if (!unit.hasReachedWall) {
        const moveDistance = cfg.speed * cappedDelta;
        unit.x = Math.max(unit.targetX, unit.x - moveDistance);

        if (unit.x <= unit.targetX) {
          unit.hasReachedWall = true;
        }
      } else {
        const damage = cfg.damageToWallPerSecond * cappedDelta;
        wallDamageThisFrame += damage;
        damageByWaveThisFrame[unit.waveId] = (damageByWaveThisFrame[unit.waveId] || 0) + damage;
      }
    }

    if (wallDamageThisFrame > 0) {
      this.state.wallDamage.totalDamage += wallDamageThisFrame;
      this.state.wallDamage.currentHp = Math.max(0, this.state.wallDamage.currentHp - wallDamageThisFrame);
    }

    const activeUnitsMap = this.activeUnitsMapCache;
    activeUnitsMap.clear();
    for (let i = 0; i < unitCount; i++) {
      const u = activeUnits[i];
      activeUnitsMap.set(u.id, u);
    }

    const weapons = this.config.weapons;
    const weaponCount = weapons.length;
    const weaponStates = this.state.weaponStates;

    for (let i = 0; i < weaponCount; i++) {
      const weapon = weapons[i];
      const ws = weaponStates[weapon.id];
      if (!ws) continue;

      if (ws.isReloading) {
        if (newTime - ws.reloadStartTime >= weapon.reloadTime) {
          ws.isReloading = false;
          ws.currentAmmo = weapon.maxAmmo;
          ws.reloadStartTime = -1;
        }
        continue;
      }

      if (ws.currentAmmo <= 0) continue;

      const targetId = selectTarget(weapon, ws, activeUnits, this.bounds, newTime);
      ws.currentTargetId = targetId;

      if (!targetId) continue;

      const fireInterval = 1 / weapon.fireRate;
      if (newTime - ws.lastFireTime < fireInterval) continue;

      const target = activeUnitsMap.get(targetId);
      if (!target || !target.isAlive) continue;

      target.hp -= weapon.damage;
      this.state.totalDamageDealt += weapon.damage;

      if (target.hp <= 0) {
        target.isAlive = false;
        target.deathTime = newTime;
        this.state.unitsKilled++;
      }

      ws.currentAmmo--;
      ws.lastFireTime = newTime;

      if (ws.currentAmmo <= 0) {
        ws.isReloading = true;
        ws.reloadStartTime = newTime;
      }
    }

    if (newTime - this.lastHeatmapUpdate > 0.2) {
      updateHeatmap(
        this.state.heatmapData,
        this.state.unitHeatmap,
        activeUnits,
        this.bounds
      );
      this.lastHeatmapUpdate = newTime;
    }

    this.state.currentTime = newTime;
  }

  computeStats(): SimulationStats {
    const weaponDPS: Record<string, number> = {};
    const ammoStatus: Record<string, { current: number; max: number; isReloading: boolean }> = {};

    this.config.weapons.forEach((w) => {
      weaponDPS[w.id] = w.fireRate * w.damage;
      const ws = this.state.weaponStates[w.id];
      if (ws) {
        ammoStatus[w.id] = {
          current: ws.currentAmmo,
          max: w.maxAmmo,
          isReloading: ws.isReloading,
        };
      }
    });

    let highestThreatId: string | null = null;
    let highestThreatValue = 0;

    this.state.activeUnits.forEach((unit) => {
      if (!unit.isAlive) return;
      const threat = calculateThreatLevel(unit, this.bounds, this.state.currentTime);
      if (threat > highestThreatValue) {
        highestThreatValue = threat;
        highestThreatId = unit.id;
      }
    });

    const waveStats: Record<string, { unitsSpawned: number; unitsKilled: number; damageDealt: number }> = {};
    this.config.waves.forEach((wave) => {
      const waveUnits = this.state.activeUnits.filter((u) => u.waveId === wave.id);
      const killed = waveUnits.filter((u) => !u.isAlive).length;
      waveStats[wave.id] = {
        unitsSpawned: waveUnits.length,
        unitsKilled: killed,
        damageDealt: this.state.wallDamage.damageByWave[wave.id] || 0,
      };
    });

    const aliveUnits = this.state.activeUnits.filter((u) => u.isAlive);
    const totalSpawned = this.state.spawnedUnitIds.size;

    const criticalWaves = this.config.waves
      .filter((w) => {
        const stats = waveStats[w.id];
        return stats && stats.unitsSpawned > 0 && stats.unitsKilled < stats.unitsSpawned * 0.5;
      })
      .map((w) => w.id);

    return {
      coveragePercent: 0,
      totalDPS: Object.values(weaponDPS).reduce((a, b) => a + b, 0),
      weaponDPS,
      estimatedWallHpRemaining: this.state.wallDamage.currentHp,
      unitsRemaining: aliveUnits.length,
      totalUnitsSpawned: totalSpawned,
      totalUnitsKilled: this.state.unitsKilled,
      waveStats,
      ammoStatus,
      threatAssessment: {
        highestThreatUnitId: highestThreatId,
        highestThreatValue,
        criticalWaves,
      },
    };
  }

  getBounds(): WallBounds {
    return this.bounds;
  }

  static manualVerification(
    config: EngineConfig,
    targetTime: number
  ): { expectedUnits: number; expectedDamage: number; deviation: number } {
    let expectedUnits = 0;
    let expectedDamage = 0;

    config.waves.forEach((wave) => {
      if (wave.startTime <= targetTime) {
        let waveUnits = 0;
        wave.units.forEach((u) => {
          waveUnits += u.count;
          const cfg = UNIT_CONFIGS[u.type];
          const travelTime = (CANVAS_WIDTH + SPAWN_X_OFFSET - (CANVAS_WIDTH * 0.40 - WALL_HIT_X_OFFSET)) / cfg.speed;
          const attackDuration = Math.max(0, targetTime - wave.startTime - travelTime);
          expectedDamage += u.count * cfg.damageToWallPerSecond * attackDuration;
        });
        expectedUnits += waveUnits;
      }
    });

    return {
      expectedUnits,
      expectedDamage,
      deviation: 0,
    };
  }
}

export function computeSimulation(
  weapons: Weapon[],
  waves: Wave[],
  wallHeightRatio: number,
  wallMaxHp: number,
  totalDuration: number,
  targetTime: number
): EngineResult {
  const engine = new SimulationEngine({
    weapons,
    waves,
    wallHeightRatio,
    wallMaxHp,
    totalDuration,
  });

  engine.simulateTo(targetTime);

  return {
    state: engine.getState(),
    stats: engine.computeStats(),
    fireEvents: engine.getFireEvents(),
  };
}
