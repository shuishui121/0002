import React, { useRef } from 'react';
import { Stage, Layer, Rect } from 'react-konva';
import Konva from 'konva';
import WallLayer from './WallLayer';
import HeatmapLayer from './HeatmapLayer';
import DynamicHeatmapLayer from './DynamicHeatmapLayer';
import WeaponLayer from './WeaponLayer';
import DynamicAttackLayer from './DynamicAttackLayer';
import {
  DefenseScheme,
  WeaponType,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  WALL_LEFT_RATIO,
  WALL_RIGHT_RATIO,
  ActiveUnit,
  FireEvent,
} from '@/types';
import { HeatmapResult } from '@/utils/heatmap';
import { getWallBounds } from '@/utils/geometry';

interface Props {
  scheme: DefenseScheme;
  selectedWeaponId: string | null;
  onSelectWeapon: (id: string | null) => void;
  onUpdateWeapon: (id: string, patch: { x?: number; y?: number }) => void;
  onAddWeapon: (type: WeaponType, xPct: number, yPct: number) => void;
  heatmap: HeatmapResult;
  dynamicHeatmap?: Float32Array | null;
  activeUnits?: ActiveUnit[];
  fireEvents?: FireEvent[];
  currentTime?: number;
  wallHpPercent?: number;
  placementType: WeaponType | null;
  showStaticHeatmap?: boolean;
  showDynamicHeatmap?: boolean;
  readOnly?: boolean;
  width?: number;
  height?: number;
}

const DefenseCanvas: React.FC<Props> = ({
  scheme,
  selectedWeaponId,
  onSelectWeapon,
  onUpdateWeapon,
  onAddWeapon,
  heatmap,
  dynamicHeatmap,
  activeUnits = [],
  fireEvents = [],
  currentTime = 0,
  wallHpPercent,
  placementType,
  showStaticHeatmap = true,
  showDynamicHeatmap = true,
  readOnly,
  width = CANVAS_WIDTH,
  height = CANVAS_HEIGHT,
}) => {
  const stageRef = useRef<Konva.Stage>(null);
  const scaleX = width / CANVAS_WIDTH;
  const scaleY = height / CANVAS_HEIGHT;

  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (readOnly || !placementType) {
      if (e.target === e.target.getStage()) onSelectWeapon(null);
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;
    const pos = stage.getPointerPosition();
    if (!pos) return;

    const absX = pos.x / scaleX;
    const absY = pos.y / scaleY;
    const bounds = getWallBounds(scheme.wallHeight / 100);
    const wallWidth = bounds.right - bounds.left;
    const wallHeightPx = bounds.bottom - bounds.top;

    if (absX < bounds.left || absX > bounds.right) return;
    if (absY < bounds.top - 10 || absY > bounds.top + wallHeightPx * 0.3) return;

    const xPct = ((absX - bounds.left) / wallWidth) * 100;
    const yPct = 100 - ((absY - bounds.top) / wallHeightPx) * 100;
    onAddWeapon(placementType, xPct, yPct);
  };

  const displayWallHp = wallHpPercent ?? 1;

  return (
    <Stage
      ref={stageRef}
      width={width}
      height={height}
      onClick={handleStageClick}
      style={{ cursor: placementType && !readOnly ? 'crosshair' : 'default', borderRadius: 8 }}
      scaleX={scaleX}
      scaleY={scaleY}
    >
      <WallLayer wallHeight={scheme.wallHeight} wallHpPercent={displayWallHp} />

      {showStaticHeatmap && (
        <HeatmapLayer weapons={scheme.weapons} wallHeight={scheme.wallHeight} heatmap={heatmap} />
      )}

      {showDynamicHeatmap && dynamicHeatmap && dynamicHeatmap.length > 0 && (
        <DynamicHeatmapLayer heatmapData={dynamicHeatmap} opacity={0.5} />
      )}

      <WeaponLayer
        weapons={scheme.weapons}
        wallHeight={scheme.wallHeight}
        selectedId={selectedWeaponId}
        onSelect={onSelectWeapon}
        onDragEnd={(id, xPct, yPct) => onUpdateWeapon(id, { x: xPct, y: yPct })}
        readOnly={readOnly}
      />

      <DynamicAttackLayer
        activeUnits={activeUnits}
        wallHeight={scheme.wallHeight}
        fireEvents={fireEvents}
        currentTime={currentTime}
      />

      {placementType && !readOnly && (
        <Layer>
          <Rect
            x={CANVAS_WIDTH * WALL_LEFT_RATIO}
            y={getWallBounds(scheme.wallHeight / 100).top - 10}
            width={CANVAS_WIDTH * (WALL_RIGHT_RATIO - WALL_LEFT_RATIO)}
            height={getWallBounds(scheme.wallHeight / 100).bottom - getWallBounds(scheme.wallHeight / 100).top}
            stroke="#ffcc00"
            strokeWidth={2}
            dash={[6, 4]}
            opacity={0.6}
            listening={false}
          />
        </Layer>
      )}
    </Stage>
  );
};

export default DefenseCanvas;
