import React, { useState } from 'react';
import { useDefenseStore } from '@/store/useDefenseStore';
import { useSimulation } from '@/hooks/useSimulation';
import DefenseCanvas from '@/components/canvas/DefenseCanvas';
import WeaponPanel from '@/components/panels/WeaponPanel';
import AttackPanel from '@/components/panels/AttackPanel';
import StatsPanel from '@/components/panels/StatsPanel';
import SchemePanel from '@/components/panels/SchemePanel';
import { WeaponType, DefenseScheme, CANVAS_WIDTH, CANVAS_HEIGHT } from '@/types';
import { Crosshair, Shield, Target } from 'lucide-react';

type LeftTab = 'weapons' | 'attacks';
type RightTab = 'stats' | 'schemes';

const DefensePlanner: React.FC = () => {
  const scheme = useDefenseStore((s) => s.scheme);
  const selectedWeaponId = useDefenseStore((s) => s.selectedWeaponId);
  const selectWeapon = useDefenseStore((s) => s.selectWeapon);
  const addWeapon = useDefenseStore((s) => s.addWeapon);
  const removeWeapon = useDefenseStore((s) => s.removeWeapon);
  const updateWeapon = useDefenseStore((s) => s.updateWeapon);
  const addAttack = useDefenseStore((s) => s.addAttack);
  const removeAttack = useDefenseStore((s) => s.removeAttack);
  const updateAttack = useDefenseStore((s) => s.updateAttack);
  const updateScheme = useDefenseStore((s) => s.updateScheme);
  const setScheme = useDefenseStore((s) => s.setScheme);
  const resetScheme = useDefenseStore((s) => s.resetScheme);

  const [placementType, setPlacementType] = useState<WeaponType | null>(null);
  const [leftTab, setLeftTab] = useState<LeftTab>('weapons');
  const [rightTab, setRightTab] = useState<RightTab>('stats');
  const [compareLeftId, setCompareLeftId] = useState<number | null>(null);
  const [compareRightId, setCompareRightId] = useState<number | null>(null);

  const { stats, heatmap, weaponCosts, totalCost, totalSpace } = useSimulation(scheme);

  const handleToggleCompare = (id: number, side: 'left' | 'right') => {
    if (side === 'left') setCompareLeftId(compareLeftId === id ? null : id);
    else setCompareRightId(compareRightId === id ? null : id);
  };

  const handleLoadScheme = (s: DefenseScheme) => {
    setScheme(s);
    setPlacementType(null);
  };

  return (
    <div className="h-full w-full flex flex-col bg-ink-900">
      <header className="flex items-center justify-between px-4 py-2 bg-ink-800 border-b border-ink-700 shadow-bamboo">
        <div className="flex items-center gap-3">
          <Shield size={22} className="text-bamboo-400" />
          <h1 className="font-title text-xl text-bamboo-100 tracking-wider">墨子城防推演</h1>
          <span className="text-[10px] text-ink-400 bg-ink-700 px-1.5 py-0.5 rounded">v1.0</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-bamboo-300">
          <div className="flex items-center gap-1">
            <Target size={12} className="text-bronze" />
            <span>方案: <span className="text-bamboo-100">{scheme.name}</span></span>
          </div>
          <div className="flex items-center gap-1">
            <Crosshair size={12} className="text-flame" />
            <span>器械: <span className="text-bamboo-100">{scheme.weapons.length}</span></span>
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
              onClick={() => setLeftTab('attacks')}
              className={`flex-1 px-3 py-2 text-xs font-medium transition ${
                leftTab === 'attacks'
                  ? 'bg-ink-700 text-bamboo-100 border-b-2 border-vermilion-400'
                  : 'text-bamboo-300 hover:bg-ink-700/60'
              }`}
            >
              ⚔️ 攻城手段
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
              <AttackPanel
                attacks={scheme.attacks}
                onAdd={addAttack}
                onRemove={removeAttack}
                onUpdate={updateAttack}
                wallHeight={scheme.wallHeight}
              />
            )}
          </div>
        </aside>

        <main className="flex-1 flex flex-col items-center justify-center bg-ink-900 p-4 relative overflow-hidden">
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
                placementType={placementType}
              />
            </div>
          </div>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-3 text-[10px] text-ink-400 bg-ink-800/80 px-3 py-1 rounded-full border border-ink-700 backdrop-blur">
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
            <span>颜色越深 = 伤害密度越高</span>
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
                attacks={scheme.attacks}
                totalCost={totalCost}
                totalSpace={totalSpace}
                weaponCount={scheme.weapons.length}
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
