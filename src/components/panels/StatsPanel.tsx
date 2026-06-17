import React from 'react';
import { SimulationStats, AttackUnit, AttackType, ATTACK_CONFIGS } from '@/types';
import { Crosshair, Swords, Shield, TrendingDown, Target, Coins } from 'lucide-react';

interface Props {
  stats: SimulationStats;
  attacks: AttackUnit[];
  totalCost: number;
  totalSpace: number;
  weaponCount: number;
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

const StatsPanel: React.FC<Props> = ({ stats, attacks, totalCost, totalSpace, weaponCount }) => {
  const formatTime = (t: number) => {
    if (!t || t === Infinity) return '—';
    if (t < 1) return `${(t * 1000).toFixed(0)} 毫秒`;
    return `${t.toFixed(1)} 秒`;
  };

  return (
    <div className="h-full flex flex-col">
      <h2 className="font-title text-xl text-bamboo-100 mb-3 pb-2 border-b border-ink-600">实时数据</h2>

      <div className="grid grid-cols-2 gap-2 mb-4">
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
          icon={<Coins size={14} />}
          label="制造总成本"
          value={`💰 ${totalCost}`}
          accent="#c9a96e"
        />
        <StatCard
          icon={<Target size={14} />}
          label="占用空间"
          value={`${totalSpace} 格`}
          accent="#7a9a5a"
        />
      </div>

      <div className="mb-3">
        <div className="flex items-center gap-1.5 mb-2 text-xs text-bamboo-300">
          <Shield size={13} />
          <span>攻城方突破时间</span>
        </div>
        <div className="space-y-1.5">
          {(Object.keys(ATTACK_CONFIGS) as AttackType[]).map((type) => {
            const cfg = ATTACK_CONFIGS[type];
            const time = stats.breakthroughTime[type] || 0;
            const maxTime = 60;
            const pct = Math.min(100, (time / maxTime) * 100);
            const exists = attacks.some((a) => a.type === type);
            return (
              <div key={type} className="bg-ink-700 rounded px-2 py-1.5 border border-ink-600">
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-bamboo-200">{cfg.icon} {cfg.label}</span>
                  <span className={`font-mono ${!exists ? 'text-ink-400' : time < 2 ? 'text-vermilion-400' : 'text-bamboo-100'}`}>
                    {exists ? formatTime(time) : '未布置'}
                  </span>
                </div>
                {exists && (
                  <div className="h-1.5 bg-ink-800 rounded overflow-hidden">
                    <div
                      className="h-full rounded transition-all"
                      style={{
                        width: `${pct}%`,
                        background: time < 2 ? '#c0392b' : time < 10 ? '#d4600a' : '#4a7c59',
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto panel-scroll pr-1">
        <div className="flex items-center gap-1.5 mb-2 text-xs text-bamboo-300">
          <TrendingDown size={13} />
          <span>各单位突破详情</span>
        </div>
        <div className="space-y-1.5">
          {attacks.length === 0 && <div className="text-xs text-ink-400 italic">无攻城单位</div>}
          {attacks.map((a) => {
            const cfg = ATTACK_CONFIGS[a.type];
            const detail = stats.attackBreakdown[a.id];
            return (
              <div key={a.id} className="bg-ink-700/60 rounded px-2 py-1.5 text-[11px] border border-ink-700">
                <div className="flex justify-between">
                  <span className="text-bamboo-200">{cfg.icon} {cfg.label}</span>
                  <span className="text-ink-300">位置 {a.position.toFixed(0)}%</span>
                </div>
                <div className="flex justify-between mt-0.5 text-[10px] text-ink-300">
                  <span>HP: {a.hp}</span>
                  <span>承受DPS: <span className="text-bamboo-200 font-mono">{detail?.dps.toFixed(1) || '0'}</span></span>
                  <span>突破: <span className={detail && detail.time < 2 ? 'text-vermilion-400' : 'text-bamboo-100'}>{detail ? formatTime(detail.time) : '—'}</span></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;
