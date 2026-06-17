import React from 'react';
import { Weapon, WeaponType, WEAPON_CONFIGS } from '@/types';
import { Trash2, Package, Clock, Target } from 'lucide-react';

interface Props {
  weapons: Weapon[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUpdate: (id: string, patch: Partial<Weapon>) => void;
  onRemove: (id: string) => void;
  placementType: WeaponType | null;
  setPlacementType: (t: WeaponType | null) => void;
  weaponCosts: Record<string, number>;
}

const Slider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  icon?: React.ReactNode;
}> = ({ label, value, min, max, step = 1, unit = '', onChange, icon }) => (
  <div className="mb-2.5">
    <div className="flex justify-between text-xs mb-1">
      <span className="text-bamboo-200 flex items-center gap-1">
        {icon}
        {label}
      </span>
      <span className="text-bamboo-100 font-mono">{value.toFixed(step < 1 ? 1 : 0)}{unit}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full slider-ink"
    />
  </div>
);

const WeaponPanel: React.FC<Props> = ({
  weapons,
  selectedId,
  onSelect,
  onUpdate,
  onRemove,
  placementType,
  setPlacementType,
  weaponCosts,
}) => {
  const selected = weapons.find((w) => w.id === selectedId);
  const selectedCfg = selected ? WEAPON_CONFIGS[selected.type] : null;

  return (
    <div className="h-full flex flex-col">
      <h2 className="font-title text-xl text-bamboo-100 mb-3 pb-2 border-b border-ink-600">守城器械</h2>

      <div className="mb-4">
        <div className="text-xs text-bamboo-300 mb-2">在城墙上放置器械：</div>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(WEAPON_CONFIGS) as WeaponType[]).map((type) => {
            const cfg = WEAPON_CONFIGS[type];
            const active = placementType === type;
            return (
              <button
                key={type}
                onClick={() => setPlacementType(active ? null : type)}
                className={`py-2 px-1 rounded border text-xs font-medium transition ${
                  active
                    ? 'border-bamboo-300 bg-ink-600 text-bamboo-100'
                    : 'border-ink-600 bg-ink-700 text-bamboo-200 hover:bg-ink-600'
                }`}
                style={active ? { boxShadow: `0 0 0 1px ${cfg.color} inset` } : {}}
              >
                <div className="w-3 h-3 rounded-sm mx-auto mb-1" style={{ background: cfg.color }} />
                {cfg.label}
              </button>
            );
          })}
        </div>
        {placementType && (
          <div className="text-xs text-bamboo-300 mt-2 italic">点击城墙顶部虚线框放置</div>
        )}
      </div>

      <div className="mb-3">
        <div className="text-xs text-bamboo-300 mb-2">已布置 ({weapons.length})：</div>
        <div className="space-y-1.5 max-h-32 overflow-y-auto panel-scroll pr-1">
          {weapons.length === 0 && <div className="text-xs text-ink-400 italic">尚无器械</div>}
          {weapons.map((w) => {
            const cfg = WEAPON_CONFIGS[w.type];
            const isSel = w.id === selectedId;
            return (
              <div
                key={w.id}
                onClick={() => onSelect(w.id)}
                className={`flex items-center justify-between px-2 py-1.5 rounded cursor-pointer text-xs ${
                  isSel ? 'bg-ink-600 border border-bamboo-400' : 'bg-ink-700 border border-transparent hover:bg-ink-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: cfg.color }} />
                  <span className="text-bamboo-100">{cfg.label}</span>
                  <span className="text-ink-300 text-[10px]">💰{weaponCosts[w.id] || 0}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(w.id);
                  }}
                  className="text-vermilion-400 hover:text-vermilion-500 p-0.5"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto panel-scroll pr-1">
        {selected && selectedCfg ? (
          <div>
            <div className="flex items-center gap-2 mb-3 py-1.5 px-2 rounded bg-ink-700 border border-ink-600">
              <span className="w-3 h-3 rounded-sm" style={{ background: selectedCfg.color }} />
              <span className="font-title text-base text-bamboo-100">{selectedCfg.label} 参数</span>
              <span className="ml-auto text-xs text-bamboo-300">占用 {selectedCfg.spaceOccupancy} 格</span>
            </div>

            <div className="mb-3 pb-2 border-b border-ink-600">
              <div className="text-[11px] text-bamboo-300 mb-2 flex items-center gap-1">
                <Target size={12} />
                火力参数
              </div>
              <Slider
                label="射程"
                value={selected.range}
                min={selectedCfg.rangeMin}
                max={selectedCfg.rangeMax}
                unit="px"
                icon={<Target size={10} />}
                onChange={(v) => onUpdate(selected.id, { range: v })}
              />
              <Slider
                label="射速"
                value={selected.fireRate}
                min={selectedCfg.fireRateMin}
                max={selectedCfg.fireRateMax}
                step={0.1}
                unit="/秒"
                icon={<Clock size={10} />}
                onChange={(v) => onUpdate(selected.id, { fireRate: v })}
              />
              <Slider
                label="威力"
                value={selected.damage}
                min={selectedCfg.damageMin}
                max={selectedCfg.damageMax}
                icon={<Target size={10} />}
                onChange={(v) => onUpdate(selected.id, { damage: v })}
              />
            </div>

            <div className="mb-3 pb-2 border-b border-ink-600">
              <div className="text-[11px] text-bamboo-300 mb-2">瞄准参数</div>
              <Slider
                label="朝向"
                value={selected.angle}
                min={-10}
                max={100}
                unit="°"
                onChange={(v) => onUpdate(selected.id, { angle: v })}
              />
              <Slider
                label="散射角"
                value={selected.spread}
                min={10}
                max={160}
                unit="°"
                onChange={(v) => onUpdate(selected.id, { spread: v })}
              />
            </div>

            <div className="mb-3">
              <div className="text-[11px] text-bamboo-300 mb-2 flex items-center gap-1">
                <Package size={12} />
                弹药与装填
              </div>
              <Slider
                label="弹匣容量"
                value={selected.maxAmmo}
                min={10}
                max={100}
                unit="发"
                icon={<Package size={10} />}
                onChange={(v) => onUpdate(selected.id, { maxAmmo: v })}
              />
              <Slider
                label="装填时间"
                value={selected.reloadTime}
                min={3}
                max={30}
                step={0.5}
                unit="秒"
                icon={<Clock size={10} />}
                onChange={(v) => onUpdate(selected.id, { reloadTime: v })}
              />
            </div>

            <div className="mt-3 pt-2 border-t border-ink-600 text-xs text-bamboo-300 space-y-1">
              <div>制造成本：<span className="text-bamboo-100 font-mono">💰 {weaponCosts[selected.id] || 0}</span></div>
              <div>单器DPS：<span className="text-bamboo-100 font-mono">{(selected.fireRate * selected.damage).toFixed(1)}</span></div>
              <div>持续输出：<span className="text-bamboo-100 font-mono">
                {(selected.fireRate * selected.damage * selected.maxAmmo / (selected.maxAmmo / selected.fireRate + selected.reloadTime)).toFixed(1)}
              </span> /秒</div>
            </div>
          </div>
        ) : (
          <div className="text-xs text-ink-400 italic text-center py-8">
            点击列表中的器械或画布上的器械<br />查看并调整参数
          </div>
        )}
      </div>
    </div>
  );
};

export default WeaponPanel;
