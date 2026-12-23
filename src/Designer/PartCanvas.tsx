import React, { useRef, useEffect } from 'react';
import { Part } from '../types';
import { drawPartOnCanvas } from './drawing';

interface PartCanvasProps {
  part: Part;
  className?: string;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
}

export const PartCanvas: React.FC<PartCanvasProps> = ({ part, className, draggable, onDragStart, onDragEnd }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      drawPartOnCanvas(canvasRef.current, part);
    }
  }, [part]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    />
  );
};
