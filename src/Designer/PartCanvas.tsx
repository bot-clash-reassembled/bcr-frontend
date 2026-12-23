import React, { useRef, useEffect } from 'react';
import { Part } from '../types';
import { drawPartOnCanvas, drawShieldOverlayOnCanvas } from './drawing';

interface PartCanvasProps {
  part: Part;
  className?: string;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
  animateShieldOverlay?: boolean;
}

export const PartCanvas: React.FC<PartCanvasProps> = ({ part, className, draggable, onDragStart, onDragEnd, animateShieldOverlay = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shieldCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      drawPartOnCanvas(canvasRef.current, part);
    }
  }, [part]);

  useEffect(() => {
    if (animateShieldOverlay && shieldCanvasRef.current) {
      drawShieldOverlayOnCanvas(shieldCanvasRef.current, part);
    }
  }, [part, animateShieldOverlay]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className={className}
        draggable={draggable}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      />
      {animateShieldOverlay && (
        <canvas
          ref={shieldCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10 animate-shield-pop"
        />
      )}
    </>
  );
};
