import React, { useMemo, memo } from 'react';
import { Layer, Rect, Line, Text, Group, Circle, Shape, RegularPolygon } from 'react-konva';
import { ActiveUnit, UNIT_CONFIGS, CANVAS_HEIGHT, CANVAS_WIDTH, FireEvent } from '@/types';
import { getWallBounds } from '@/utils/geometry';

interface Props {
  activeUnits: ActiveUnit[];
  wallHeight: number;
  fireEvents: FireEvent[];
  currentTime: number;
}

const areUnitsEqual = (prev: { unit: ActiveUnit; currentTime: number }, next: { unit: ActiveUnit; currentTime: number }) => {
  const pu = prev.unit;
  const nu = next.unit;
  return (
    pu.id === nu.id &&
    pu.isAlive === nu.isAlive &&
    pu.hp === nu.hp &&
    pu.x === nu.x &&
    pu.y === nu.y &&
    pu.hasReachedWall === nu.hasReachedWall &&
    pu.deathTime === nu.deathTime &&
    pu.trail.length === nu.trail.length &&
    (pu.trail.length === 0 || pu.trail[pu.trail.length - 1].x === nu.trail[nu.trail.length - 1].x) &&
    prev.currentTime === next.currentTime
  );
};

const UnitRenderer: React.FC<{ unit: ActiveUnit; currentTime: number }> = memo(({ unit, currentTime }) => {
  if (!unit.isAlive && unit.deathTime) {
    const timeSinceDeath = currentTime - unit.deathTime;
    if (timeSinceDeath > 2) return null;
    const fadeOpacity = Math.max(0, 1 - timeSinceDeath / 2);
    return (
      <Group key={unit.id} opacity={fadeOpacity}>
        <Line points={[unit.x - 15, unit.y - 5, unit.x + 15, unit.y + 5]} stroke="#555555" strokeWidth={2} />
        <Line points={[unit.x - 15, unit.y + 5, unit.x + 15, unit.y - 5]} stroke="#555555" strokeWidth={2} />
      </Group>
    );
  }

  if (!unit.isAlive) return null;

  const cfg = UNIT_CONFIGS[unit.type];
  const hpPercent = unit.hp / unit.maxHp;
  const hpBarWidth = 24;
  const hpBarHeight = 3;

  return (
    <Group key={unit.id}>
      {unit.trail.length > 1 && (
        <Shape
          sceneFunc={(ctx, shape) => {
            ctx.beginPath();
            ctx.moveTo(unit.trail[0].x, unit.trail[0].y);
            for (let i = 1; i < unit.trail.length; i++) {
              ctx.lineTo(unit.trail[i].x, unit.trail[i].y);
            }
            ctx.strokeShape(shape);
          }}
          stroke={cfg.dashColor}
          strokeWidth={1.5}
          dash={[4, 4]}
          opacity={0.4}
          listening={false}
        />
      )}

      <Group x={unit.x - cfg.width / 2} y={unit.y - cfg.height / 2}>
        {unit.type === 'infantry' && (
          <>
            <Circle x={cfg.width / 2} y={6} radius={5} fill={cfg.color} stroke="#2a1808" strokeWidth={1} />
            <Rect x={cfg.width / 2 - 4} y={10} width={8} height={10} fill={cfg.color} stroke="#2a1808" strokeWidth={1} />
            <Line points={[cfg.width / 2 - 6, 12, cfg.width / 2 - 2, 8]} stroke="#cccccc" strokeWidth={2} />
            <Line points={[cfg.width / 2 + 6, 12, cfg.width / 2 + 2, 8]} stroke="#cccccc" strokeWidth={2} />
          </>
        )}

        {unit.type === 'archer' && (
          <>
            <Circle x={cfg.width / 2} y={5} radius={4.5} fill={cfg.color} stroke="#0a2a0a" strokeWidth={1} />
            <Rect x={cfg.width / 2 - 3.5} y={9} width={7} height={8} fill={cfg.color} stroke="#0a2a0a" strokeWidth={1} />
            <Line points={[cfg.width / 2 + 2, 8, cfg.width / 2 + 2, 2]} stroke="#8b4513" strokeWidth={1.5} />
            <Line points={[cfg.width / 2 - 2, 10, cfg.width / 2 + 6, 10]} stroke="#8b4513" strokeWidth={1} />
          </>
        )}

        {unit.type === 'ladder' && (
          <>
            <Rect x={cfg.width / 2 - 5} y={2} width={10} height={18} fill="#3d2817" stroke="#1a0f08" strokeWidth={1} cornerRadius={2} />
            <Line points={[cfg.width / 2 - 4, 4, cfg.width / 2 - 4, 18]} stroke={cfg.color} strokeWidth={1.5} />
            <Line points={[cfg.width / 2 + 4, 4, cfg.width / 2 + 4, 18]} stroke={cfg.color} strokeWidth={1.5} />
            {[6, 10, 14].map((y, i) => (
              <Line key={i} points={[cfg.width / 2 - 4, y, cfg.width / 2 + 4, y]} stroke={cfg.color} strokeWidth={1} />
            ))}
          </>
        )}

        {unit.type === 'battering_ram' && (
          <>
            <Rect x={0} y={4} width={cfg.width} height={14} fill={cfg.color} stroke="#1a1a1a" strokeWidth={1.5} cornerRadius={2} />
            <Rect x={-6} y={7} width={cfg.width + 12} height={4} fill="#6b4423" stroke="#2a1808" strokeWidth={1} />
            <Circle x={3} y={cfg.height - 1} radius={3} fill="#2a1808" />
            <Circle x={cfg.width - 3} y={cfg.height - 1} radius={3} fill="#2a1808" />
            <RegularPolygon
              sides={3}
              x={cfg.width + 4}
              y={10}
              radius={5}
              fill="#8b2500"
              rotation={-90}
            />
          </>
        )}
      </Group>

      <Rect
        x={unit.x - hpBarWidth / 2}
        y={unit.y - cfg.height / 2 - 8}
        width={hpBarWidth}
        height={hpBarHeight}
        fill="#333333"
        cornerRadius={1}
      />
      <Rect
        x={unit.x - hpBarWidth / 2}
        y={unit.y - cfg.height / 2 - 8}
        width={hpBarWidth * hpPercent}
        height={hpBarHeight}
        fill={hpPercent > 0.6 ? '#4ade80' : hpPercent > 0.3 ? '#fbbf24' : '#ef4444'}
        cornerRadius={1}
      />

      {unit.hasReachedWall && (
        <>
          <Circle x={unit.x} y={unit.y} radius={16} stroke="#ff4444" strokeWidth={2} opacity={0.5 + Math.sin(currentTime * 6) * 0.3} />
          <Text x={unit.x - 8} y={unit.y - 24} text="⚠" fontSize={12} fill="#ff4444" />
        </>
      )}
    </Group>
  );
}, areUnitsEqual);

const FireEventRenderer: React.FC<{ events: FireEvent[]; currentTime: number }> = memo(({ events, currentTime }) => {
  return (
    <>
      {events.map((event, i) => {
        const progress = (currentTime - event.time) / 0.15;
        const opacity = Math.max(0, 1 - progress);
        const currentX = event.fromX + (event.toX - event.fromX) * progress;
        const currentY = event.fromY + (event.toY - event.fromY) * progress;

        return (
          <Group key={`fire-${event.time}-${i}`}>
            <Line
              points={[event.fromX, event.fromY, currentX, currentY]}
              stroke="#ffff00"
              strokeWidth={2}
              opacity={opacity * 0.8}
              listening={false}
            />
            <Circle x={currentX} y={currentY} radius={4} fill="#ffff00" opacity={opacity} listening={false} />
            {progress > 0.9 && (
              <Circle
                x={event.toX}
                y={event.toY}
                radius={8 * (1 + progress - 0.9)}
                stroke="#ff6600"
                strokeWidth={2}
                opacity={(1 - progress) * 2}
                listening={false}
              />
            )}
          </Group>
        );
      })}
    </>
  );
}, (prev, next) => {
  if (prev.events.length !== next.events.length || prev.currentTime !== next.currentTime) return false;
  if (prev.events.length === 0) return true;
  const lastPrev = prev.events[prev.events.length - 1];
  const lastNext = next.events[next.events.length - 1];
  return lastPrev.time === lastNext.time && lastPrev.targetId === lastNext.targetId;
});

const DynamicAttackLayer: React.FC<Props> = memo(({ activeUnits, wallHeight, fireEvents, currentTime }) => {
  const wallHeightRatio = wallHeight / 100;
  const bounds = getWallBounds(wallHeightRatio);

  const sortedUnits = useMemo(() => {
    return [...activeUnits].sort((a, b) => {
      if (a.isAlive && !b.isAlive) return -1;
      if (!a.isAlive && b.isAlive) return 1;
      return b.x - a.x;
    });
  }, [activeUnits]);

  const recentFireEvents = useMemo(() => {
    return fireEvents.filter((e) => currentTime - e.time < 0.15);
  }, [fireEvents, currentTime]);

  return (
    <Layer>
      <Rect
        x={bounds.right}
        y={0}
        width={CANVAS_WIDTH - bounds.right}
        height={CANVAS_HEIGHT}
        fill="#142414"
        opacity={0.5}
        listening={false}
      />
      <Line
        points={[bounds.right, 0, bounds.right, CANVAS_HEIGHT]}
        stroke="#2a3f2a"
        strokeWidth={1}
        dash={[4, 4]}
        listening={false}
      />
      <Text x={bounds.right + 8} y={8} text="楚军阵地" fontSize={10} fill="#5a7a5a" fontStyle="italic" listening={false} />

      <Line
        points={[bounds.right - 20, 0, bounds.right - 20, CANVAS_HEIGHT]}
        stroke="#4a2a1a"
        strokeWidth={1}
        dash={[8, 4]}
        opacity={0.5}
        listening={false}
      />
      <Text x={bounds.right - 100} y={8} text="城墙防线" fontSize={10} fill="#8b6914" fontStyle="italic" listening={false} />

      {sortedUnits.map((unit) => (
        <UnitRenderer key={unit.id} unit={unit} currentTime={currentTime} />
      ))}
      <FireEventRenderer events={recentFireEvents} currentTime={currentTime} />
    </Layer>
  );
}, (prev, next) => {
  return (
    prev.activeUnits === next.activeUnits &&
    prev.wallHeight === next.wallHeight &&
    prev.fireEvents === next.fireEvents &&
    prev.currentTime === next.currentTime
  );
});

export default DynamicAttackLayer;
