import React, { useRef, useEffect, useMemo, useCallback } from 'react';
import { Layer, Shape } from 'react-konva';
import { CANVAS_WIDTH, CANVAS_HEIGHT, HEATMAP_GRID_SIZE } from '@/types';
import Konva from 'konva';

interface Props {
  heatmapData: Float32Array | null;
  opacity?: number;
}

const DynamicHeatmapLayer: React.FC<Props> = ({ heatmapData, opacity = 0.6 }) => {
  const shapeRef = useRef<Konva.Shape>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const gridCols = Math.ceil(CANVAS_WIDTH / HEATMAP_GRID_SIZE);
  const gridRows = Math.ceil(CANVAS_HEIGHT / HEATMAP_GRID_SIZE);

  const colorStops = useMemo(() => [
    { value: 0, r: 255, g: 255, b: 100, a: 0 },
    { value: 0.15, r: 255, g: 220, b: 50, a: 0.15 },
    { value: 0.3, r: 255, g: 180, b: 0, a: 0.3 },
    { value: 0.5, r: 255, g: 120, b: 0, a: 0.5 },
    { value: 0.7, r: 255, g: 60, b: 0, a: 0.7 },
    { value: 1.0, r: 200, g: 0, b: 0, a: 0.85 },
  ], []);

  const getColor = useCallback((value: number) => {
    const normalized = Math.min(1, Math.max(0, value));
    for (let i = 1; i < colorStops.length; i++) {
      if (normalized <= colorStops[i].value) {
        const prev = colorStops[i - 1];
        const curr = colorStops[i];
        const range = curr.value - prev.value;
        const t = range === 0 ? 0 : (normalized - prev.value) / range;
        return {
          r: Math.round(prev.r + (curr.r - prev.r) * t),
          g: Math.round(prev.g + (curr.g - prev.g) * t),
          b: Math.round(prev.b + (curr.b - prev.b) * t),
          a: prev.a + (curr.a - prev.a) * t,
        };
      }
    }
    return colorStops[colorStops.length - 1];
  }, [colorStops]);

  useEffect(() => {
    if (!heatmapData || !shapeRef.current) return;

    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = document.createElement('canvas');
      offscreenCanvasRef.current.width = CANVAS_WIDTH;
      offscreenCanvasRef.current.height = CANVAS_HEIGHT;
    }

    const canvas = offscreenCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    let maxValue = 0;
    for (let i = 0; i < heatmapData.length; i++) {
      if (heatmapData[i] > maxValue) maxValue = heatmapData[i];
    }

    if (maxValue === 0) {
      shapeRef.current.getLayer()?.batchDraw();
      return;
    }

    for (let gy = 0; gy < gridRows; gy++) {
      for (let gx = 0; gx < gridCols; gx++) {
        const idx = gy * gridCols + gx;
        const value = heatmapData[idx] / maxValue;

        if (value <= 0.01) continue;

        const color = getColor(value);
        const x = gx * HEATMAP_GRID_SIZE;
        const y = gy * HEATMAP_GRID_SIZE;

        const gradient = ctx.createRadialGradient(
          x + HEATMAP_GRID_SIZE / 2,
          y + HEATMAP_GRID_SIZE / 2,
          0,
          x + HEATMAP_GRID_SIZE / 2,
          y + HEATMAP_GRID_SIZE / 2,
          HEATMAP_GRID_SIZE
        );
        gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`);
        gradient.addColorStop(1, `rgba(${color.r}, ${color.g}, ${color.b}, 0)`);

        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, HEATMAP_GRID_SIZE, HEATMAP_GRID_SIZE);
      }
    }

    shapeRef.current.getLayer()?.batchDraw();
  }, [heatmapData, gridCols, gridRows, getColor]);

  const drawFunc = (ctx: Konva.Context, shape: Konva.Shape) => {
    const canvas = offscreenCanvasRef.current;
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      ctx.save();
      ctx.globalAlpha = opacity;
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

export default DynamicHeatmapLayer;
