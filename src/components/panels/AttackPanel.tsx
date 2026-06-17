import React from 'react';
import { AttackUnit, AttackType, ATTACK_CONFIGS } from '@/types';
import { Plus, Trash2 } from 'lucide-react';

interface Props {
  attacks: AttackUnit[];
  onAdd: (type: AttackType) => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<AttackUnit>) => void;
  wallHeight: number;
}

const AttackPanel: React.FC<Props> = ({ attacks, onAdd, onRemove, onUpdate, wallHeight }) => {
  return (
    <div className="h-full flex flex-col">
      <h2 className="font-title text-xl text-bamboo-100 mb-3 pb-2 border-b border-ink-600">攻城手段</h2>

      <div className="mb-3">
        <div className="text-xs text-bamboo-300 mb-2">添加攻城单位：</div>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(ATTACK_CONFIGS) as AttackType[]).map((type) => {
            const cfg = ATTACK_CONFIGS[type];
            return (
              <button
                key={type}
                onClick={() => onAdd(type)}
                className="flex flex-col items-center py-2 px-1 rounded border border-ink-600 bg-ink-700 hover:bg-ink-600 text-xs text-bamboo-200 transition"
              >
                <span className="text-base mb-0.5">{cfg.icon}</span>
                <span>{cfg.label}</span>
                <Plus size={12} className="mt-0.5 text-bamboo-400" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto panel-scroll pr-1 space-y-2.5">
        {attacks.length === 0 && <div className="text-xs text-ink-400 italic text-center py-6">尚无攻城单位</div>}
        {attacks.map((a) => {
          const cfg = ATTACK_CONFIGS[a.type];
          return (
            <div key={a.id} className="bg-ink-700 rounded p-2.5 border border-ink-600">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs text-bamboo-100">
                  <span className="text-base">{cfg.icon}</span>
                  <span className="font-title">{cfg.label}</span>
                </div>
                <button onClick={() => onRemove(a.id)} className="text-vermilion-400 hover:text-vermilion-500 p-0.5">
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="space-y-1.5">
                <div>
                  <div className="flex justify-between text-[10px] mb-0.5">
                    <span className="text-bamboo-300">位置</span>
                    <span className="text-bamboo-100 font-mono">{a.position.toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={a.position}
                    onChange={(e) => onUpdate(a.id, { position: parseFloat(e.target.value) })}
                    className="w-full slider-ink"
                  />
                </div>
                {a.type !== 'battering_ram' && (
                  <div>
                    <div className="flex justify-between text-[10px] mb-0.5">
                      <span className="text-bamboo-300">高度</span>
                      <span className="text-bamboo-100 font-mono">{(a.height * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={a.height}
                      onChange={(e) => onUpdate(a.id, { height: parseFloat(e.target.value) })}
                      className="w-full slider-ink"
                    />
                  </div>
                )}
                <div>
                  <div className="flex justify-between text-[10px] mb-0.5">
                    <span className="text-bamboo-300">生命值</span>
                    <span className="text-bamboo-100 font-mono">{a.hp}</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={2000}
                    step={10}
                    value={a.hp}
                    onChange={(e) => onUpdate(a.id, { hp: parseFloat(e.target.value) })}
                    className="w-full slider-ink"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 pt-2 border-t border-ink-600">
        <div className="text-[10px] text-bamboo-300 mb-1">城墙高度</div>
        <input
          type="range"
          min={30}
          max={95}
          value={wallHeight}
          onChange={(e) => {
            // wallHeight is handled by parent via updateScheme
          }}
          className="w-full slider-ink opacity-0 pointer-events-none"
          style={{ display: 'none' }}
        />
      </div>
    </div>
  );
};

export default AttackPanel;
