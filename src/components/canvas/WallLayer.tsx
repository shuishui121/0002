import React from 'react';
import { Layer, Rect, Line, Shape, Text, Group } from 'react-konva';
import { CANVAS_WIDTH, CANVAS_HEIGHT, WALL_LEFT_RATIO, WALL_RIGHT_RATIO } from '@/types';

interface Props {
  wallHeight: number;
  wallHpPercent?: number;
}

const WallLayer: React.FC<Props> = ({ wallHeight, wallHpPercent = 1 }) => {
  const wallHeightPx = (wallHeight / 100) * (CANVAS_HEIGHT - 120);
  const baseY = CANVAS_HEIGHT - 30;
  const topY = baseY - wallHeightPx;
  const left = CANVAS_WIDTH * WALL_LEFT_RATIO;
  const right = CANVAS_WIDTH * WALL_RIGHT_RATIO;
  const width = right - left;

  const damageColor = wallHpPercent > 0.7 ? '#c9a96e' : wallHpPercent > 0.3 ? '#a8671c' : '#8b2500';

  const merlons = [];
  const merlonWidth = 18;
  const merlonHeight = 14;
  const gap = 10;
  let x = left;
  let i = 0;
  while (x + merlonWidth <= right + 1) {
    if (i % 2 === 0) {
      merlons.push(
        <Rect
          key={`m-${i}`}
          x={x}
          y={topY - merlonHeight}
          width={merlonWidth}
          height={merlonHeight}
          fill={wallHpPercent > 0.5 ? '#b0893f' : '#8a6a2f'}
          stroke="#654d22"
          strokeWidth={1}
        />
      );
    }
    x += merlonWidth;
    if (i % 2 === 0) x -= gap;
    i++;
  }

  const cracks = [];
  if (wallHpPercent < 0.7) {
    const crackCount = Math.floor((1 - wallHpPercent) * 15);
    for (let c = 0; c < crackCount; c++) {
      const cx = left + 10 + Math.random() * (width - 20);
      const cy = topY + 20 + Math.random() * (wallHeightPx - 40);
      const len = 15 + Math.random() * 30;
      cracks.push(
        <Line
          key={`crack-${c}`}
          points={[cx, cy, cx + (Math.random() - 0.5) * len, cy + len * 0.6]}
          stroke="#4a3010"
          strokeWidth={1 + Math.random()}
          opacity={0.6}
        />
      );
    }
  }

  return (
    <Layer>
      <Rect
        x={0}
        y={0}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        fill="#0e1c0e"
      />
      <Shape
        sceneFunc={(ctx, shape) => {
          ctx.beginPath();
          ctx.moveTo(0, baseY);
          ctx.lineTo(left - 40, baseY);
          ctx.lineTo(left - 20, topY + 10);
          ctx.lineTo(left, topY);
          ctx.lineTo(left, baseY);
          ctx.closePath();
          ctx.fillStrokeShape(shape);
        }}
        fill="#3a2f18"
        stroke="#5a4620"
        strokeWidth={1}
      />
      <Shape
        sceneFunc={(ctx, shape) => {
          ctx.beginPath();
          ctx.moveTo(right, baseY);
          ctx.lineTo(right, topY);
          ctx.lineTo(right + 20, topY + 10);
          ctx.lineTo(right + 40, baseY);
          ctx.lineTo(CANVAS_WIDTH, baseY);
          ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
          ctx.lineTo(0, CANVAS_HEIGHT);
          ctx.lineTo(0, baseY);
          ctx.closePath();
          ctx.fillStrokeShape(shape);
        }}
        fill="#1f2a18"
        opacity={0.6}
      />
      <Rect
        x={left}
        y={topY}
        width={width}
        height={wallHeightPx}
        fillLinearGradient={{
          start: { x: left, y: topY },
          end: { x: right, y: topY },
          colorStops: {
            0: wallHpPercent > 0.5 ? '#a07d3a' : '#7a5a2a',
            0.5: damageColor,
            1: wallHpPercent > 0.5 ? '#8a6a2f' : '#5a4020',
          },
        }}
        stroke="#654d22"
        strokeWidth={2}
      />
      {cracks}
      {Array.from({ length: Math.floor(wallHeightPx / 22) }).map((_, row) =>
        Array.from({ length: Math.floor(width / 28) }).map((_, col) => (
          <Rect
            key={`brick-${row}-${col}`}
            x={left + 2 + col * 28 + (row % 2 ? 14 : 0)}
            y={topY + 6 + row * 22}
            width={24}
            height={16}
            fill="transparent"
            stroke="#8a6a2f"
            strokeWidth={0.6}
            opacity={0.45}
          />
        ))
      )}
      {merlons}
      <Line
        points={[left + width / 2, 0, left + width / 2, topY - 40]}
        stroke="#3a2f18"
        strokeWidth={3}
      />
      <Shape
        sceneFunc={(ctx, shape) => {
          const fx = left + width / 2 + 3;
          const fy = topY - 40;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + 50, fy + 8);
          ctx.lineTo(fx + 40, fy + 20);
          ctx.lineTo(fx + 55, fy + 32);
          ctx.lineTo(fx, fy + 25);
          ctx.closePath();
          ctx.fillStrokeShape(shape);
        }}
        fill="#8b2500"
        stroke="#6b1c00"
        strokeWidth={1}
      />

      {wallHpPercent < 1 && (
        <Group x={left + width / 2 - 60} y={topY - 45}>
          <Rect x={0} y={0} width={120} height={14} fill="#1a1a1a" opacity={0.8} cornerRadius={3} />
          <Rect x={2} y={2} width={116} height={10} fill="#333333" cornerRadius={2} />
          <Rect
            x={2}
            y={2}
            width={116 * wallHpPercent}
            height={10}
            fillLinearGradient={{
              start: { x: 0, y: 0 },
              end: { x: 116, y: 0 },
              colorStops: {
                0: wallHpPercent > 0.5 ? '#4ade80' : wallHpPercent > 0.25 ? '#fbbf24' : '#ef4444',
                1: wallHpPercent > 0.5 ? '#22c55e' : wallHpPercent > 0.25 ? '#f59e0b' : '#dc2626',
              },
            }}
            cornerRadius={2}
          />
          <Text
            x={0}
            y={1}
            text={`${Math.round(wallHpPercent * 100)}%`}
            fontSize={9}
            fill="white"
            width={120}
            align="center"
            fontStyle="bold"
          />
        </Group>
      )}
    </Layer>
  );
};

export default WallLayer;
