export type WeaponType = 'crossbow' | 'jiche' | 'zhuanshe';
export type AttackType = 'ladder' | 'battering_ram' | 'mound';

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
}

export interface AttackUnit {
  id: string;
  type: AttackType;
  position: number;
  height: number;
  hp: number;
}

export interface DefenseScheme {
  id?: number;
  name: string;
  createdAt: number;
  updatedAt: number;
  wallHeight: number;
  wallWidth: number;
  weapons: Weapon[];
  attacks: AttackUnit[];
}

export interface SimulationStats {
  coveragePercent: number;
  totalDPS: number;
  weaponDPS: Record<string, number>;
  breakthroughTime: Record<AttackType, number>;
  attackBreakdown: Record<string, { time: number; dps: number }>;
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
  },
};

export interface AttackConfig {
  label: string;
  color: string;
  defaultHp: number;
  defaultHeight: number;
  icon: string;
}

export const ATTACK_CONFIGS: Record<AttackType, AttackConfig> = {
  ladder: {
    label: '云梯',
    color: '#8b6914',
    defaultHp: 200,
    defaultHeight: 0.85,
    icon: '🪜',
  },
  battering_ram: {
    label: '冲车',
    color: '#5a3a1a',
    defaultHp: 500,
    defaultHeight: 0.25,
    icon: '🛡️',
  },
  mound: {
    label: '土山',
    color: '#7a5c3a',
    defaultHp: 800,
    defaultHeight: 0.6,
    icon: '⛰️',
  },
};

export const CANVAS_WIDTH = 900;
export const CANVAS_HEIGHT = 500;
export const WALL_LEFT_RATIO = 0.30;
export const WALL_RIGHT_RATIO = 0.40;
