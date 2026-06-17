import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useDefenseStore } from '@/store/useDefenseStore';
import { useSimulation } from '@/hooks/useSimulation';
import DefenseCanvas from '@/components/canvas/DefenseCanvas';
import WeaponPanel from '@/components/panels/WeaponPanel';
import StatsPanel from '@/components/panels/StatsPanel';
import SchemePanel from '@/components/panels/SchemePanel';
import Timeline from '@/components/timeline/Timeline';
import { WeaponType, DefenseScheme, CANVAS_WIDTH, CANVAS_HEIGHT, UNIT_CONFIGS } from '@/types';
import { Crosshair, Shield, Target, Layers, Settings } from 'lucide-react';

type LeftTab = 'weapons' | 'timeline';
type RightTab = 'stats' | 'schemes';

const DefensePlanner: React.FC = () => {
  const scheme = useDefenseStore((s) => s.scheme);
  const selectedWeaponId = useDefenseStore((s) => s.selectedWeaponId);
  const simulationState = useDefenseStore((s) => s.simulationState);
  const selectWeapon = useDefenseStore((s) => s.selectWeapon);
  const addWeapon = useDefenseStore((s) => s.addWeapon);
  const removeWeapon = useDefenseStore((s) => s.removeWeapon);
  const updateWeapon = useDefenseStore((s) => s.updateWeapon);
  const updateScheme = useDefenseStore((s) => s.updateScheme);
  const setScheme = useDefenseStore((s) => s.setScheme);
  const resetScheme = useDefenseStore((s) => s.resetScheme);
  const resetSimulation = useDefenseStore((s) => s.resetSimulation);
  const setWallMaxHp = useDefenseStore((s) => s.setWallMaxHp);
  const generateDemoWaves = useDefenseStore((s) => s.generateDemoWaves);

  const [placementType, setPlacementType] = useState<WeaponType | null>(null);
  const [leftTab, setLeftTab] = useState<LeftTab>('weapons');
  const [rightTab, setRightTab] = useState<RightTab>('stats');
  const [compareLeftId, setCompareLeftId] = useState<number | null>(null);
  const [compareRightId, setCompareRightId] = useState<number | null>(null);
  const [showStaticHeatmap, setShowStaticHeatmap] = useState(true);
  const [showDynamicHeatmap, setShowDynamicHeatmap] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [fps, setFps] = useState(0);

  const frameCountRef = useRef(0);
  const lastFpsTimeRef = useRef(performance.now());

  const {
    stats,
    heatmap,
    dynamicHeatmap,
    weaponCosts,
    totalCost,
    totalSpace,
    activeUnits,
    weaponStates,
    wallDamage,
    fireEvents,
    engineReady,
    resetEngine,
  } = useSimulation(scheme);

  useEffect(() => {
    frameCountRef.current++;
    const now = performance.now();
    if (now - lastFpsTimeRef.current >= 1000) {
      setFps(frameCountRef.current);
      frameCountRef.current = 0;
      lastFpsTimeRef.current = now;
    }
  });

  useEffect(() => {
    if (scheme.timeline.waves.length === 0) {
      generateDemoWaves();
    }
  }, []);

  const handleResetSimulation = useCallback(() => {
    resetSimulation();
    resetEngine();
  }, [resetSimulation, resetEngine]);

  const handleToggleCompare = (id: number, side: 'left' | 'right') => {
    if (side === 'left') setCompareLeftId(compareLeftId === id ? null : id);
    else setCompareRightId(compareRightId === id ? null : id);
  };

  const handleLoadScheme = (s: DefenseScheme) => {
    setScheme(s);
    setPlacementType(null);
    handleResetSimulation();
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const wallHpPercent = wallDamage && wallDamage.maxHp > 0
    ? wallDamage.currentHp / wallDamage.maxHp
    : 1;

  return (
    <div className="h-full w-full flex flex-col bg-ink-900">
      <header className="flex items-center justify-between px-4 py-2 bg-ink-800 border-b border-ink-700 shadow-bamboo">
        <div className="flex items-center gap-3">
          <Shield size={22} className="text-bamboo-400" />
          <h1 className="font-title text-xl text-bamboo-100 tracking-wider">墨子城防推演</h1>
          <span className="text-[10px] text-ink-400 bg-ink-700 px-1.5 py-0.5 rounded">v2.0 多兵种时序版</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-bamboo-300">
          <div className="flex items-center gap-1">
            <Target size={12} className="text-bronze" />
            <span>方案: <span className="text-bamboo-100">{scheme.name}</span></span>
          </div>
          <div className="flex items-center gap-1">
            <Crosshair size={12} className="text-flame" />
            <span>器械: <span className="text-bamboo-100">{scheme.weapons.length}</span></span>
          </div>
          <div className="flex items-center gap-1">
            <Layers size={12} className="text-vermilion-400" />
            <span>波次: <span className="text-bamboo-100">{scheme.timeline.waves.length}</span></span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-ink-400">FPS:</span>
            <span className={`font-mono ${fps >= 40 ? 'text-green-400' : fps >= 30 ? 'text-yellow-400' : 'text-red-400'}`}>
              {fps}
            </span>
          </div>
          <div className="flex items-center gap-2 border-l border-ink-600 pl-3">
            <button
              onClick={() => setShowStaticHeatmap(!showStaticHeatmap)}
              className={`p-1 rounded transition ${showStaticHeatmap ? 'bg-ink-600 text-bamboo-200' : 'bg-ink-700 text-ink-400'}`}
              title="静态火力覆盖图"
            >
              <Layers size={14} />
            </button>
            <button
              onClick={() => setShowDynamicHeatmap(!showDynamicHeatmap)}
              className={`p-1 rounded transition ${showDynamicHeatmap ? 'bg-ink-600 text-bamboo-200' : 'bg-ink-700 text-ink-400'}`}
              title="动态威胁热力图"
            >
              <Target size={14} />
            </button>
            <button
              onClick={() => setShowTrails(!showTrails)}
              className={`p-1 rounded transition ${showTrails ? 'bg-ink-600 text-bamboo-200' : 'bg-ink-700 text-ink-400'}`}
              title="显示移动轨迹"
            >
              <Settings size={14} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-[320px] flex-shrink-0 flex flex-col bg-ink-800 border-r border-ink-700">
          <div className="flex border-b border-ink-700">
            <button
              onClick={() => setLeftTab('weapons')}
              className={`flex-1 px-3 py-2 text-xs font-medium transition ${
                leftTab === 'weapons'
                  ? 'bg-ink-700 text-bamboo-100 border-b-2 border-bamboo-400'
                  : 'text-bamboo-300 hover:bg-ink-700/60'
              }`}
            >
              🛡️ 守城器械
            </button>
            <button
              onClick={() => setLeftTab('timeline')}
              className={`flex-1 px-3 py-2 text-xs font-medium transition ${
                leftTab === 'timeline'
                  ? 'bg-ink-700 text-bamboo-100 border-b-2 border-vermilion-400'
                  : 'text-bamboo-300 hover:bg-ink-700/60'
              }`}
            >
              ⚔️ 进攻时序
            </button>
          </div>
          <div className="flex-1 overflow-hidden p-3">
            {leftTab === 'weapons' ? (
              <WeaponPanel
                weapons={scheme.weapons}
                selectedId={selectedWeaponId}
                onSelect={selectWeapon}
                onUpdate={updateWeapon}
                onRemove={removeWeapon}
                placementType={placementType}
                setPlacementType={setPlacementType}
                weaponCosts={weaponCosts}
              />
            ) : (
              <div className="h-full flex flex-col">
                <h3 className="font-title text-lg text-bamboo-100 mb-3 pb-2 border-b border-ink-600">战场设置</h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-bamboo-300">城墙耐久度上限</span>
                      <span className="text-bamboo-100 font-mono">{scheme.wallMaxHp}</span>
                    </div>
                    <input
                      type="range"
                      min={1000}
                      max={20000}
                      step={500}
                      value={scheme.wallMaxHp}
                      onChange={(e) => setWallMaxHp(parseInt(e.target.value))}
                      className="w-full slider-ink"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-bamboo-300">城墙高度</span>
                      <span className="text-bamboo-100 font-mono">{scheme.wallHeight}%</span>
                    </div>
                    <input
                      type="range"
                      min={30}
                      max={95}
                      value={scheme.wallHeight}
                      onChange={(e) => updateScheme({ wallHeight: parseInt(e.target.value) })}
                      className="w-full slider-ink"
                    />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-ink-600">
                  <h4 className="text-xs text-bamboo-300 mb-2">兵种说明</h4>
                  <div className="space-y-2">
                    {Object.entries(UNIT_CONFIGS).map(([type, cfg]) => (
                      <div key={type} className="bg-ink-700 rounded p-2 text-[10px] border border-ink-600">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span>{cfg.icon}</span>
                          <span className="text-bamboo-200 font-medium">{cfg.label}</span>
                          <span className="ml-auto text-vermilion-400">威胁 Lv.{cfg.threatLevel}</span>
                        </div>
                        <div className="text-ink-400 grid grid-cols-2 gap-1">
                          <span>HP: {cfg.defaultHp}</span>
                          <span>速度: {cfg.speed}</span>
                          <span>破墙: {cfg.damageToWallPerSecond}/s</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <button
                    onClick={generateDemoWaves}
                    className="w-full py-2 text-xs bg-vermilion-800 hover:bg-vermilion-700 text-bamboo-100 rounded border border-vermilion-600 transition"
                  >
                    ⚔️ 生成10波次Demo数据
                  </button>
                  <button
                    onClick={handleResetSimulation}
                    className="w-full py-2 text-xs bg-ink-700 hover:bg-ink-600 text-bamboo-200 rounded border border-ink-500 transition"
                  >
                    🔄 重置推演状态
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>

        <main className="flex-1 flex flex-col bg-ink-900 p-3 overflow-hidden">
          <div className="flex-1 flex items-center justify-center relative overflow-hidden mb-3">
            <div
              className="relative rounded-lg overflow-hidden shadow-2xl border border-ink-700"
              style={{
                aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
                width: '100%',
                maxWidth: '100%',
                maxHeight: '100%',
              }}
            >
              <div className="absolute inset-0">
                <DefenseCanvas
                  scheme={scheme}
                  selectedWeaponId={selectedWeaponId}
                  onSelectWeapon={selectWeapon}
                  onUpdateWeapon={updateWeapon}
                  onAddWeapon={(t, x, y) => {
                    addWeapon(t, x, y);
                    setPlacementType(null);
                  }}
                  heatmap={heatmap}
                  dynamicHeatmap={showDynamicHeatmap ? dynamicHeatmap : null}
                  activeUnits={showTrails ? activeUnits : activeUnits.map(u => ({ ...u, trail: [] }))}
                  fireEvents={fireEvents}
                  currentTime={simulationState.currentTime}
                  wallHpPercent={wallHpPercent}
                  placementType={placementType}
                  showStaticHeatmap={showStaticHeatmap}
                  showDynamicHeatmap={showDynamicHeatmap}
                />
              </div>
            </div>
          </div>

          <div className="flex-shrink-0">
            <Timeline width={CANVAS_WIDTH} />
          </div>

          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-3 text-[10px] text-ink-400 bg-ink-800/80 px-3 py-1 rounded-full border border-ink-700 backdrop-blur">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-bronze" /> 连弩车
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-iron" /> 籍车
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-flame" /> 转射机
            </span>
            <span className="w-px h-3 bg-ink-600 mx-1" />
            <span>时间: <span className="text-bamboo-200 font-mono">{formatTime(simulationState.currentTime)}</span></span>
            <span className="w-px h-3 bg-ink-600 mx-1" />
            <span>存活: <span className="text-vermilion-400 font-mono">{stats.unitsRemaining}</span> / {stats.totalUnitsSpawned}</span>
            <span className="w-px h-3 bg-ink-600 mx-1" />
            <span>城墙: <span className={`font-mono ${wallHpPercent > 0.5 ? 'text-green-400' : wallHpPercent > 0.25 ? 'text-yellow-400' : 'text-red-400'}`}>
              {Math.round(wallHpPercent * 100)}%
            </span></span>
          </div>
        </main>

        <aside className="w-[280px] flex-shrink-0 flex flex-col bg-ink-800 border-l border-ink-700">
          <div className="flex border-b border-ink-700">
            <button
              onClick={() => setRightTab('stats')}
              className={`flex-1 px-3 py-2 text-xs font-medium transition ${
                rightTab === 'stats'
                  ? 'bg-ink-700 text-bamboo-100 border-b-2 border-bamboo-400'
                  : 'text-bamboo-300 hover:bg-ink-700/60'
              }`}
            >
              📊 实时数据
            </button>
            <button
              onClick={() => setRightTab('schemes')}
              className={`flex-1 px-3 py-2 text-xs font-medium transition ${
                rightTab === 'schemes'
                  ? 'bg-ink-700 text-bamboo-100 border-b-2 border-bamboo-400'
                  : 'text-bamboo-300 hover:bg-ink-700/60'
              }`}
            >
              📁 方案
            </button>
          </div>
          <div className="flex-1 overflow-hidden p-3">
            {rightTab === 'stats' ? (
              <StatsPanel
                stats={stats}
                weapons={scheme.weapons}
                totalCost={totalCost}
                totalSpace={totalSpace}
                weaponCount={scheme.weapons.length}
                wallDamage={wallDamage}
                activeUnitsCount={activeUnits.length}
                currentTime={simulationState.currentTime}
              />
            ) : (
              <SchemePanel
                scheme={scheme}
                onLoad={handleLoadScheme}
                onReset={resetScheme}
                compareLeftId={compareLeftId}
                compareRightId={compareRightId}
                onToggleCompare={handleToggleCompare}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default DefensePlanner;
