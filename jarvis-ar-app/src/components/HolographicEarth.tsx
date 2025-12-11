import React, { useEffect, useRef } from 'react';

interface HolographicEarthProps {
  rotationY: number;
  onRotationChange: (rotation: number) => void;
}

const HolographicEarth: React.FC<HolographicEarthProps> = ({ rotationY, onRotationChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const rotationRef = useRef<number>(rotationY);

  useEffect(() => {
    rotationRef.current = rotationY;
  }, [rotationY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = 400;
    canvas.height = 400;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 120;

    const render = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Save context for transformation
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(rotationRef.current);

      // Draw Earth sphere with glow effect
      const gradient = ctx.createRadialGradient(
        0, 0, 0,
        0, 0, radius
      );
      gradient.addColorStop(0, 'rgba(0, 255, 255, 0.8)'); // Cyan glow at center
      gradient.addColorStop(0.7, 'rgba(0, 200, 200, 0.5)'); // Less glow at edges
      gradient.addColorStop(1, 'rgba(0, 150, 150, 0)'); // No glow at edge

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      // Draw continents (simplified)
      ctx.strokeStyle = '#00FFFF';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#00FFFF';
      ctx.shadowBlur = 10;

      // Draw simple continent shapes
      // North America
      ctx.beginPath();
      ctx.ellipse(-60, -30, 30, 40, 0, 0, Math.PI * 2);
      ctx.stroke();

      // South America
      ctx.beginPath();
      ctx.ellipse(-70, 40, 15, 40, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Europe/Africa
      ctx.beginPath();
      ctx.ellipse(30, 10, 35, 60, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Asia
      ctx.beginPath();
      ctx.ellipse(50, -20, 50, 40, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Australia
      ctx.beginPath();
      ctx.ellipse(70, 50, 20, 15, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Draw wireframe sphere
      ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.shadowBlur = 5;

      // Draw latitude lines
      for (let lat = -80; lat <= 80; lat += 20) {
        const latRadius = radius * Math.cos((lat * Math.PI) / 180);
        ctx.beginPath();
        ctx.ellipse(0, radius * Math.sin((lat * Math.PI) / 180), latRadius, latRadius * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw longitude lines
      for (let lon = 0; lon < 360; lon += 30) {
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          radius * Math.cos((lon * Math.PI) / 180),
          radius,
          (lon * Math.PI) / 180,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      // Draw ring around Earth
      ctx.beginPath();
      ctx.ellipse(0, 40, radius * 1.5, radius * 0.3, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 255, 255, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Restore context
      ctx.restore();

      // Continue animation loop
      requestRef.current = requestAnimationFrame(render);
    };

    requestRef.current = requestAnimationFrame(render);

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  // Handle rotation based on gesture
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // This would be handled by the parent component based on hand gestures
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div style={{ position: 'absolute', left: '10%', top: '50%', transform: 'translateY(-50%)', zIndex: 3 }}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />
      <div style={{ 
        position: 'absolute', 
        top: '50%', 
        left: '50%', 
        transform: 'translate(-50%, -50%)',
        color: '#00FFFF',
        fontSize: '12px',
        textAlign: 'center',
        width: '100%',
        textShadow: '0 0 5px #00FFFF'
      }}>
        全息地球
      </div>
    </div>
  );
};

export default HolographicEarth;