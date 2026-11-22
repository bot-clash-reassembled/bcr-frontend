import React, { useRef, useEffect } from 'react';

interface SpaceshipCanvasProps {
  color?: string;
  width?: number;
  height?: number;
  className?: string;
  direction?: 1 | -1;
}

export const SpaceshipCanvas: React.FC<SpaceshipCanvasProps> = ({ 
  color = 'red', 
  width = 120, 
  height = 60,
  className,
  direction = 1
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    
    ctx.save();
    ctx.translate(width / 2, height / 2);
    if (direction === -1) {
      ctx.scale(-1, 1);
    }

    ctx.fillStyle = color;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;

    // Body
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.quadraticCurveTo(10, -15, -20, -15);
    ctx.lineTo(-25, -15);
    ctx.lineTo(-25, 15);
    ctx.lineTo(-20, 15);
    ctx.quadraticCurveTo(10, 15, 30, 0);
    ctx.fill();
    ctx.stroke();

    // Top wing
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-10, -15);
    ctx.lineTo(-25, -25);
    ctx.lineTo(-25, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bottom wing
    ctx.beginPath();
    ctx.moveTo(-10, 15);
    ctx.lineTo(-25, 25);
    ctx.lineTo(-25, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit
    ctx.fillStyle = 'rgba(173, 216, 230, 0.8)';
    ctx.beginPath();
    ctx.arc(5, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Engine/Exhaust area
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(-30, -8, 5, 16);

    ctx.restore();
  }, [color, width, height, direction]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
    />
  );
};
