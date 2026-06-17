import { create } from 'zustand';
import {
  DefenseScheme,
  Weapon,
  WeaponType,
  WEAPON_CONFIGS,
  Wave,
  Timeline,
  SimulationState,
  UnitType,
  WaveUnit,
  CANVAS_HEIGHT,
  WallDamage,
} from '@/types';

const uid = () => Math.random().toString(36).slice(2, 10);

function createDefaultTimeline(): Timeline {
  return {
    waves: [],
    zoom: 1,
    panOffset: 0,
    totalDuration: 300,
  };
}

function createDefaultWeapon(type: WeaponType, xPercent: number, yPercent: number): Weapon {
  const cfg = WEAPON_CONFIGS[type];
  return {
    id: uid(),
    type,
    x: xPercent,
    y: yPercent,
    range: cfg.defaultRange,
    fireRate: cfg.defaultFireRate,
    damage: cfg.defaultDamage,
    angle: cfg.defaultAngle,
    spread: cfg.defaultSpread,
    maxAmmo: cfg.defaultMaxAmmo,
    reloadTime: cfg.defaultReloadTime,
  };
}

function createDefaultScheme(): DefenseScheme {
  const now = Date.now();
  return {
    name: '默认方案',
    createdAt: now,
    updatedAt: now,
    wallHeight: 70,
    wallWidth: 100,
    wallMaxHp: 5000,
    weapons: [
      createDefaultWeapon('crossbow', 25, 50),
      createDefaultWeapon('jiche', 55, 50),
      createDefaultWeapon('zhuanshe', 80, 50),
    ],
    timeline: createDefaultTimeline(),
  };
}

function createInitialSimulationState(): SimulationState {
  return {
    isPlaying: false,
    currentTime: 0,
    speed: 1,
    activeUnits: [],
    weaponStates: {},
    wallDamage: {
      totalDamage: 0,
      currentHp: 5000,
      maxHp: 5000,
      damageByWave: {},
    },
    unitsKilled: 0,
    totalDamageDealt: 0,
    heatmapData: new Float32Array(),
    unitHeatmap: new Map(),
  };
}

interface DefenseState {
  scheme: DefenseScheme;
  selectedWeaponId: string | null;
  selectedWaveId: string | null;
  simulationState: SimulationState;
  isDraggingWave: boolean;
  dragOffset: { x: number; y: number };
  setScheme: (s: DefenseScheme) => void;
  updateScheme: (patch: Partial<DefenseScheme>) => void;
  addWeapon: (type: WeaponType, xPercent: number, yPercent: number) => void;
  removeWeapon: (id: string) => void;
  updateWeapon: (id: string, patch: Partial<Weapon>) => void;
  selectWeapon: (id: string | null) => void;
  addWave: (startTime?: number, units?: WaveUnit[]) => void;
  removeWave: (id: string) => void;
  updateWave: (id: string, patch: Partial<Wave>) => void;
  reorderWaves: (waveId: string, targetIndex: number, newStartTime?: number) => void;
  selectWave: (id: string | null) => void;
  updateWaveUnitCount: (waveId: string, unitType: UnitType, count: number) => void;
  setTimelineZoom: (zoom: number) => void;
  setTimelinePan: (offset: number) => void;
  setSimulationPlaying: (isPlaying: boolean) => void;
  setSimulationTime: (time: number) => void;
  setSimulationSpeed: (speed: number) => void;
  updateSimulationState: (patch: Partial<SimulationState>) => void;
  resetSimulation: () => void;
  setWallMaxHp: (hp: number) => void;
  resetScheme: () => void;
  setDraggingWave: (dragging: boolean, offset?: { x: number; y: number }) => void;
  generateDemoWaves: () => void;
}

export const useDefenseStore = create<DefenseState>((set, get) => ({
  scheme: createDefaultScheme(),
  selectedWeaponId: null,
  selectedWaveId: null,
  simulationState: createInitialSimulationState(),
  isDraggingWave: false,
  dragOffset: { x: 0, y: 0 },

  setScheme: (s) =>
    set({
      scheme: { ...s },
      selectedWeaponId: null,
      selectedWaveId: null,
      simulationState: {
        ...createInitialSimulationState(),
        wallDamage: {
          totalDamage: 0,
          currentHp: s.wallMaxHp,
          maxHp: s.wallMaxHp,
          damageByWave: {},
        },
      },
    }),

  updateScheme: (patch) =>
    set((state) => ({ scheme: { ...state.scheme, ...patch, updatedAt: Date.now() } })),

  addWeapon: (type, xPercent, yPercent) => {
    const weapon = createDefaultWeapon(type, xPercent, yPercent);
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
    set((state) => {
      const newWeaponStates = { ...state.simulationState.weaponStates };
      delete newWeaponStates[id];
      return {
        scheme: {
          ...state.scheme,
          weapons: state.scheme.weapons.filter((w) => w.id !== id),
          updatedAt: Date.now(),
        },
        selectedWeaponId: state.selectedWeaponId === id ? null : state.selectedWeaponId,
        simulationState: {
          ...state.simulationState,
          weaponStates: newWeaponStates,
        },
      };
    }),

  updateWeapon: (id, patch) =>
    set((state) => {
      const updatedWeapons = state.scheme.weapons.map((w) =>
        w.id === id ? { ...w, ...patch } : w
      );
      const updatedWeapon = updatedWeapons.find((w) => w.id === id);
      const newWeaponStates = { ...state.simulationState.weaponStates };
      if (updatedWeapon && newWeaponStates[id]) {
        newWeaponStates[id] = {
          ...newWeaponStates[id],
          currentAmmo: updatedWeapon.maxAmmo,
        };
      }
      return {
        scheme: {
          ...state.scheme,
          weapons: updatedWeapons,
          updatedAt: Date.now(),
        },
        simulationState: {
          ...state.simulationState,
          weaponStates: newWeaponStates,
        },
      };
    }),

  selectWeapon: (id) => set({ selectedWeaponId: id, selectedWaveId: null }),

  addWave: (startTime, units) => {
    const waves = get().scheme.timeline.waves;
    const maxStartTime = waves.length > 0 ? Math.max(...waves.map((w) => w.startTime)) : 0;
    const newStartTime = startTime ?? maxStartTime + 30;
    const waveIndex = waves.length;
    const yPos = 10 + waveIndex * 50;

    const newWave: Wave = {
      id: uid(),
      name: `波次 ${waves.length + 1}`,
      startTime: newStartTime,
      units: units ?? [
        { type: 'infantry', count: 10 },
        { type: 'archer', count: 5 },
      ],
      yPosition: yPos,
    };

    set((state) => ({
      scheme: {
        ...state.scheme,
        timeline: {
          ...state.scheme.timeline,
          waves: [...state.scheme.timeline.waves, newWave],
        },
        updatedAt: Date.now(),
      },
      selectedWaveId: newWave.id,
    }));
  },

  removeWave: (id) =>
    set((state) => {
      const newWallDamage = { ...state.simulationState.wallDamage };
      delete newWallDamage.damageByWave[id];
      return {
        scheme: {
          ...state.scheme,
          timeline: {
            ...state.scheme.timeline,
            waves: state.scheme.timeline.waves.filter((w) => w.id !== id),
          },
          updatedAt: Date.now(),
        },
        selectedWaveId: state.selectedWaveId === id ? null : state.selectedWaveId,
        simulationState: {
          ...state.simulationState,
          wallDamage: newWallDamage,
          activeUnits: state.simulationState.activeUnits.filter((u) => u.waveId !== id),
        },
      };
    }),

  updateWave: (id, patch) =>
    set((state) => ({
      scheme: {
        ...state.scheme,
        timeline: {
          ...state.scheme.timeline,
          waves: state.scheme.timeline.waves.map((w) =>
            w.id === id ? { ...w, ...patch } : w
          ),
        },
        updatedAt: Date.now(),
      },
    })),

  reorderWaves: (waveId, targetIndex, newStartTime) => {
    const waves = [...get().scheme.timeline.waves];
    const sourceIndex = waves.findIndex((w) => w.id === waveId);
    if (sourceIndex === -1) return;

    const [movedWave] = waves.splice(sourceIndex, 1);
    waves.splice(targetIndex, 0, movedWave);

    const reorderedWaves = waves.map((w, i) => ({
      ...w,
      yPosition: 10 + i * 50,
      startTime: newStartTime !== undefined && w.id === waveId ? newStartTime : w.startTime,
    }));

    set((state) => ({
      scheme: {
        ...state.scheme,
        timeline: {
          ...state.scheme.timeline,
          waves: reorderedWaves,
        },
        updatedAt: Date.now(),
      },
    }));
  },

  selectWave: (id) => set({ selectedWaveId: id, selectedWeaponId: null }),

  updateWaveUnitCount: (waveId, unitType, count) =>
    set((state) => ({
      scheme: {
        ...state.scheme,
        timeline: {
          ...state.scheme.timeline,
          waves: state.scheme.timeline.waves.map((w) => {
            if (w.id !== waveId) return w;
            const existingUnit = w.units.find((u) => u.type === unitType);
            if (count <= 0) {
              return {
                ...w,
                units: w.units.filter((u) => u.type !== unitType),
              };
            }
            if (existingUnit) {
              return {
                ...w,
                units: w.units.map((u) =>
                  u.type === unitType ? { ...u, count } : u
                ),
              };
            }
            return {
              ...w,
              units: [...w.units, { type: unitType, count }],
            };
          }),
        },
        updatedAt: Date.now(),
      },
    })),

  setTimelineZoom: (zoom) =>
    set((state) => ({
      scheme: {
        ...state.scheme,
        timeline: { ...state.scheme.timeline, zoom: Math.max(0.25, Math.min(4, zoom)) },
        updatedAt: Date.now(),
      },
    })),

  setTimelinePan: (offset) =>
    set((state) => ({
      scheme: {
        ...state.scheme,
        timeline: { ...state.scheme.timeline, panOffset: Math.max(0, offset) },
        updatedAt: Date.now(),
      },
    })),

  setSimulationPlaying: (isPlaying) =>
    set((state) => ({
      simulationState: { ...state.simulationState, isPlaying },
    })),

  setSimulationTime: (time) =>
    set((state) => ({
      simulationState: {
        ...state.simulationState,
        currentTime: Math.max(0, Math.min(state.scheme.timeline.totalDuration, time)),
      },
    })),

  setSimulationSpeed: (speed) =>
    set((state) => ({
      simulationState: { ...state.simulationState, speed: Math.max(0.25, Math.min(8, speed)) },
    })),

  updateSimulationState: (patch) =>
    set((state) => ({
      simulationState: { ...state.simulationState, ...patch },
    })),

  resetSimulation: () =>
    set((state) => {
      const weaponStates: Record<string, typeof state.simulationState.weaponStates[string]> = {};
      state.scheme.weapons.forEach((w) => {
        weaponStates[w.id] = {
          weaponId: w.id,
          currentAmmo: w.maxAmmo,
          lastFireTime: -1,
          isReloading: false,
          reloadStartTime: -1,
          currentTargetId: null,
        };
      });
      return {
        simulationState: {
          ...createInitialSimulationState(),
          weaponStates,
          wallDamage: {
            totalDamage: 0,
            currentHp: state.scheme.wallMaxHp,
            maxHp: state.scheme.wallMaxHp,
            damageByWave: {},
          },
        },
      };
    }),

  setWallMaxHp: (hp) =>
    set((state) => ({
      scheme: {
        ...state.scheme,
        wallMaxHp: hp,
        updatedAt: Date.now(),
      },
      simulationState: {
        ...state.simulationState,
        wallDamage: {
          ...state.simulationState.wallDamage,
          currentHp: hp,
          maxHp: hp,
        },
      },
    })),

  resetScheme: () => {
    const defaultScheme = createDefaultScheme();
    const weaponStates: Record<string, ReturnType<typeof createInitialSimulationState>['weaponStates'][string]> = {};
    defaultScheme.weapons.forEach((w) => {
      weaponStates[w.id] = {
        weaponId: w.id,
        currentAmmo: w.maxAmmo,
        lastFireTime: -1,
        isReloading: false,
        reloadStartTime: -1,
        currentTargetId: null,
      };
    });
    set({
      scheme: defaultScheme,
      selectedWeaponId: null,
      selectedWaveId: null,
      simulationState: {
        ...createInitialSimulationState(),
        weaponStates,
        wallDamage: {
          totalDamage: 0,
          currentHp: defaultScheme.wallMaxHp,
          maxHp: defaultScheme.wallMaxHp,
          damageByWave: {},
        },
      },
    });
  },

  setDraggingWave: (dragging, offset) =>
    set({ isDraggingWave: dragging, dragOffset: offset ?? { x: 0, y: 0 } }),

  generateDemoWaves: () => {
    const now = Date.now();
    const demoWaves: Wave[] = [
      {
        id: uid(),
        name: '先锋试探',
        startTime: 0,
        units: [
          { type: 'infantry', count: 15 },
          { type: 'archer', count: 8 },
        ],
        yPosition: 10,
      },
      {
        id: uid(),
        name: '步兵压制',
        startTime: 40,
        units: [
          { type: 'infantry', count: 25 },
          { type: 'archer', count: 12 },
        ],
        yPosition: 60,
      },
      {
        id: uid(),
        name: '云梯初上',
        startTime: 90,
        units: [
          { type: 'infantry', count: 20 },
          { type: 'archer', count: 10 },
          { type: 'ladder', count: 5 },
        ],
        yPosition: 110,
      },
      {
        id: uid(),
        name: '密集冲锋',
        startTime: 140,
        units: [
          { type: 'infantry', count: 40 },
          { type: 'archer', count: 15 },
          { type: 'ladder', count: 8 },
        ],
        yPosition: 160,
      },
      {
        id: uid(),
        name: '冲车破城',
        startTime: 200,
        units: [
          { type: 'infantry', count: 30 },
          { type: 'archer', count: 20 },
          { type: 'battering_ram', count: 3 },
        ],
        yPosition: 210,
      },
      {
        id: uid(),
        name: '全面进攻',
        startTime: 260,
        units: [
          { type: 'infantry', count: 50 },
          { type: 'archer', count: 25 },
          { type: 'ladder', count: 12 },
          { type: 'battering_ram', count: 5 },
        ],
        yPosition: 260,
      },
      {
        id: uid(),
        name: '疲兵骚扰',
        startTime: 320,
        units: [
          { type: 'infantry', count: 20 },
          { type: 'archer', count: 15 },
        ],
        yPosition: 310,
      },
      {
        id: uid(),
        name: '云梯主攻',
        startTime: 370,
        units: [
          { type: 'infantry', count: 35 },
          { type: 'archer', count: 20 },
          { type: 'ladder', count: 15 },
        ],
        yPosition: 360,
      },
      {
        id: uid(),
        name: '冲车集群',
        startTime: 430,
        units: [
          { type: 'infantry', count: 40 },
          { type: 'archer', count: 20 },
          { type: 'battering_ram', count: 8 },
        ],
        yPosition: 410,
      },
      {
        id: uid(),
        name: '最终总攻',
        startTime: 500,
        units: [
          { type: 'infantry', count: 60 },
          { type: 'archer', count: 30 },
          { type: 'ladder', count: 18 },
          { type: 'battering_ram', count: 10 },
        ],
        yPosition: 460,
      },
    ];

    set((state) => ({
      scheme: {
        ...state.scheme,
        timeline: {
          ...state.scheme.timeline,
          waves: demoWaves,
          totalDuration: 600,
        },
        updatedAt: now,
      },
      selectedWaveId: null,
    }));
    get().resetSimulation();
  },
}));
