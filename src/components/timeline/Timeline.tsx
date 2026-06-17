import React, { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { Stage, Layer, Rect, Text, Line, Group, Circle } from 'react-konva';
import Konva from 'konva';
import { Wave, UnitType, UNIT_CONFIGS, TIMELINE_HEIGHT, TIMELANE_HEIGHT, CANVAS_WIDTH } from '@/types';
import { useDefenseStore } from '@/store/useDefenseStore';
import { Plus, Trash2, Play, Pause, RotateCcw, ZoomIn, ZoomOut, GripVertical } from 'lucide-react';

interface Props {
  width?: number;
}

const WAVE_HEIGHT = 35;
const WAVE_PADDING = 5;
const TIME_LABEL_WIDTH = 60;
const TRACK_LEFT = TIME_LABEL_WIDTH + 10;

const Timeline: React.FC<Props> = ({ width = CANVAS_WIDTH }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [draggingWaveId, setDraggingWaveId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDraggingProgress, setIsDraggingProgress] = useState(false);
  const [hoveredWaveId, setHoveredWaveId] = useState<string | null>(null);

  const {
    scheme,
    selectedWaveId,
    selectWave,
    addWave,
    removeWave,
    updateWave,
    updateWaveUnitCount,
    reorderWaves,
    setTimelineZoom,
    setTimelinePan,
    setSimulationPlaying,
    setSimulationTime,
    setSimulationSpeed,
    resetSimulation,
    simulationState,
    generateDemoWaves,
  } = useDefenseStore();

  const { waves, zoom, panOffset, totalDuration } = scheme.timeline;
  const { isPlaying, currentTime, speed } = simulationState;

  const timelineWidth = width - TRACK_LEFT - 20;
  const pixelsPerSecond = (timelineWidth * zoom) / totalDuration;

  const visibleStart = panOffset;
  const visibleEnd = panOffset + totalDuration / zoom;

  const timeToX = useCallback((time: number) => {
    return TRACK_LEFT + (time - visibleStart) * pixelsPerSecond;
  }, [visibleStart, pixelsPerSecond]);

  const xToTime = useCallback((x: number) => {
    return (x - TRACK_LEFT) / pixelsPerSecond + visibleStart;
  }, [visibleStart, pixelsPerSecond]);

  const timelineHeight = Math.max(TIMELINE_HEIGHT, waves.length * (WAVE_HEIGHT + WAVE_PADDING) + 60);

  const handleWaveMouseDown = useCallback((e: Konva.KonvaEventObject<MouseEvent>, wave: Wave) => {
    e.cancelBubble = true;
    const pos = e.target.getStage()?.getPointerPosition();
    if (!pos) return;

    const waveX = timeToX(wave.startTime);
    setDraggingWaveId(wave.id);
    setDragOffset({
      x: pos.x - waveX,
      y: pos.y - wave.yPosition,
    });
    selectWave(wave.id);
  }, [timeToX, selectWave]);

  const handleStageMouseMove = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    const stage = stageRef.current;
    if (!stage) return;

    const pos = stage.getPointerPosition();
    if (!pos) return;

    if (isDraggingProgress) {
      const newTime = Math.max(0, Math.min(totalDuration, xToTime(pos.x)));
      setSimulationTime(newTime);
      return;
    }

    if (draggingWaveId) {
      const newStartTime = Math.max(0, xToTime(pos.x - dragOffset.x));
      const currentWave = waves.find(w => w.id === draggingWaveId);
      if (currentWave) {
        const newY = pos.y - dragOffset.y;
        const newIndex = Math.max(0, Math.min(waves.length - 1, Math.floor((newY - 40) / (WAVE_HEIGHT + WAVE_PADDING))));
        reorderWaves(draggingWaveId, newIndex, Math.round(newStartTime));
      }
    }
  }, [draggingWaveId, dragOffset, isDraggingProgress, xToTime, waves, totalDuration, setSimulationTime, reorderWaves]);

  const handleStageMouseUp = useCallback(() => {
    setDraggingWaveId(null);
    setIsDraggingProgress(false);
  }, []);

  const handleProgressMouseDown = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    setIsDraggingProgress(true);
    if (isPlaying) {
      setSimulationPlaying(false);
    }
  }, [isPlaying, setSimulationPlaying]);

  const handleStageClick = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    if (e.target === e.target.getStage()) {
      selectWave(null);
    }
  }, [selectWave]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setTimelineZoom(Math.max(0.25, Math.min(4, zoom + delta)));
  }, [zoom, setTimelineZoom]);

  const handlePlayPause = () => {
    if (currentTime >= totalDuration) {
      resetSimulation();
    }
    setSimulationPlaying(!isPlaying);
  };

  const handleReset = () => {
    resetSimulation();
  };

  const handleZoomIn = () => setTimelineZoom(Math.min(4, zoom + 0.25));
  const handleZoomOut = () => setTimelineZoom(Math.max(0.25, zoom - 0.25));

  const timeMarkers = useMemo(() => {
    const markers: number[] = [];
    const interval = Math.max(10, Math.ceil((visibleEnd - visibleStart) / 10));
    for (let t = Math.floor(visibleStart / interval) * interval; t <= visibleEnd; t += interval) {
      if (t >= 0 && t <= totalDuration) {
        markers.push(t);
      }
    }
    return markers;
  }, [visibleStart, visibleEnd, totalDuration]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getWaveColor = (wave: Wave, isSelected: boolean, isHovered: boolean): string => {
    if (isSelected) return '#ffcc00';
    if (isHovered) return '#666666';
    return '#3d3d3d';
  };

  const getWaveBorderColor = (wave: Wave): string => {
    const totalUnits = wave.units.reduce((sum, u) => sum + u.count, 0);
    if (totalUnits >= 100) return '#ff4444';
    if (totalUnits >= 50) return '#ff8800';
    return '#555555';
  };

  return (
    <div className="bg-ink-800 rounded-lg border border-ink-600 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-ink-600">
        <div className="flex items-center gap-2">
          <h3 className="font-title text-bamboo-100 text-sm">进攻时序编排</h3>
          <span className="text-xs text-ink-400">
            {waves.length} 波次 | 总时长 {formatTime(totalDuration)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => addWave()}
            className="flex items-center gap-1 px-2 py-1 text-xs bg-ink-700 hover:bg-ink-600 text-bamboo-200 rounded border border-ink-500 transition"
          >
            <Plus size={12} />
            添加波次
          </button>
          <button
            onClick={generateDemoWaves}
            className="flex items-center gap-1 px-2 py-1 text-xs bg-vermilion-800 hover:bg-vermilion-700 text-bamboo-100 rounded border border-vermilion-600 transition"
          >
            生成10波次Demo
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 px-4 py-2 border-b border-ink-600 bg-ink-750">
        <div className="flex items-center gap-1">
          <button
            onClick={handlePlayPause}
            className="p-2 bg-bamboo-700 hover:bg-bamboo-600 text-white rounded transition"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            onClick={handleReset}
            className="p-2 bg-ink-600 hover:bg-ink-500 text-bamboo-200 rounded transition"
          >
            <RotateCcw size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-ink-400">速度:</span>
          {[0.5, 1, 2, 4].map((s) => (
            <button
              key={s}
              onClick={() => setSimulationSpeed(s)}
              className={`px-2 py-0.5 text-xs rounded transition ${
                speed === s
                  ? 'bg-bamboo-600 text-white'
                  : 'bg-ink-600 text-bamboo-300 hover:bg-ink-500'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={handleZoomOut}
            className="p-1 bg-ink-600 hover:bg-ink-500 text-bamboo-200 rounded transition"
          >
            <ZoomOut size={14} />
          </button>
          <span className="text-xs text-ink-400 w-12 text-center">{(zoom * 100).toFixed(0)}%</span>
          <button
            onClick={handleZoomIn}
            className="p-1 bg-ink-600 hover:bg-ink-500 text-bamboo-200 rounded transition"
          >
            <ZoomIn size={14} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-ink-400">时间:</span>
          <span className="font-mono text-sm text-bamboo-100">
            {formatTime(currentTime)} / {formatTime(totalDuration)}
          </span>
        </div>
      </div>

      <div ref={containerRef} onWheel={handleWheel}>
        <Stage
          ref={stageRef}
          width={width}
          height={timelineHeight}
          onMouseMove={handleStageMouseMove}
          onMouseUp={handleStageMouseUp}
          onMouseLeave={handleStageMouseUp}
          onClick={handleStageClick}
          style={{ cursor: isDraggingProgress || draggingWaveId ? 'grabbing' : 'default' }}
        >
          <Layer>
            <Rect x={0} y={0} width={width} height={40} fill="#1a1a1a" />
            <Rect x={0} y={40} width={TRACK_LEFT} height={timelineHeight} fill="#222222" />

            {timeMarkers.map((t) => (
              <React.Fragment key={t}>
                <Line
                  points={[timeToX(t), 40, timeToX(t), timelineHeight]}
                  stroke="#333333"
                  strokeWidth={1}
                />
                <Text
                  x={timeToX(t) - 20}
                  y={12}
                  text={formatTime(t)}
                  fontSize={11}
                  fill="#888888"
                  width={40}
                  align="center"
                />
              </React.Fragment>
            ))}

            {waves.map((wave, index) => (
              <Group key={wave.id}>
                <Rect
                  x={0}
                  y={40 + index * (WAVE_HEIGHT + WAVE_PADDING)}
                  width={TRACK_LEFT}
                  height={WAVE_HEIGHT}
                  fill={selectedWaveId === wave.id ? '#2a2a2a' : '#222222'}
                />
                <Text
                  x={8}
                  y={40 + index * (WAVE_HEIGHT + WAVE_PADDING) + 10}
                  text={wave.name}
                  fontSize={11}
                  fill="#aaaaaa"
                  width={TIME_LABEL_WIDTH - 12}
                  ellipsis={true}
                />
                <Text
                  x={8}
                  y={40 + index * (WAVE_HEIGHT + WAVE_PADDING) + 24}
                  text={`${formatTime(wave.startTime)}`}
                  fontSize={9}
                  fill="#666666"
                />
              </Group>
            ))}

            {waves.map((wave, index) => {
              const waveX = timeToX(wave.startTime);
              const waveY = 40 + index * (WAVE_HEIGHT + WAVE_PADDING);
              const isSelected = selectedWaveId === wave.id;
              const isHovered = hoveredWaveId === wave.id;
              const totalUnits = wave.units.reduce((sum, u) => sum + u.count, 0);
              const waveWidth = Math.max(60, Math.min(200, totalUnits * 1.5 + 60));

              return (
                <Group
                  key={`wave-${wave.id}`}
                  onMouseDown={(e) => handleWaveMouseDown(e, wave)}
                  onMouseEnter={() => setHoveredWaveId(wave.id)}
                  onMouseLeave={() => setHoveredWaveId(null)}
                >
                  <Rect
                    x={waveX}
                    y={waveY}
                    width={waveWidth}
                    height={WAVE_HEIGHT}
                    fill={getWaveColor(wave, isSelected, isHovered)}
                    stroke={getWaveBorderColor(wave)}
                    strokeWidth={isSelected ? 2 : 1}
                    cornerRadius={4}
                    draggable={false}
                    cursor="grab"
                  />

                  <Group
                    x={waveX + 5}
                    y={waveY + WAVE_HEIGHT / 2 - 8}
                    width={16}
                    height={16}
                  >
                    <GripVertical size={16} color="#888888" />
                  </Group>

                  {wave.units.map((unit, i) => {
                    const cfg = UNIT_CONFIGS[unit.type];
                    return (
                      <Group key={unit.type} x={waveX + 30 + i * 45} y={waveY + 8}>
                        <Circle
                          x={8}
                          y={8}
                          radius={10}
                          fill={cfg.color}
                          opacity={0.3}
                        />
                        <Text
                          x={0}
                          y={3}
                          text={cfg.icon}
                          fontSize={12}
                          width={16}
                          align="center"
                        />
                        <Text
                          x={18}
                          y={4}
                          text={`×${unit.count}`}
                          fontSize={10}
                          fill="#cccccc"
                        />
                      </Group>
                    );
                  })}
                </Group>
              );
            })}

            <Line
              points={[timeToX(currentTime), 0, timeToX(currentTime), timelineHeight]}
              stroke="#ff4444"
              strokeWidth={2}
              onMouseDown={handleProgressMouseDown}
              cursor="ew-resize"
            />
            <Circle
              x={timeToX(currentTime)}
              y={20}
              radius={8}
              fill="#ff4444"
              onMouseDown={handleProgressMouseDown}
              cursor="ew-resize"
            />
            <Rect
              x={timeToX(currentTime) - 25}
              y={4}
              width={50}
              height={24}
              fill="#ff4444"
              cornerRadius={4}
              onMouseDown={handleProgressMouseDown}
              cursor="ew-resize"
            />
            <Text
              x={timeToX(currentTime) - 20}
              y={10}
              text={formatTime(currentTime)}
              fontSize={10}
              fill="white"
              width={40}
              align="center"
              onMouseDown={handleProgressMouseDown}
              cursor="ew-resize"
            />
          </Layer>
        </Stage>
      </div>

      {selectedWaveId && (
        <div className="border-t border-ink-600 p-3 bg-ink-750">
          {(() => {
            const wave = waves.find((w) => w.id === selectedWaveId);
            if (!wave) return null;
            const totalUnits = wave.units.reduce((sum, u) => sum + u.count, 0);
            return (
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="text"
                      value={wave.name}
                      onChange={(e) => updateWave(wave.id, { name: e.target.value })}
                      className="bg-ink-700 text-bamboo-100 px-2 py-1 rounded border border-ink-500 text-sm font-title w-40"
                    />
                    <span className="text-xs text-ink-400">开始时间:</span>
                    <input
                      type="number"
                      value={wave.startTime}
                      onChange={(e) => updateWave(wave.id, { startTime: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="bg-ink-700 text-bamboo-100 px-2 py-1 rounded border border-ink-500 text-xs w-16"
                    />
                    <span className="text-xs text-ink-400">秒</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-ink-400">兵种配置:</span>
                    {(Object.keys(UNIT_CONFIGS) as UnitType[]).map((type) => {
                      const cfg = UNIT_CONFIGS[type];
                      const existing = wave.units.find((u) => u.type === type);
                      const count = existing?.count || 0;
                      return (
                        <div key={type} className="flex items-center gap-1 bg-ink-700 rounded px-2 py-1">
                          <span>{cfg.icon}</span>
                          <span className="text-xs text-bamboo-300">{cfg.label}</span>
                          <input
                            type="number"
                            min={0}
                            max={200}
                            value={count}
                            onChange={(e) => updateWaveUnitCount(wave.id, type, parseInt(e.target.value) || 0)}
                            className="bg-ink-600 text-bamboo-100 px-1 py-0.5 rounded border border-ink-500 text-xs w-12 text-center"
                          />
                        </div>
                      );
                    })}
                    <span className="text-xs text-ink-400 ml-2">总计: {totalUnits} 单位</span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    removeWave(wave.id);
                  }}
                  className="flex items-center gap-1 px-3 py-2 bg-vermilion-800 hover:bg-vermilion-700 text-bamboo-100 rounded border border-vermilion-600 transition text-sm"
                >
                  <Trash2 size={14} />
                  删除波次
                </button>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export default Timeline;
