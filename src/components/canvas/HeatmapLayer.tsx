import React, { useRef, useEffect } from 'react';
import { Layer, Shape } from 'react-konva';
import { Weapon, CANVAS_WIDTH, CANVAS_HEIGHT } from '@/types';
import { HeatmapResult } from '@/utils/heatmap';
import Konva from 'konva';

interface Props {
  weapons: Weapon[];
  wallHeight: number;
  heatmap: HeatmapResult;
}

const HeatmapLayer: React.FC<Props> = ({ heatmap }) => {
  const shapeRef = useRef<Konva.Shape>(null);

  useEffect(() => {
    if (shapeRef.current) {
      shapeRef.current.getLayer()?.batchDraw();
    }
  }, [heatmap.imageUrl]);

  const drawFunc = (ctx: Konva.Context, shape: Konva.Shape) => {
    const canvas = heatmap.canvasSource;
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.drawImage(canvas, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }
  };

  return (
    <Layer listening={false}>
      <Shape ref={shapeRef} sceneFunc={drawFunc} />
    </Layer>
  );
};

export default HeatmapLayer;
