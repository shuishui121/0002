import React from 'react';
import { Layer, Rect, Line, Shape } from 'react-konva';
import { CANVAS_WIDTH, CANVAS_HEIGHT, WALL_LEFT_RATIO, WALL_RIGHT_RATIO } from '@/types';

interface Props {
  wallHeight: number;
}

const WallLayer: React.FC<Props> = ({ wallHeight }) => {
  const wallHeightPx = (wallHeight / 100) * (CANVAS_HEIGHT - 120);
  const baseY = CANVAS_HEIGHT - 30;
  const topY = baseY - wallHeightPx;
  const left = CANVAS_WIDTH * WALL_LEFT_RATIO;
  const right = CANVAS_WIDTH * WALL_RIGHT_RATIO;
  const width = right - left;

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
          fill="#b0893f"
          stroke="#654d22"
          strokeWidth={1}
        />
      );
    }
    x += merlonWidth;
    if (i % 2 === 0) x -= gap;
    i++;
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
            0: '#a07d3a',
            0.5: '#c9a96e',
            1: '#8a6a2f',
          },
        }}
        stroke="#654d22"
        strokeWidth={2}
      />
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
    </Layer>
  );
};

export default WallLayer;
