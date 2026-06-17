import React, { useEffect, useState, useMemo } from 'react';
import { ArrowLeft, GitCompare } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DefenseScheme, AttackType, ATTACK_CONFIGS, CANVAS_WIDTH, CANVAS_HEIGHT } from '@/types';
import { getAllSchemes, getScheme } from '@/hooks/useIndexedDB';
import { computeHeatmap } from '@/utils/heatmap';
import { computeSimulation } from '@/utils/simulation';
import DefenseCanvas from '@/components/canvas/DefenseCanvas';

interface SideData {
  scheme: DefenseScheme | null;
  stats: ReturnType<typeof computeSimulation> | null;
  heatmap: ReturnType<typeof computeHeatmap> | null;
}

const emptySide = (): SideData => ({ scheme: null, stats: null, heatmap: null });

const SchemeCompare: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [allSchemes, setAllSchemes] = useState<DefenseScheme[]>([]);
  const [leftId, setLeftId] = useState<number | null>(null);
  const [rightId, setRightId] = useState<number | null>(null);
  const [left, setLeft] = useState<SideData>(emptySide());
  const [right, setRight] = useState<SideData>(emptySide());

  useEffect(() => {
    getAllSchemes().then(setAllSchemes);
  }, []);

  useEffect(() => {
    const leftParam = searchParams.get('left');
    const rightParam = searchParams.get('right');
    if (leftParam) setLeftId(Number(leftParam));
    if (rightParam) setRightId(Number(rightParam));
  }, [searchParams]);

  const handleLeftChange = (id: number | null) => {
    setLeftId(id);
    const next = new URLSearchParams(searchParams);
    if (id) next.set('left', String(id));
    else next.delete('left');
    setSearchParams(next);
  };

  const handleRightChange = (id: number | null) => {
    setRightId(id);
    const next = new URLSearchParams(searchParams);
    if (id) next.set('right', String(id));
    else next.delete('right');
    setSearchParams(next);
  };

  const loadSide = async (id: number | null, setter: React.Dispatch<React.SetStateAction<SideData>>) => {
    if (id == null) {
      setter(emptySide());
      return;
    }
    const scheme = await getScheme(id);
    if (!scheme) {
      setter(emptySide());
      return;
    }
    const wallHeightRatio = scheme.wallHeight / 100;
    const heatmap = computeHeatmap(scheme.weapons, wallHeightRatio);
    const statsBase = computeSimulation(scheme.weapons, scheme.attacks, wallHeightRatio);
    setter({
      scheme,
      stats: { ...statsBase, coveragePercent: heatmap.coveragePercent },
      heatmap,
    });
  };

  useEffect(() => {
    loadSide(leftId, setLeft);
  }, [leftId]);

  useEffect(() => {
    loadSide(rightId, setRight);
  }, [rightId]);

  const renderSchemePicker = (
    label: string,
    accent: string,
    selectedId: number | null,
    onChange: (id: number | null) => void
  ) => (
    <div className="flex items-center gap-2">
      <span className={`text-xs font-medium px-2 py-1 rounded text-ink-900`} style={{ background: accent }}>
        {label}
      </span>
      <select
        value={selectedId ?? ''}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        className="flex-1 bg-ink-700 border border-ink-600 rounded px-2 py-1.5 text-xs text-bamboo-100 focus:outline-none focus:border-bamboo-400"
      >
        <option value="">-- 选择方案 --</option>
        {allSchemes.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </div>
  );

  const SideView: React.FC<{ data: SideData; label: string; accent: string }> = ({ data, label, accent }) => {
    if (!data.scheme || !data.stats || !data.heatmap) {
      return (
        <div className="flex-1 flex flex-col">
          <div
            className="rounded border border-dashed border-ink-600 flex items-center justify-center bg-ink-800/50"
            style={{ aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}` }}
          >
            <span className="text-xs text-ink-400">请选择 {label} 方案</span>
          </div>
        </div>
      );
    }

    const totalCost = useMemo(() => {
      return data.scheme!.weapons.reduce((sum, w) => {
        const costMap: Record<string, { a: number; b: number; c: number }> = {
          crossbow: { a: 2, b: 15, c: 8 },
          jiche: { a: 3, b: 40, c: 5 },
          zhuanshe: { a: 2.5, b: 25, c: 6 },
        };
        const m = costMap[w.type];
        return sum + Math.round(w.range * m.a + w.fireRate * m.b + w.damage * m.c);
      }, 0);
    }, [data.scheme]);

    return (
      <div className="flex-1 flex flex-col gap-3 min-w-0">
        <div
          className="rounded-lg overflow-hidden border shadow-lg"
          style={{ borderColor: accent, aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}` }}
        >
          <DefenseCanvas
            scheme={data.scheme}
            selectedWeaponId={null}
            onSelectWeapon={() => {}}
            onUpdateWeapon={() => {}}
            onAddWeapon={() => {}}
            heatmap={data.heatmap}
            placementType={null}
            readOnly
          />
        </div>
        <div className="bg-ink-800 rounded border border-ink-700 p-3 text-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="font-title text-base text-bamboo-100">{data.scheme.name}</span>
            <span className="text-[10px] text-ink-400">
              {new Date(data.scheme.updatedAt).toLocaleString()}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-2">
            <Stat label="覆盖率" value={`${data.stats.coveragePercent.toFixed(1)}%`} accent={accent} />
            <Stat label="总 DPS" value={data.stats.totalDPS.toFixed(1)} accent={accent} />
            <Stat label="成本" value={`💰${totalCost}`} accent={accent} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(ATTACK_CONFIGS) as AttackType[]).map((type) => {
              const cfg = ATTACK_CONFIGS[type];
              const t = data.stats!.breakthroughTime[type];
              const formatted = t ? (t < 1 ? `${(t * 1000).toFixed(0)}ms` : `${t.toFixed(1)}s`) : '—';
              return (
                <div key={type} className="bg-ink-700 rounded p-1.5 text-center">
                  <div className="text-[9px] text-bamboo-300">{cfg.icon}{cfg.label}突破</div>
                  <div className={`font-mono text-[11px] ${t && t < 2 ? 'text-vermilion-400' : 'text-bamboo-100'}`}>
                    {formatted}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const Stat: React.FC<{ label: string; value: string; accent: string }> = ({ label, value, accent }) => (
    <div className="bg-ink-700 rounded p-1.5 text-center">
      <div className="text-[9px] text-bamboo-300">{label}</div>
      <div className="font-mono text-sm" style={{ color: accent }}>{value}</div>
    </div>
  );

  const diffIndicator = (lv: number | undefined, rv: number | undefined) => {
    if (lv == null || rv == null || lv === rv) return null;
    const better = lv > rv;
    const pct = lv && rv ? ((lv - rv) / Math.max(Math.abs(rv), 1)) * 100 : 0;
    return (
      <span className={`ml-1 text-[10px] ${better ? 'text-bronze' : 'text-vermilion-400'}`}>
        {better ? '▲' : '▼'} {Math.abs(pct).toFixed(0)}%
      </span>
    );
  };

  return (
    <div className="h-full w-full flex flex-col bg-ink-900 overflow-hidden">
      <header className="flex items-center justify-between px-4 py-2 bg-ink-800 border-b border-ink-700 shadow-bamboo">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1 px-2 py-1 rounded border border-ink-600 bg-ink-700 text-xs text-bamboo-200 hover:bg-ink-600 transition"
          >
            <ArrowLeft size={14} />
            返回推演
          </button>
          <div className="flex items-center gap-2">
            <GitCompare size={20} className="text-bamboo-400" />
            <h1 className="font-title text-xl text-bamboo-100 tracking-wider">方案对比</h1>
          </div>
        </div>
        <div className="flex items-center gap-2 min-w-[520px]">
          {renderSchemePicker('左侧', '#4a7c59', leftId, handleLeftChange)}
          {renderSchemePicker('右侧', '#d4600a', rightId, handleRightChange)}
        </div>
      </header>

      <div className="flex-1 flex gap-4 p-4 overflow-hidden">
        <SideView data={left} label="左侧" accent="#4a7c59" />
        <div className="flex flex-col items-center justify-center gap-3 py-8">
          <div className="w-px h-full bg-gradient-to-b from-transparent via-ink-600 to-transparent" />
        </div>
        <SideView data={right} label="右侧" accent="#d4600a" />
      </div>

      {left.scheme && right.scheme && left.stats && right.stats && (
        <div className="flex-shrink-0 mx-4 mb-4 bg-ink-800 rounded border border-ink-700 p-3">
          <div className="font-title text-sm text-bamboo-100 mb-2">指标对比</div>
          <div className="grid grid-cols-5 gap-2 text-xs">
            <div className="text-center">
              <div className="text-[10px] text-bamboo-300 mb-1">火力覆盖率</div>
              <div className="flex items-center justify-center gap-2">
                <span className="text-bronze font-mono">{left.stats.coveragePercent.toFixed(1)}%</span>
                <span className="text-ink-500">vs</span>
                <span className="text-flame font-mono">{right.stats.coveragePercent.toFixed(1)}%</span>
                {diffIndicator(left.stats.coveragePercent, right.stats.coveragePercent)}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-bamboo-300 mb-1">总 DPS</div>
              <div className="flex items-center justify-center gap-2">
                <span className="text-bronze font-mono">{left.stats.totalDPS.toFixed(1)}</span>
                <span className="text-ink-500">vs</span>
                <span className="text-flame font-mono">{right.stats.totalDPS.toFixed(1)}</span>
                {diffIndicator(left.stats.totalDPS, right.stats.totalDPS)}
              </div>
            </div>
            {(Object.keys(ATTACK_CONFIGS) as AttackType[]).map((type) => {
              const cfg = ATTACK_CONFIGS[type];
              const lv = left.stats!.breakthroughTime[type];
              const rv = right.stats!.breakthroughTime[type];
              return (
                <div key={type} className="text-center">
                  <div className="text-[10px] text-bamboo-300 mb-1">{cfg.icon}{cfg.label}突破时间</div>
                  <div className="flex items-center justify-center gap-2">
                    <span className={`font-mono ${lv && lv < 2 ? 'text-vermilion-400' : 'text-bronze'}`}>
                      {lv ? (lv < 1 ? `${(lv * 1000).toFixed(0)}ms` : `${lv.toFixed(1)}s`) : '—'}
                    </span>
                    <span className="text-ink-500">vs</span>
                    <span className={`font-mono ${rv && rv < 2 ? 'text-vermilion-400' : 'text-flame'}`}>
                      {rv ? (rv < 1 ? `${(rv * 1000).toFixed(0)}ms` : `${rv.toFixed(1)}s`) : '—'}
                    </span>
                    {lv && rv ? diffIndicator(lv, rv) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default SchemeCompare;
