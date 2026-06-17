import { SimulationEngine, EngineConfig } from './simulationEngine';
import {
  Wave,
  UnitType,
  UNIT_CONFIGS,
  CANVAS_WIDTH,
  WALL_RIGHT_RATIO,
  WALL_HIT_X_OFFSET,
  SPAWN_X_OFFSET,
  WEAPON_CONFIGS,
} from '@/types';

const uid = () => Math.random().toString(36).slice(2, 10);

function generateDemoWaves(): Wave[] {
  return [
    { id: uid(), name: '先锋试探', startTime: 0, units: [{ type: 'infantry', count: 15 }, { type: 'archer', count: 8 }], yPosition: 10 },
    { id: uid(), name: '步兵压制', startTime: 40, units: [{ type: 'infantry', count: 25 }, { type: 'archer', count: 12 }], yPosition: 60 },
    { id: uid(), name: '云梯初上', startTime: 90, units: [{ type: 'infantry', count: 20 }, { type: 'archer', count: 10 }, { type: 'ladder', count: 5 }], yPosition: 110 },
    { id: uid(), name: '密集冲锋', startTime: 140, units: [{ type: 'infantry', count: 40 }, { type: 'archer', count: 15 }, { type: 'ladder', count: 8 }], yPosition: 160 },
    { id: uid(), name: '冲车破城', startTime: 200, units: [{ type: 'infantry', count: 30 }, { type: 'archer', count: 20 }, { type: 'battering_ram', count: 3 }], yPosition: 210 },
    { id: uid(), name: '全面进攻', startTime: 260, units: [{ type: 'infantry', count: 50 }, { type: 'archer', count: 25 }, { type: 'ladder', count: 12 }, { type: 'battering_ram', count: 5 }], yPosition: 260 },
    { id: uid(), name: '疲兵骚扰', startTime: 320, units: [{ type: 'infantry', count: 20 }, { type: 'archer', count: 15 }], yPosition: 310 },
    { id: uid(), name: '云梯主攻', startTime: 370, units: [{ type: 'infantry', count: 35 }, { type: 'archer', count: 20 }, { type: 'ladder', count: 15 }], yPosition: 360 },
    { id: uid(), name: '冲车集群', startTime: 430, units: [{ type: 'infantry', count: 40 }, { type: 'archer', count: 20 }, { type: 'battering_ram', count: 8 }], yPosition: 410 },
    { id: uid(), name: '最终总攻', startTime: 500, units: [{ type: 'infantry', count: 60 }, { type: 'archer', count: 30 }, { type: 'ladder', count: 18 }, { type: 'battering_ram', count: 10 }], yPosition: 460 },
  ];
}

interface ExpectedResult {
  waveId: string;
  waveName: string;
  unitType: UnitType;
  count: number;
  travelTime: number;
  firstAttackTime: number;
  damagePerSecond: number;
  expectedDamage: number;
  actualDamage: number;
  deviation: number;
}

interface TestResult {
  passed: boolean;
  maxDeviation: number;
  avgDeviation: number;
  totalExpectedDamage: number;
  totalActualDamage: number;
  overallDeviation: number;
  details: ExpectedResult[];
}

function calculateExpectedDamage(
  wave: Wave,
  unitType: UnitType,
  count: number,
  targetTime: number,
  wallX: number
): ExpectedResult {
  const cfg = UNIT_CONFIGS[unitType];
  const spawnX = CANVAS_WIDTH + SPAWN_X_OFFSET;
  const distance = spawnX - wallX;
  const travelTime = distance / cfg.speed;
  const firstAttackTime = wave.startTime + travelTime;
  const attackDuration = Math.max(0, targetTime - firstAttackTime);
  const damagePerSecond = cfg.damageToWallPerSecond * count;
  const expectedDamage = damagePerSecond * attackDuration;

  return {
    waveId: wave.id,
    waveName: wave.name,
    unitType,
    count,
    travelTime,
    firstAttackTime,
    damagePerSecond,
    expectedDamage,
    actualDamage: 0,
    deviation: 0,
  };
}

export function runAcceptanceTest(targetTime: number = 300): TestResult {
  const waves = generateDemoWaves();
  const wallX = CANVAS_WIDTH * WALL_RIGHT_RATIO - WALL_HIT_X_OFFSET;

  const config: EngineConfig = {
    weapons: [
      {
        id: 'test_crossbow',
        type: 'crossbow',
        x: 50,
        y: 50,
        range: WEAPON_CONFIGS.crossbow.defaultRange,
        fireRate: 0,
        damage: 0,
        angle: WEAPON_CONFIGS.crossbow.defaultAngle,
        spread: WEAPON_CONFIGS.crossbow.defaultSpread,
        maxAmmo: 9999,
        reloadTime: 0,
      },
    ],
    waves,
    wallHeightRatio: 0.7,
    wallMaxHp: 1000000,
    totalDuration: 600,
  };

  const engine = new SimulationEngine(config);
  engine.simulateTo(targetTime);
  const state = engine.getState();

  const expectedResults: ExpectedResult[] = [];

  waves.forEach((wave) => {
    if (wave.startTime > targetTime) return;

    wave.units.forEach((waveUnit) => {
      const expected = calculateExpectedDamage(wave, waveUnit.type, waveUnit.count, targetTime, wallX);
      const waveDamage = state.wallDamage.damageByWave[wave.id] || 0;

      const unitDamageRatio = (expected.damagePerSecond / wave.units.reduce(
        (sum, u) => sum + UNIT_CONFIGS[u.type].damageToWallPerSecond * u.count, 0
      )) || 0;

      expected.actualDamage = waveDamage * unitDamageRatio;
      expected.deviation = expected.expectedDamage > 0
        ? Math.abs(expected.actualDamage - expected.expectedDamage) / expected.expectedDamage * 100
        : 0;

      expectedResults.push(expected);
    });
  });

  const validResults = expectedResults.filter(r => r.expectedDamage > 0);
  const maxDeviation = Math.max(...validResults.map(r => r.deviation), 0);
  const avgDeviation = validResults.length > 0
    ? validResults.reduce((sum, r) => sum + r.deviation, 0) / validResults.length
    : 0;

  const totalExpectedDamage = expectedResults.reduce((sum, r) => sum + r.expectedDamage, 0);
  const totalActualDamage = state.wallDamage.totalDamage;
  const overallDeviation = totalExpectedDamage > 0
    ? Math.abs(totalActualDamage - totalExpectedDamage) / totalExpectedDamage * 100
    : 0;

  return {
    passed: overallDeviation < 2,
    maxDeviation,
    avgDeviation,
    totalExpectedDamage,
    totalActualDamage,
    overallDeviation,
    details: expectedResults,
  };
}

export function runJumpPerformanceTest(): { avgJumpTime: number; maxJumpTime: number; passed: boolean } {
  const waves = generateDemoWaves();
  const config: EngineConfig = {
    weapons: [
      {
        id: 'test_weapon_1',
        type: 'crossbow',
        x: 30,
        y: 50,
        range: WEAPON_CONFIGS.crossbow.defaultRange,
        fireRate: WEAPON_CONFIGS.crossbow.defaultFireRate,
        damage: WEAPON_CONFIGS.crossbow.defaultDamage,
        angle: WEAPON_CONFIGS.crossbow.defaultAngle,
        spread: WEAPON_CONFIGS.crossbow.defaultSpread,
        maxAmmo: 50,
        reloadTime: 8,
      },
      {
        id: 'test_weapon_2',
        type: 'jiche',
        x: 55,
        y: 50,
        range: WEAPON_CONFIGS.jiche.defaultRange,
        fireRate: WEAPON_CONFIGS.jiche.defaultFireRate,
        damage: WEAPON_CONFIGS.jiche.defaultDamage,
        angle: WEAPON_CONFIGS.jiche.defaultAngle,
        spread: WEAPON_CONFIGS.jiche.defaultSpread,
        maxAmmo: 20,
        reloadTime: 15,
      },
      {
        id: 'test_weapon_3',
        type: 'zhuanshe',
        x: 80,
        y: 50,
        range: WEAPON_CONFIGS.zhuanshe.defaultRange,
        fireRate: WEAPON_CONFIGS.zhuanshe.defaultFireRate,
        damage: WEAPON_CONFIGS.zhuanshe.defaultDamage,
        angle: WEAPON_CONFIGS.zhuanshe.defaultAngle,
        spread: WEAPON_CONFIGS.zhuanshe.defaultSpread,
        maxAmmo: 30,
        reloadTime: 10,
      },
    ],
    waves,
    wallHeightRatio: 0.7,
    wallMaxHp: 5000,
    totalDuration: 600,
  };

  const engine = new SimulationEngine(config);
  const jumpTimes: number[] = [];

  const testJumps = [50, 150, 250, 350, 450, 550, 100, 200, 300, 400, 500, 0];

  testJumps.forEach((targetTime, i) => {
    const startTime = performance.now();
    engine.simulateTo(targetTime, true);
    const elapsed = performance.now() - startTime;
    jumpTimes.push(elapsed);
    console.debug(`[Performance] Jump ${i + 1} to ${targetTime}s: ${elapsed.toFixed(2)}ms`);
  });

  const avgJumpTime = jumpTimes.reduce((a, b) => a + b, 0) / jumpTimes.length;
  const maxJumpTime = Math.max(...jumpTimes);

  return {
    avgJumpTime,
    maxJumpTime,
    passed: avgJumpTime < 100 && maxJumpTime < 100,
  };
}

export function run200UnitsPerformanceTest(): { unitCount: number; avgStepTime: number; passed: boolean } {
  const waves: Wave[] = [
    {
      id: uid(),
      name: '密集测试',
      startTime: 0,
      units: [
        { type: 'infantry', count: 80 },
        { type: 'archer', count: 50 },
        { type: 'ladder', count: 40 },
        { type: 'battering_ram', count: 30 },
      ],
      yPosition: 10,
    },
  ];

  const config: EngineConfig = {
    weapons: [
      {
        id: 'test_weapon_1',
        type: 'crossbow',
        x: 30,
        y: 50,
        range: 250,
        fireRate: 8,
        damage: 15,
        angle: 30,
        spread: 60,
        maxAmmo: 200,
        reloadTime: 5,
      },
      {
        id: 'test_weapon_2',
        type: 'jiche',
        x: 55,
        y: 50,
        range: 200,
        fireRate: 3,
        damage: 60,
        angle: 45,
        spread: 35,
        maxAmmo: 100,
        reloadTime: 10,
      },
      {
        id: 'test_weapon_3',
        type: 'zhuanshe',
        x: 80,
        y: 50,
        range: 220,
        fireRate: 5,
        damage: 35,
        angle: 60,
        spread: 120,
        maxAmmo: 150,
        reloadTime: 7,
      },
    ],
    waves,
    wallHeightRatio: 0.7,
    wallMaxHp: 20000,
    totalDuration: 120,
  };

  const engine = new SimulationEngine(config);
  const stepTimes: number[] = [];
  const unitCounts: number[] = [];

  for (let i = 0; i < 600; i++) {
    const startTime = performance.now();
    engine.step(1 / 60);
    const elapsed = performance.now() - startTime;
    stepTimes.push(elapsed);
    unitCounts.push(engine.getState().activeUnits.filter(u => u.isAlive).length);
  }

  const avgStepTime = stepTimes.reduce((a, b) => a + b, 0) / stepTimes.length;
  const maxUnitCount = Math.max(...unitCounts);
  const fpsEstimate = 1000 / avgStepTime;

  console.debug(`[Performance] 200 units test: avg step=${avgStepTime.toFixed(2)}ms, max units=${maxUnitCount}, estimated FPS=${fpsEstimate.toFixed(1)}`);

  return {
    unitCount: maxUnitCount,
    avgStepTime,
    passed: fpsEstimate >= 40 && maxUnitCount >= 180,
  };
}

export function runAllTests(): void {
  console.log('='.repeat(60));
  console.log('墨子城防推演 - 多兵种时序版 验收测试');
  console.log('='.repeat(60));

  console.log('\n1. 10波次推演结果偏差测试（目标时间: 300s）');
  console.log('-'.repeat(60));
  const accResult = runAcceptanceTest(300);
  console.log(`总体偏差: ${accResult.overallDeviation.toFixed(4)}%`);
  console.log(`最大偏差: ${accResult.maxDeviation.toFixed(4)}%`);
  console.log(`平均偏差: ${accResult.avgDeviation.toFixed(4)}%`);
  console.log(`预期总伤害: ${accResult.totalExpectedDamage.toFixed(2)}`);
  console.log(`实际总伤害: ${accResult.totalActualDamage.toFixed(2)}`);
  console.log(`测试结果: ${accResult.passed ? '✅ 通过 (偏差<2%)' : '❌ 失败'}`);

  accResult.details.filter(r => r.expectedDamage > 0).slice(0, 10).forEach(r => {
    console.log(`  ${r.waveName} - ${UNIT_CONFIGS[r.unitType].label}×${r.count}: ` +
      `偏差=${r.deviation.toFixed(4)}% (预期=${r.expectedDamage.toFixed(2)}, 实际=${r.actualDamage.toFixed(2)})`);
  });

  console.log('\n2. 时间跳转性能测试（<100ms）');
  console.log('-'.repeat(60));
  const jumpResult = runJumpPerformanceTest();
  console.log(`平均跳转时间: ${jumpResult.avgJumpTime.toFixed(2)}ms`);
  console.log(`最大跳转时间: ${jumpResult.maxJumpTime.toFixed(2)}ms`);
  console.log(`测试结果: ${jumpResult.passed ? '✅ 通过 (<100ms)' : '❌ 失败'}`);

  console.log('\n3. 200单位同屏推演帧率测试（≥40fps）');
  console.log('-'.repeat(60));
  const perfResult = run200UnitsPerformanceTest();
  const fps = 1000 / perfResult.avgStepTime;
  console.log(`最大同屏单位数: ${perfResult.unitCount}`);
  console.log(`平均单帧计算时间: ${perfResult.avgStepTime.toFixed(2)}ms`);
  console.log(`估算帧率: ${fps.toFixed(1)}fps`);
  console.log(`测试结果: ${perfResult.passed ? '✅ 通过 (≥40fps)' : '❌ 失败'}`);

  console.log('\n' + '='.repeat(60));
  const allPassed = accResult.passed && jumpResult.passed && perfResult.passed;
  console.log(`综合验收结果: ${allPassed ? '🎉 全部通过!' : '⚠️ 部分未通过'}`);
  console.log('='.repeat(60));
}

if (typeof window !== 'undefined') {
  (window as any).runAcceptanceTests = runAllTests;
}
