import React from 'react';
import { Layer, RegularPolygon, Group, Circle, Wedge, Text } from 'react-konva';
import Konva from 'konva';
import { Weapon, WEAPON_CONFIGS } from '@/types';
import { getWallBounds, weaponPixelPos } from '@/utils/geometry';

interface Props {
  weapons: Weapon[];
  wallHeight: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDragEnd: (id: string, xPct: number, yPct: number) => void;
  readOnly?: boolean;
}

const WeaponShape: React.FC<{
  weapon: Weapon;
  px: number;
  py: number;
  selected: boolean;
  onSelect: () => void;
  onDragEnd: (xPct: number, yPct: number) => void;
  bounds: ReturnType<typeof getWallBounds>;
  readOnly?: boolean;
}> = ({ weapon, px, py, selected, onSelect, onDragEnd, bounds, readOnly }) => {
  const cfg = WEAPON_CONFIGS[weapon.type];
  const wallWidth = bounds.right - bounds.left;
  const wallHeightPx = bounds.bottom - bounds.top;

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    const node = e.target;
    const nx = Math.max(bounds.left, Math.min(bounds.right, node.x()));
    const ny = Math.max(bounds.top - 8, Math.min(bounds.top + wallHeightPx * 0.3, node.y()));
    onDragEnd(((nx - bounds.left) / wallWidth) * 100, 100 - ((ny - bounds.top) / wallHeightPx) * 100);
  };

  const shapesByType = () => {
    if (weapon.type === 'crossbow') {
      return (
        <>
          <RegularPolygon sides={3} radius={14} fill={cfg.color} stroke="#1a2e1a" strokeWidth={2} rotation={180} />
          <Circle radius={5} fill="#c9a96e" />
        </>
      );
    }
    if (weapon.type === 'jiche') {
      return (
        <>
          <RegularPolygon sides={4} radius={13} fill={cfg.color} stroke="#1a2e1a" strokeWidth={2} rotation={45} />
          <Circle radius={4} fill="#c9a96e" />
        </>
      );
    }
    return (
      <>
        <RegularPolygon sides={6} radius={14} fill={cfg.color} stroke="#1a2e1a" strokeWidth={2} />
        <Circle radius={4} fill="#ffe08a" />
      </>
    );
  };

  return (
    <Group
      x={px}
      y={py}
      draggable={!readOnly}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={handleDragEnd}
    >
      <Wedge
        x={0}
        y={0}
        radius={weapon.range}
        angle={weapon.spread}
        rotation={weapon.angle - weapon.spread / 2 + 90}
        fill={cfg.color}
        opacity={selected ? 0.12 : 0.06}
        listening={false}
      />
      {shapesByType()}
      {selected && <Circle radius={20} stroke="#ffcc00" strokeWidth={2} dash={[4, 3]} listening={false} opacity={0.9} />}
      {selected && (
        <Text
          text={cfg.label}
          x={-18}
          y={-32}
          fontSize={11}
          fill="#ffe08a"
          fontStyle="bold"
          listening={false}
        />
      )}
    </Group>
  );
};

const WeaponLayer: React.FC<Props> = ({ weapons, wallHeight, selectedId, onSelect, onDragEnd, readOnly }) => {
  const wallHeightRatio = wallHeight / 100;
  const bounds = getWallBounds(wallHeightRatio);

  return (
    <Layer>
      {weapons.map((w) => {
        const pos = weaponPixelPos(w, bounds);
        return (
          <WeaponShape
            key={w.id}
            weapon={w}
            px={pos.x}
            py={pos.y}
            selected={selectedId === w.id}
            onSelect={() => onSelect(w.id)}
            onDragEnd={(xPct, yPct) => onDragEnd(w.id, xPct, yPct)}
            bounds={bounds}
            readOnly={readOnly}
          />
        );
      })}
    </Layer>
  );
};

export default WeaponLayer;
