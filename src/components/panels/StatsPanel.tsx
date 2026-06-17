import React from 'react';
import { SimulationStats, UNIT_CONFIGS, UnitType, WEAPON_CONFIGS, Weapon } from '@/types';
import { Crosshair, Swords, Shield, TrendingDown, Target, Coins, Users, Skull, Heart, Zap, AlertTriangle } from 'lucide-react';

interface Props {
  stats: SimulationStats;
  weapons: Weapon[];
  totalCost: number;
  totalSpace: number;
  weaponCount: number;
  wallDamage: { currentHp: number; maxHp: number; totalDamage: number } | null;
  activeUnitsCount: number;
  currentTime: number;
}

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  accent?: string;
  sub?: string;
}> = ({ icon, label, value, accent = '#c9a96e', sub }) => (
  <div className="bg-ink-700 rounded border border-ink-600 p-2.5">
    <div className="flex items-center gap-1.5 mb-1">
      <span style={{ color: accent }}>{icon}</span>
      <span className="text-[11px] text-bamboo-300">{label}</span>
    </div>
    <div className="font-title text-xl text-bamboo-100 leading-tight">{value}</div>
    {sub && <div className="text-[10px] text-ink-300 mt-0.5">{sub}</div>}
  </div>
);

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const StatsPanel: React.FC<Props> = ({
  stats,
  weapons,
  totalCost,
  totalSpace,
  weaponCount,
  wallDamage,
  activeUnitsCount,
  currentTime,
}) => {
  const wallHpPercent = wallDamage && wallDamage.maxHp > 0 ? wallDamage.currentHp / wallDamage.maxHp : 1;
  const aliveUnits = stats.unitsRemaining;
  const totalUnits = stats.totalUnitsSpawned;
  const killRate = totalUnits > 0 ? (stats.totalUnitsKilled / totalUnits) * 100 : 0;

  return (
    <div className="h-full flex flex-col">
      <h2 className="font-title text-xl text-bamboo-100 mb-3 pb-2 border-b border-ink-600">实时数据</h2>

      <div className="text-xs text-ink-400 mb-2 flex items-center justify-between">
        <span>推演时间</span>
        <span className="font-mono text-bamboo-200">{formatTime(currentTime)}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <StatCard
          icon={<Crosshair size={14} />}
          label="火力覆盖率"
          value={`${stats.coveragePercent.toFixed(1)}%`}
          accent="#d4600a"
          sub={`器械×${weaponCount}`}
        />
        <StatCard
          icon={<Swords size={14} />}
          label="总输出 DPS"
          value={stats.totalDPS.toFixed(1)}
          accent="#4a7c59"
          sub="每秒伤害"
        />
        <StatCard
          icon={<Users size={14} />}
          label="敌军存活"
          value={aliveUnits}
          accent="#ff8800"
          sub={`已生成 ${totalUnits}`}
        />
        <StatCard
          icon={<Skull size={14} />}
          label="已歼灭"
          value={stats.totalUnitsKilled}
          accent="#8b2500"
          sub={`杀伤率 ${killRate.toFixed(1)}%`}
        />
      </div>

      {wallDamage && (
        <div className="mb-3 bg-ink-700 rounded border border-ink-600 p-2.5">
          <div className="flex items-center gap-1.5 mb-2">
            <Heart size={14} className="text-vermilion-400" />
            <span className="text-[11px] text-bamboo-300">城墙耐久度</span>
            <span className="ml-auto text-xs font-mono text-bamboo-100">
              {Math.round(wallDamage.currentHp)} / {wallDamage.maxHp}
            </span>
          </div>
          <div className="h-3 bg-ink-800 rounded overflow-hidden">
            <div
              className="h-full rounded transition-all duration-300"
              style={{
                width: `${Math.max(0, wallHpPercent * 100)}%`,
                background: wallHpPercent > 0.5
                  ? 'linear-gradient(90deg, #4ade80, #22c55e)'
                  : wallHpPercent > 0.25
                    ? 'linear-gradient(90deg, #fbbf24, #f59e0b)'
                    : 'linear-gradient(90deg, #ef4444, #dc2626)',
              }}
            />
          </div>
          <div className="text-[10px] text-ink-400 mt-1 flex justify-between">
            <span>累计损伤: {wallDamage.totalDamage.toFixed(0)}</span>
            <span>{(wallHpPercent * 100).toFixed(1)}%</span>
          </div>
        </div>
      )}

      <div className="mb-3">
        <div className="flex items-center gap-1.5 mb-2 text-xs text-bamboo-300">
          <Zap size={13} />
          <span>器械弹药状态</span>
        </div>
        <div className="space-y-1.5">
          {weapons.map((w) => {
            const cfg = WEAPON_CONFIGS[w.type];
            const ammoInfo = stats.ammoStatus[w.id];
            const current = ammoInfo?.current ?? w.maxAmmo;
            const isReloading = ammoInfo?.isReloading ?? false;
            const ammoPercent = w.maxAmmo > 0 ? current / w.maxAmmo : 1;

            return (
              <div key={w.id} className="bg-ink-700 rounded px-2 py-1.5 border border-ink-600">
                <div className="flex justify-between text-[11px] mb-1">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-sm" style={{ background: cfg.color }} />
                    <span className="text-bamboo-200">{cfg.label}</span>
                  </div>
                  <span className={`font-mono text-[10px] ${
                    isReloading ? 'text-yellow-400 animate-pulse' : 'text-bamboo-100'
                  }`}>
                    {isReloading ? '装填中...' : `${current}/${w.maxAmmo}`}
                  </span>
                </div>
                <div className="h-1.5 bg-ink-800 rounded overflow-hidden">
                  <div
                    className="h-full rounded transition-all"
                    style={{
                      width: `${ammoPercent * 100}%`,
                      background: isReloading
                        ? '#eab308'
                        : ammoPercent > 0.5
                          ? '#4ade80'
                          : ammoPercent > 0.25
                            ? '#fbbf24'
                            : '#ef4444',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {stats.threatAssessment.highestThreatUnitId && (
        <div className="mb-3 bg-vermilion-900/40 rounded border border-vermilion-700 p-2.5">
          <div className="flex items-center gap-1.5 text-xs text-vermilion-300">
            <AlertTriangle size={13} className="animate-pulse" />
            <span>最高威胁目标</span>
          </div>
          <div className="text-[10px] text-ink-300 mt-1">
            威胁等级: <span className="text-vermilion-400 font-mono">{stats.threatAssessment.highestThreatValue.toFixed(1)}</span>
          </div>
          {stats.threatAssessment.criticalWaves.length > 0 && (
            <div className="text-[10px] text-ink-300 mt-1">
              危急波次: <span className="text-vermilion-400">{stats.threatAssessment.criticalWaves.length} 个</span>
            </div>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto panel-scroll pr-1">
        <div className="flex items-center gap-1.5 mb-2 text-xs text-bamboo-300">
          <TrendingDown size={13} />
          <span>兵种威胁等级</span>
        </div>
        <div className="space-y-1.5">
          {(Object.keys(UNIT_CONFIGS) as UnitType[]).map((type) => {
            const cfg = UNIT_CONFIGS[type];
            const threatBars = Math.min(5, cfg.threatLevel);
            return (
              <div key={type} className="bg-ink-700/60 rounded px-2 py-1.5 text-[11px] border border-ink-700">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1">
                    <span>{cfg.icon}</span>
                    <span className="text-bamboo-200">{cfg.label}</span>
                  </div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span
                        key={i}
                        className={`w-2 h-2 rounded-sm ${i < threatBars ? 'bg-vermilion-500' : 'bg-ink-600'}`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex justify-between mt-0.5 text-[10px] text-ink-400">
                  <span>HP: {cfg.defaultHp}</span>
                  <span>速度: {cfg.speed}</span>
                  <span>破墙: {cfg.damageToWallPerSecond}/s</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 pt-2 border-t border-ink-600">
          <div className="flex items-center justify-between text-xs text-ink-300">
            <div className="flex items-center gap-1">
              <Coins size={12} />
              <span>制造总成本</span>
            </div>
            <span className="text-bamboo-100 font-mono">💰 {totalCost}</span>
          </div>
          <div className="flex items-center justify-between text-xs text-ink-300 mt-1">
            <div className="flex items-center gap-1">
              <Target size={12} />
              <span>占用空间</span>
            </div>
            <span className="text-bamboo-100 font-mono">{totalSpace} 格</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;
