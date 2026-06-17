import { create } from 'zustand';
import { DefenseScheme, Weapon, AttackUnit, WeaponType, AttackType, WEAPON_CONFIGS, ATTACK_CONFIGS } from '@/types';

const uid = () => Math.random().toString(36).slice(2, 10);

function createDefaultScheme(): DefenseScheme {
  const now = Date.now();
  return {
    name: '默认方案',
    createdAt: now,
    updatedAt: now,
    wallHeight: 70,
    wallWidth: 100,
    weapons: [
      {
        id: uid(),
        type: 'crossbow',
        x: 25,
        y: 50,
        range: WEAPON_CONFIGS.crossbow.defaultRange,
        fireRate: WEAPON_CONFIGS.crossbow.defaultFireRate,
        damage: WEAPON_CONFIGS.crossbow.defaultDamage,
        angle: WEAPON_CONFIGS.crossbow.defaultAngle,
        spread: WEAPON_CONFIGS.crossbow.defaultSpread,
      },
      {
        id: uid(),
        type: 'jiche',
        x: 55,
        y: 50,
        range: WEAPON_CONFIGS.jiche.defaultRange,
        fireRate: WEAPON_CONFIGS.jiche.defaultFireRate,
        damage: WEAPON_CONFIGS.jiche.defaultDamage,
        angle: WEAPON_CONFIGS.jiche.defaultAngle,
        spread: WEAPON_CONFIGS.jiche.defaultSpread,
      },
      {
        id: uid(),
        type: 'zhuanshe',
        x: 80,
        y: 50,
        range: WEAPON_CONFIGS.zhuanshe.defaultRange,
        fireRate: WEAPON_CONFIGS.zhuanshe.defaultFireRate,
        damage: WEAPON_CONFIGS.zhuanshe.defaultDamage,
        angle: WEAPON_CONFIGS.zhuanshe.defaultAngle,
        spread: WEAPON_CONFIGS.zhuanshe.defaultSpread,
      },
    ],
    attacks: [
      { id: uid(), type: 'ladder', position: 75, height: 0.85, hp: ATTACK_CONFIGS.ladder.defaultHp },
      { id: uid(), type: 'battering_ram', position: 10, height: 0.25, hp: ATTACK_CONFIGS.battering_ram.defaultHp },
      { id: uid(), type: 'mound', position: 55, height: 0.6, hp: ATTACK_CONFIGS.mound.defaultHp },
    ],
  };
}

interface DefenseState {
  scheme: DefenseScheme;
  selectedWeaponId: string | null;
  setScheme: (s: DefenseScheme) => void;
  updateScheme: (patch: Partial<DefenseScheme>) => void;
  addWeapon: (type: WeaponType, xPercent: number, yPercent: number) => void;
  removeWeapon: (id: string) => void;
  updateWeapon: (id: string, patch: Partial<Weapon>) => void;
  selectWeapon: (id: string | null) => void;
  addAttack: (type: AttackType) => void;
  removeAttack: (id: string) => void;
  updateAttack: (id: string, patch: Partial<AttackUnit>) => void;
  resetScheme: () => void;
}

export const useDefenseStore = create<DefenseState>((set, get) => ({
  scheme: createDefaultScheme(),
  selectedWeaponId: null,

  setScheme: (s) => set({ scheme: { ...s }, selectedWeaponId: null }),
  updateScheme: (patch) =>
    set((state) => ({ scheme: { ...state.scheme, ...patch, updatedAt: Date.now() } })),

  addWeapon: (type, xPercent, yPercent) => {
    const cfg = WEAPON_CONFIGS[type];
    const weapon: Weapon = {
      id: uid(),
      type,
      x: xPercent,
      y: yPercent,
      range: cfg.defaultRange,
      fireRate: cfg.defaultFireRate,
      damage: cfg.defaultDamage,
      angle: cfg.defaultAngle,
      spread: cfg.defaultSpread,
    };
    set((state) => ({
      scheme: {
        ...state.scheme,
        weapons: [...state.scheme.weapons, weapon],
        updatedAt: Date.now(),
      },
      selectedWeaponId: weapon.id,
    }));
  },

  removeWeapon: (id) =>
    set((state) => ({
      scheme: {
        ...state.scheme,
        weapons: state.scheme.weapons.filter((w) => w.id !== id),
        updatedAt: Date.now(),
      },
      selectedWeaponId: state.selectedWeaponId === id ? null : state.selectedWeaponId,
    })),

  updateWeapon: (id, patch) =>
    set((state) => ({
      scheme: {
        ...state.scheme,
        weapons: state.scheme.weapons.map((w) => (w.id === id ? { ...w, ...patch } : w)),
        updatedAt: Date.now(),
      },
    })),

  selectWeapon: (id) => set({ selectedWeaponId: id }),

  addAttack: (type) => {
    const cfg = ATTACK_CONFIGS[type];
    const positions = get().scheme.attacks.filter((a) => a.type === type).length;
    const attack: AttackUnit = {
      id: uid(),
      type,
      position: Math.min(95, 10 + positions * 25),
      height: cfg.defaultHeight,
      hp: cfg.defaultHp,
    };
    set((state) => ({
      scheme: {
        ...state.scheme,
        attacks: [...state.scheme.attacks, attack],
        updatedAt: Date.now(),
      },
    }));
  },

  removeAttack: (id) =>
    set((state) => ({
      scheme: {
        ...state.scheme,
        attacks: state.scheme.attacks.filter((a) => a.id !== id),
        updatedAt: Date.now(),
      },
    })),

  updateAttack: (id, patch) =>
    set((state) => ({
      scheme: {
        ...state.scheme,
        attacks: state.scheme.attacks.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        updatedAt: Date.now(),
      },
    })),

  resetScheme: () => set({ scheme: createDefaultScheme(), selectedWeaponId: null }),
}));
