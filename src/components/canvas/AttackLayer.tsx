import React from 'react';
import { Layer, Rect, Line, Shape, Text, Group, Circle, RegularPolygon } from 'react-konva';
import { AttackUnit, ATTACK_CONFIGS, CANVAS_HEIGHT, CANVAS_WIDTH } from '@/types';
import { getWallBounds } from '@/utils/geometry';

interface Props {
  attacks: AttackUnit[];
  wallHeight: number;
}

const AttackLayer: React.FC<Props> = ({ attacks, wallHeight }) => {
  const wallHeightRatio = wallHeight / 100;
  const bounds = getWallBounds(wallHeightRatio);
  const wallHeightPx = bounds.bottom - bounds.top;

  const getUnitX = () => bounds.right + 30;
  const getUnitY = (position: number) => bounds.bottom - (position / 100) * wallHeightPx;

  return (
    <Layer listening={false}>
      <Rect
        x={bounds.right}
        y={0}
        width={CANVAS_WIDTH - bounds.right}
        height={CANVAS_HEIGHT}
        fill="#142414"
        opacity={0.5}
      />
      <Line
        points={[bounds.right, 0, bounds.right, CANVAS_HEIGHT]}
        stroke="#2a3f2a"
        strokeWidth={1}
        dash={[4, 4]}
      />
      <Text x={bounds.right + 8} y={8} text="城外" fontSize={10} fill="#5a7a5a" fontStyle="italic" />

      {attacks.map((a) => {
        const cfg = ATTACK_CONFIGS[a.type];
        const unitX = getUnitX();
        const unitY = getUnitY(a.position);

        if (a.type === 'ladder') {
          const ladderLen = a.height * wallHeightPx * 0.9;
          const angle = -65;
          const rad = (angle * Math.PI) / 180;
          const cosA = Math.cos(rad);
          const sinA = Math.sin(rad);
          const bottomY = bounds.bottom - 5;
          return (
            <Group key={a.id}>
              <Line
                points={[
                  unitX - 6, bottomY,
                  unitX - 6 + cosA * ladderLen, bottomY + sinA * ladderLen,
                ]}
                stroke={cfg.color}
                strokeWidth={3}
              />
              <Line
                points={[
                  unitX + 6, bottomY,
                  unitX + 6 + cosA * ladderLen, bottomY + sinA * ladderLen,
                ]}
                stroke={cfg.color}
                strokeWidth={3}
              />
              {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
                <Line
                  key={i}
                  points={[
                    unitX - 6 + cosA * ladderLen * t, bottomY + sinA * ladderLen * t,
                    unitX + 6 + cosA * ladderLen * t, bottomY + sinA * ladderLen * t,
                  ]}
                  stroke={cfg.color}
                  strokeWidth={1.5}
                />
              ))}
              <Circle x={unitX} y={bottomY + sinA * ladderLen * 0.5} radius={4} fill="#c0392b" />
              <Text text={`云梯 HP:${a.hp}`} x={unitX + 18} y={unitY - 6} fontSize={10} fill="#e2cd8e" />
            </Group>
          );
        }

        if (a.type === 'battering_ram') {
          return (
            <Group key={a.id}>
              <Rect x={unitX - 8} y={unitY - 18} width={50} height={36} fill={cfg.color} stroke="#2a1808" strokeWidth={1.5} cornerRadius={3} />
              <Rect x={unitX - 12} y={unitY - 10} width={60} height={6} fill="#4a3520" />
              <Rect x={unitX - 4} y={unitY + 14} width={8} height={6} fill="#2a1808" />
              <Rect x={unitX + 28} y={unitY + 14} width={8} height={6} fill="#2a1808" />
              <Line
                points={[unitX - 30, unitY, unitX - 8, unitY]}
                stroke="#c9a96e"
                strokeWidth={2}
              />
              <RegularPolygon
                sides={3}
                x={unitX - 34}
                y={unitY}
                radius={6}
                fill="#8b2500"
                rotation={-90}
              />
              <Text text={`冲车 HP:${a.hp}`} x={unitX + 55} y={unitY - 4} fontSize={10} fill="#e2cd8e" />
            </Group>
          );
        }

        const moundHeight = a.height * wallHeightPx * 0.7;
        return (
          <Group key={a.id}>
            <Shape
              sceneFunc={(ctx, shape) => {
                ctx.beginPath();
                ctx.moveTo(unitX - 10, bounds.bottom - 5);
                ctx.lineTo(unitX - 35, unitY + moundHeight / 2);
                ctx.lineTo(unitX - 20, unitY - moundHeight / 2);
                ctx.lineTo(unitX + 10, unitY - moundHeight / 2);
                ctx.lineTo(unitX + 25, unitY + moundHeight / 2);
                ctx.lineTo(unitX + 10, bounds.bottom - 5);
                ctx.closePath();
                ctx.fillStrokeShape(shape);
              }}
              fill={cfg.color}
              stroke="#4a3520"
              strokeWidth={1.5}
            />
            <Shape
              sceneFunc={(ctx, shape) => {
                ctx.beginPath();
                ctx.moveTo(unitX - 8, bounds.bottom - 10);
                ctx.lineTo(unitX - 28, unitY + moundHeight / 2 - 4);
                ctx.lineTo(unitX - 16, unitY - moundHeight / 2 + 6);
                ctx.lineTo(unitX + 6, unitY - moundHeight / 2 + 6);
                ctx.lineTo(unitX + 18, unitY + moundHeight / 2 - 4);
                ctx.lineTo(unitX + 8, bounds.bottom - 10);
                ctx.closePath();
                ctx.fillStrokeShape(shape);
              }}
              fill="#9a7a4a"
              opacity={0.6}
            />
            <Text text={`土山 HP:${a.hp}`} x={unitX + 35} y={unitY - 4} fontSize={10} fill="#e2cd8e" />
          </Group>
        );
      })}
    </Layer>
  );
};

export default AttackLayer;
