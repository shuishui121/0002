import React, { useEffect, useState } from 'react';
import { DefenseScheme } from '@/types';
import { saveScheme, getAllSchemes, deleteScheme } from '@/hooks/useIndexedDB';
import { Save, Trash2, GitCompare, FolderOpen, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Props {
  scheme: DefenseScheme;
  onLoad: (s: DefenseScheme) => void;
  onReset: () => void;
  compareLeftId?: number | null;
  compareRightId?: number | null;
  onToggleCompare?: (id: number, side: 'left' | 'right') => void;
}

const SchemePanel: React.FC<Props> = ({ scheme, onLoad, onReset, compareLeftId, compareRightId, onToggleCompare }) => {
  const [schemes, setSchemes] = useState<DefenseScheme[]>([]);
  const [name, setName] = useState(scheme.name);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const refresh = async () => {
    const list = await getAllSchemes();
    setSchemes(list);
  };

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    setName(scheme.name);
  }, [scheme.name, scheme.updatedAt]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const trimmedName = name.trim() || '未命名方案';
      const { id: _omit, ...schemeWithoutId } = scheme;
      const toSave: DefenseScheme = { ...schemeWithoutId, name: trimmedName };
      const id = await saveScheme(toSave);
      const saved = { ...toSave, id };
      onLoad(saved);
      await refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await deleteScheme(id);
    await refresh();
  };

  const canCompare = compareLeftId != null && compareRightId != null;

  return (
    <div className="h-full flex flex-col">
      <h2 className="font-title text-xl text-bamboo-100 mb-3 pb-2 border-b border-ink-600">方案管理</h2>

      <div className="mb-3">
        <div className="text-xs text-bamboo-300 mb-1.5">当前方案名称</div>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 bg-ink-700 border border-ink-600 rounded px-2 py-1.5 text-xs text-bamboo-100 focus:outline-none focus:border-bamboo-400"
            placeholder="输入方案名称..."
          />
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1 px-3 py-1.5 rounded bg-bamboo-500 text-ink-900 text-xs font-medium hover:bg-bamboo-400 disabled:opacity-50 transition"
          >
            <Save size={13} />
            {saving ? '保存中' : '保存'}
          </button>
        </div>
      </div>

      <div className="flex gap-1.5 mb-3">
        <button
          onClick={onReset}
          className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-ink-600 bg-ink-700 text-xs text-bamboo-200 hover:bg-ink-600 transition"
        >
          <RotateCcw size={12} />
          重置
        </button>
        <button
          onClick={() => navigate(`/compare?left=${compareLeftId}&right=${compareRightId}`)}
          disabled={!canCompare}
          className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-bamboo-500 bg-ink-700 text-xs text-bamboo-100 hover:bg-ink-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <GitCompare size={12} />
          对比
        </button>
      </div>

      {onToggleCompare && (
        <div className="mb-2 px-2 py-1.5 bg-ink-700 rounded border border-ink-600 text-[10px] text-bamboo-300">
          💡 点击方案的 <span className="text-bronze">左</span>/<span className="text-flame">右</span> 按钮选择对比的两套方案
          {canCompare && <span className="ml-1 text-bamboo-100">已选好，可点"对比"</span>}
        </div>
      )}

      <div className="text-xs text-bamboo-300 mb-2">已保存方案 ({schemes.length})</div>
      <div className="flex-1 overflow-y-auto panel-scroll pr-1 space-y-1.5">
        {schemes.length === 0 && <div className="text-xs text-ink-400 italic text-center py-6">暂无保存的方案</div>}
        {schemes.map((s) => {
          const isLeft = compareLeftId === s.id;
          const isRight = compareRightId === s.id;
          return (
            <div
              key={s.id}
              className={`bg-ink-700 rounded p-2 border transition ${
                isLeft || isRight ? 'border-bamboo-400' : 'border-ink-600'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="text-xs text-bamboo-100 font-medium truncate flex-1 mr-2">{s.name}</div>
                <div className="text-[10px] text-ink-300 whitespace-nowrap">
                  {new Date(s.updatedAt).toLocaleDateString()}
                </div>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-bamboo-300 mb-1.5">
                <span>器械×{s.weapons.length}</span>
                <span>·</span>
                <span>波次×{s.timeline.waves.length}</span>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => onLoad(s)}
                  className="flex-1 flex items-center justify-center gap-0.5 px-1.5 py-1 rounded bg-ink-600 text-bamboo-200 hover:bg-ink-500 text-[10px]"
                >
                  <FolderOpen size={11} />
                  加载
                </button>
                {onToggleCompare && (
                  <>
                    <button
                      onClick={() => s.id != null && onToggleCompare(s.id, 'left')}
                      className={`px-1.5 py-1 rounded text-[10px] ${
                        isLeft ? 'bg-bronze text-ink-900' : 'bg-ink-600 text-bamboo-200 hover:bg-bronze hover:text-ink-900'
                      }`}
                    >
                      左
                    </button>
                    <button
                      onClick={() => s.id != null && onToggleCompare(s.id, 'right')}
                      className={`px-1.5 py-1 rounded text-[10px] ${
                        isRight ? 'bg-flame text-ink-900' : 'bg-ink-600 text-bamboo-200 hover:bg-flame hover:text-ink-900'
                      }`}
                    >
                      右
                    </button>
                  </>
                )}
                <button
                  onClick={() => s.id != null && handleDelete(s.id)}
                  className="px-1.5 py-1 rounded bg-ink-600 text-vermilion-400 hover:bg-vermilion-600 hover:text-white text-[10px]"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SchemePanel;
