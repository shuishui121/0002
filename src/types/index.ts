export type WeaponType = 'crossbow' | 'jiche' | 'zhuanshe';
export type UnitType = 'infantry' | 'archer' | 'ladder' | 'battering_ram';

export interface Weapon {
  id: string;
  type: WeaponType;
  x: number;
  y: number;
  range: number;
  fireRate: number;
  damage: number;
  angle: number;
  spread: number;
  maxAmmo: number;
  reloadTime: number;
}

export interface UnitConfig {
  label: string;
  color: string;
  dashColor: string;
  defaultHp: number;
  speed: number;
  wallDamage: number;
  weaponDamage: number;
  threatLevel: number;
  width: number;
  height: number;
  icon: string;
  damageToWallPerSecond: number;
}

export const UNIT_CONFIGS: Record<UnitType, UnitConfig> = {
  infantry: {
    label: '步兵',
    color: '#8b4513',
    dashColor: '#cd853f',
    defaultHp: 100,
    speed: 25,
    wallDamage: 5,
    weaponDamage: 8,
    threatLevel: 1,
    width: 12,
    height: 18,
    icon: '⚔️',
    damageToWallPerSecond: 3,
  },
  archer: {
    label: '弓箭手',
    color: '#228b22',
    dashColor: '#90ee90',
    defaultHp: 60,
    speed: 20,
    wallDamage: 2,
    weaponDamage: 15,
    threatLevel: 3,
    width: 10,
    height: 16,
    icon: '🏹',
    damageToWallPerSecond: 0.5,
  },
  ladder: {
    label: '云梯兵',
    color: '#daa520',
    dashColor: '#ffd700',
    defaultHp: 80,
    speed: 18,
    wallDamage: 15,
    weaponDamage: 5,
    threatLevel: 4,
    width: 14,
    height: 20,
    icon: '🪜',
    damageToWallPerSecond: 8,
  },
  battering_ram: {
    label: '冲车队',
    color: '#4a4a4a',
    dashColor: '#808080',
    defaultHp: 300,
    speed: 10,
    wallDamage: 50,
    weaponDamage: 20,
    threatLevel: 5,
    width: 24,
    height: 22,
    icon: '🛡️',
    damageToWallPerSecond: 25,
  },
};

export interface WaveUnit {
  type: UnitType;
  count: number;
}

export interface Wave {
  id: string;
  name: string;
  startTime: number;
  units: WaveUnit[];
  yPosition: number;
}

export interface Timeline {
  waves: Wave[];
  zoom: number;
  panOffset: number;
  totalDuration: number;
}

export interface ActiveUnit {
  id: string;
  type: UnitType;
  waveId: string;
  spawnTime: number;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  targetX: number;
  isAlive: boolean;
  hasReachedWall: boolean;
  deathTime: number | null;
  trail: { x: number; y: number; time: number }[];
  currentLane: number;
}

export interface WeaponState {
  weaponId: string;
  currentAmmo: number;
  lastFireTime: number;
  isReloading: boolean;
  reloadStartTime: number;
  currentTargetId: string | null;
}

export interface WallDamage {
  totalDamage: number;
  currentHp: number;
  maxHp: number;
  damageByWave: Record<string, number>;
}

export interface SimulationState {
  isPlaying: boolean;
  currentTime: number;
  speed: number;
  activeUnits: ActiveUnit[];
  weaponStates: Record<string, WeaponState>;
  wallDamage: WallDamage;
  unitsKilled: number;
  totalDamageDealt: number;
  heatmapData: Float32Array;
  unitHeatmap: Map<string, number>;
}

export interface DefenseScheme {
  id?: number;
  name: string;
  createdAt: number;
  updatedAt: number;
  wallHeight: number;
  wallWidth: number;
  wallMaxHp: number;
  weapons: Weapon[];
  timeline: Timeline;
}

export interface SimulationStats {
  coveragePercent: number;
  totalDPS: number;
  weaponDPS: Record<string, number>;
  estimatedWallHpRemaining: number;
  unitsRemaining: number;
  totalUnitsSpawned: number;
  totalUnitsKilled: number;
  waveStats: Record<string, { unitsSpawned: number; unitsKilled: number; damageDealt: number }>;
  ammoStatus: Record<string, { current: number; max: number; isReloading: boolean }>;
  threatAssessment: {
    highestThreatUnitId: string | null;
    highestThreatValue: number;
    criticalWaves: string[];
  };
}

export interface WeaponConfig {
  label: string;
  color: string;
  defaultRange: number;
  defaultFireRate: number;
  defaultDamage: number;
  defaultSpread: number;
  defaultAngle: number;
  rangeMin: number;
  rangeMax: number;
  fireRateMin: number;
  fireRateMax: number;
  damageMin: number;
  damageMax: number;
  costPerRange: number;
  costPerFireRate: number;
  costPerDamage: number;
  spaceOccupancy: number;
  defaultAmmo: number;
  defaultMaxAmmo: number;
  defaultReloadTime: number;
}

export const WEAPON_CONFIGS: Record<WeaponType, WeaponConfig> = {
  crossbow: {
    label: '连弩车',
    color: '#4a7c59',
    defaultRange: 220,
    defaultFireRate: 4,
    defaultDamage: 12,
    defaultSpread: 40,
    defaultAngle: 30,
    rangeMin: 80,
    rangeMax: 300,
    fireRateMin: 1,
    fireRateMax: 10,
    damageMin: 5,
    damageMax: 30,
    costPerRange: 2,
    costPerFireRate: 15,
    costPerDamage: 8,
    spaceOccupancy: 2,
    defaultAmmo: 50,
    defaultMaxAmmo: 50,
    defaultReloadTime: 8,
  },
  jiche: {
    label: '籍车',
    color: '#555555',
    defaultRange: 180,
    defaultFireRate: 1.5,
    defaultDamage: 45,
    defaultSpread: 25,
    defaultAngle: 45,
    rangeMin: 60,
    rangeMax: 250,
    fireRateMin: 0.5,
    fireRateMax: 4,
    damageMin: 20,
    damageMax: 100,
    costPerRange: 3,
    costPerFireRate: 40,
    costPerDamage: 5,
    spaceOccupancy: 4,
    defaultAmmo: 20,
    defaultMaxAmmo: 20,
    defaultReloadTime: 15,
  },
  zhuanshe: {
    label: '转射机',
    color: '#d4600a',
    defaultRange: 200,
    defaultFireRate: 2,
    defaultDamage: 25,
    defaultSpread: 90,
    defaultAngle: 60,
    rangeMin: 70,
    rangeMax: 280,
    fireRateMin: 0.8,
    fireRateMax: 6,
    damageMin: 10,
    damageMax: 70,
    costPerRange: 2.5,
    costPerFireRate: 25,
    costPerDamage: 6,
    spaceOccupancy: 3,
    defaultAmmo: 30,
    defaultMaxAmmo: 30,
    defaultReloadTime: 10,
  },
};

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

export const CANVAS_WIDTH = 900;
export const CANVAS_HEIGHT = 500;
export const WALL_LEFT_RATIO = 0.30;
export const WALL_RIGHT_RATIO = 0.40;
export const SPAWN_X_OFFSET = 80;
export const WALL_HIT_X_OFFSET = 20;
export const TIMELINE_HEIGHT = 200;
export const TIMELANE_HEIGHT = 40;
export const HEATMAP_GRID_SIZE = 10;
export const TRAIL_MAX_POINTS = 50;
export const MAX_UNITS_PER_LANE = 8;
export const LANE_SPACING = 25;
