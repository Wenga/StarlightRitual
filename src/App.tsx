import React, { useEffect, useRef, useState, useMemo } from 'react';
import Webcam from 'react-webcam';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, RotateCcw } from 'lucide-react';
import { useHandTracking } from './hooks/useHandTracking';
import { ZI_WEI_STARS } from './constants';

// Particle class to manage individual star points within a constellation
class Particle {
  currentX: number;
  currentY: number;
  relX: number; // Relative X to constellation center
  relY: number; // Relative Y to constellation center
  size: number;
  color: string = '#F4EAE2';
  isBright: boolean;
  flareSize: number;

  constructor(x: number, y: number, relX: number, relY: number, size: number = 2) {
    this.currentX = x;
    this.currentY = y;
    this.relX = relX;
    this.relY = relY;
    this.size = size;
    this.isBright = Math.random() > 0.6;
    this.flareSize = 4 + Math.random() * 8;
  }

  update(worldX: number, worldY: number, cameraX: number, cameraY: number, isFist: boolean, targetPos: {x: number, y: number} | null, targetNineOffset: {x: number, y: number} | null) {
    let tx, ty;
    if (isFist && targetPos && targetNineOffset) {
      tx = targetPos.x + targetNineOffset.x;
      ty = targetPos.y + targetNineOffset.y;
    } else {
      tx = worldX + this.relX + cameraX;
      ty = worldY + this.relY + cameraY;
    }

    // Smooth interpolation to target
    const easing = isFist && targetPos && targetNineOffset ? 0.15 : 0.1;
    this.currentX += (tx - this.currentX) * easing;
    this.currentY += (ty - this.currentY) * easing;
  }

  draw(ctx: CanvasRenderingContext2D) {
    // Glow effect
    ctx.shadowBlur = this.isBright ? 15 : 5;
    ctx.shadowColor = this.color;

    // Main star body
    ctx.beginPath();
    ctx.arc(this.currentX, this.currentY, this.size, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    // Lens flare for bright stars
    if (this.isBright) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 0.5;
      
      ctx.beginPath();
      ctx.moveTo(this.currentX - this.flareSize, this.currentY);
      ctx.lineTo(this.currentX + this.flareSize, this.currentY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(this.currentX, this.currentY - this.flareSize);
      ctx.lineTo(this.currentX, this.currentY + this.flareSize);
      ctx.stroke();
    }
    
    ctx.shadowBlur = 0;
  }
}

// Static background stars
class StaticStar {
  wx: number;
  wy: number;
  size: number;
  opacity: number;
  currentX: number = 0;
  currentY: number = 0;

  constructor(width: number, height: number) {
    // Distribute stars in a much larger world to match camera bounds (5x screen size)
    this.wx = (Math.random() - 0.5) * width * 6;
    this.wy = (Math.random() - 0.5) * height * 6;
    this.size = 0.3 + Math.random() * 1.2;
    this.opacity = 0.1 + Math.random() * 0.5;
    this.currentX = this.wx;
    this.currentY = this.wy;
  }

  update(cameraX: number, cameraY: number, isFist: boolean, targetPos: {x: number, y: number} | null, targetNineOffset: {x: number, y: number} | null, screenWidth: number, screenHeight: number) {
    let tx, ty;
    if (isFist && targetPos && targetNineOffset) {
      tx = targetPos.x + targetNineOffset.x;
      ty = targetPos.y + targetNineOffset.y;
    } else {
      tx = this.wx + cameraX + screenWidth / 2;
      ty = this.wy + cameraY + screenHeight / 2;
    }
    const easing = isFist && targetPos && targetNineOffset ? 0.14 : 0.1;
    this.currentX += (tx - this.currentX) * easing;
    this.currentY += (ty - this.currentY) * easing;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
    ctx.beginPath();
    ctx.arc(this.currentX, this.currentY, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

class ConstellationInstance {
  wx: number; // World X
  wy: number; // World Y
  vx: number;
  vy: number;
  particles: Particle[];
  connections: [number, number][];
  width: number;
  height: number;
  scale: number;

  constructor(data: any, width: number, height: number) {
    this.width = width;
    this.height = height;
    // Distribute constellations in a much larger world (5x screen size)
    this.wx = (Math.random() - 0.5) * width * 6;
    this.wy = (Math.random() - 0.5) * height * 6;
    this.vx = (Math.random() - 0.5) * 0.4; // Slower floating
    this.vy = (Math.random() - 0.5) * 0.4;
    this.scale = 0.6 + Math.random() * 0.6;
    this.connections = data.connections;
    
    // Center the constellation points around (0,0)
    const avgX = data.points.reduce((acc: number, p: any) => acc + p.x, 0) / data.points.length;
    const avgY = data.points.reduce((acc: number, p: any) => acc + p.y, 0) / data.points.length;

    this.particles = data.points.map((p: any) => 
      new Particle(
        this.wx + (p.x - avgX) * this.scale, 
        this.wy + (p.y - avgY) * this.scale,
        (p.x - avgX) * this.scale, 
        (p.y - avgY) * this.scale, 
        p.size || 1.5
      )
    );
  }

  update(cameraX: number, cameraY: number, isFist: boolean, targetPos: {x: number, y: number} | null, digitNineOffsets: {x: number, y: number}[], globalStartIdx: number, screenWidth: number, screenHeight: number) {
    // Natural floating in world space
    if (!isFist || !targetPos) {
      this.wx += this.vx;
      this.wy += this.vy;
    }

    this.particles.forEach((p, i) => {
      const targetNineOffset = (isFist && targetPos) ? digitNineOffsets[(globalStartIdx + i) % digitNineOffsets.length] : null;
      p.update(this.wx, this.wy, cameraX + screenWidth / 2, cameraY + screenHeight / 2, isFist, targetPos, targetNineOffset);
    });
  }

  draw(ctx: CanvasRenderingContext2D, isFist: boolean, isGathering: boolean) {
    if (!isGathering) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 0.5;
      this.connections.forEach(([i, j]) => {
        const p1 = this.particles[i];
        const p2 = this.particles[j];
        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1.currentX, p1.currentY);
          ctx.lineTo(p2.currentX, p2.currentY);
          ctx.stroke();
        }
      });
    }
    this.particles.forEach(p => p.draw(ctx));
  }
}

// Purple Particle class for the special focusable stars
class PurpleParticle {
  baseX: number;
  baseY: number;
  currentX: number = 0;
  currentY: number = 0;
  driftX: number = 0;
  driftY: number = 0;
  time: number = Math.random() * 100;
  size: number = 5;
  isFocused: boolean = false;
  hasBeenFound: boolean = false;
  pulse: number = 0;
  shapeType: string;

  constructor(baseX: number, baseY: number, shapeType: string = '9') {
    this.baseX = baseX;
    this.baseY = baseY;
    this.shapeType = shapeType;
  }

  update(cameraX: number, cameraY: number, screenWidth: number, screenHeight: number) {
    if (!this.hasBeenFound) {
      this.time += 0.02;
      this.driftX = Math.sin(this.time) * 50;
      this.driftY = Math.cos(this.time * 0.8) * 50;
    }
    
    // Position relative to screen center + world offset + camera
    this.currentX = screenWidth / 2 + this.baseX + this.driftX + cameraX;
    this.currentY = screenHeight / 2 + this.baseY + this.driftY + cameraY;

    // Check if focused (near screen center)
    const centerX = screenWidth / 2;
    const centerY = screenHeight / 2;
    const dist = Math.sqrt(Math.pow(this.currentX - centerX, 2) + Math.pow(this.currentY - centerY, 2));
    
    this.isFocused = dist < 100; 
    
    if (this.isFocused) {
      this.hasBeenFound = true;
      // Breathing rhythm (only when focused)
      this.pulse = (Math.sin(Date.now() * 0.004) + 1) * 0.5;
    } else {
      this.pulse = 0;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const x = this.currentX;
    const y = this.currentY;
    const s = this.size * (this.isFocused ? 1.2 + this.pulse * 0.3 : 1);
    
    ctx.save();
    
    // Set opacity: 0.7 default, flashes between 0.6 and 1.0 when focused
    ctx.globalAlpha = this.isFocused ? (0.7 + 0.3 * this.pulse) : 0.7;
    
    // 1. Large Atmospheric Purple Glow
    const outerGlow = ctx.createRadialGradient(x, y, 0, x, y, s * 10);
    outerGlow.addColorStop(0, 'rgba(168, 85, 247, 0.4)'); // Purple
    outerGlow.addColorStop(1, 'rgba(168, 85, 247, 0)'); 
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(x, y, s * 10, 0, Math.PI * 2);
    ctx.fill();

    // 2. Halos (Concentric arcs/circles like in the image)
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.2)';
    
    // Inner halo
    ctx.beginPath();
    ctx.arc(x, y, s * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    
    // Outer broken halo/arc
    ctx.beginPath();
    ctx.arc(x, y, s * 4.5, Math.PI * 0.2, Math.PI * 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, s * 4.8, Math.PI * 1.4, Math.PI * 1.8);
    ctx.stroke();

    // 3. Horizontal Lens Flare Line
    const flareLen = s * 30;
    const horizontalGrad = ctx.createLinearGradient(x - flareLen, y, x + flareLen, y);
    horizontalGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    horizontalGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.4)');
    horizontalGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.8)');
    horizontalGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.4)');
    horizontalGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    ctx.fillStyle = horizontalGrad;
    ctx.fillRect(x - flareLen, y - 0.5, flareLen * 2, 1);

    // 4. Cross Rays (6 rays: 4 diagonal + 2 vertical)
    const rayAngles = [
      Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75, // Diagonal
      Math.PI * 0.5, Math.PI * 1.5 // Vertical (Up and Down)
    ];
    const rayLen = s * 15;
    
    rayAngles.forEach(angle => {
      const rayGrad = ctx.createLinearGradient(x, y, x + Math.cos(angle) * rayLen, y + Math.sin(angle) * rayLen);
      rayGrad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
      rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      
      ctx.strokeStyle = rayGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * rayLen, y + Math.sin(angle) * rayLen);
      ctx.stroke();
    });

    // 5. Bright White Core
    ctx.shadowBlur = 15 + this.pulse * 20;
    ctx.shadowColor = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x, y, s * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    
    ctx.restore();
  }

  drawIndicator(ctx: CanvasRenderingContext2D, screenWidth: number, screenHeight: number) {
    const padding = 40;
    const isOffScreen = this.currentX < 0 || this.currentX > screenWidth || this.currentY < 0 || this.currentY > screenHeight;

    if (isOffScreen) {
      // Clamp to screen edges with padding
      const edgeX = Math.max(padding, Math.min(screenWidth - padding, this.currentX));
      const edgeY = Math.max(padding, Math.min(screenHeight - padding, this.currentY));

      const color = '#E8C9B9'; // Same as UI accent
      const opacity = 0.3 + Math.sin(Date.now() * 0.005) * 0.2; // Pulsing opacity

      ctx.save();
      ctx.translate(edgeX, edgeY);
      
      // Draw a small glowing dot
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;
      ctx.globalAlpha = opacity;
      ctx.fill();

      // Draw a larger arrow pointing towards the star
      const angle = Math.atan2(this.currentY - edgeY, this.currentX - edgeX);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(8, -5);
      ctx.lineTo(8, 5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }
}

// Helper to generate offsets for the number "9" relative to a center
const generateDigitNineOffsets = (scale: number = 1) => {
  const offsets: {x: number, y: number}[] = [];
  const size = 300 * scale;

  // Circle part of 9
  for (let i = 0; i < 120; i++) {
    const angle = (i / 120) * Math.PI * 2;
    offsets.push({
      x: Math.cos(angle) * (size * 0.25),
      y: -(size * 0.2) + Math.sin(angle) * (size * 0.25)
    });
  }

  // Tail part of 9
  for (let i = 0; i < 80; i++) {
    offsets.push({
      x: (size * 0.25),
      y: -(size * 0.2) + (i / 80) * (size * 0.7)
    });
  }
  
  // Bottom curve of 9
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 0.8;
    offsets.push({
      x: (size * 0.25) - (i / 60) * (size * 0.5),
      y: (size * 0.5) + Math.sin(angle) * (size * 0.1)
    });
  }

  return offsets;
};

const generateDigitOneOffsets = (scale: number = 1) => {
  const offsets: {x: number, y: number}[] = [];
  const size = 300 * scale;

  // Vertical line for 1
  for (let i = 0; i < 200; i++) {
    offsets.push({
      x: 0,
      y: -(size * 0.4) + (i / 200) * (size * 0.8)
    });
  }
  
  // Small hook for 1
  for (let i = 0; i < 40; i++) {
    offsets.push({
      x: -(i / 40) * (size * 0.15),
      y: -(size * 0.4) + (i / 40) * (size * 0.1)
    });
  }

  return offsets;
};

const generateDigitZeroOffsets = (scale: number = 1) => {
  const offsets: {x: number, y: number}[] = [];
  const size = 300 * scale;

  // Oval for 0
  for (let i = 0; i < 240; i++) {
    const angle = (i / 240) * Math.PI * 2;
    offsets.push({
      x: Math.cos(angle) * (size * 0.25),
      y: Math.sin(angle) * (size * 0.4)
    });
  }

  return offsets;
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sensorCanvasRef = useRef<HTMLCanvasElement>(null);
  const webcamRef = useRef<Webcam>(null);
  const { gesture, gestureRef } = useHandTracking(webcamRef, sensorCanvasRef);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const instancesRef = useRef<ConstellationInstance[]>([]);
  const staticStarsRef = useRef<StaticStar[]>([]);
  const purpleParticlesRef = useRef<PurpleParticle[]>([]);
  const cameraRef = useRef({ x: 0, y: 0 });

  // Initialize constellations, static stars, and purple particles
  useEffect(() => {
    if (instancesRef.current.length === 0) {
      instancesRef.current = ZI_WEI_STARS.map(star => new ConstellationInstance(star, dimensions.width, dimensions.height));
      
      const stars: StaticStar[] = [];
      for (let i = 0; i < 1500; i++) {
        stars.push(new StaticStar(dimensions.width, dimensions.height));
      }
      staticStarsRef.current = stars;

      // Initialize 3 purple particles closer to the initial viewport for easier discovery
      purpleParticlesRef.current = [
        new PurpleParticle(dimensions.width * 0.7, dimensions.height * 0.5, '0'), // Near Bottom-Right
        new PurpleParticle(-dimensions.width * 0.6, dimensions.height * 0.6, '1'), // Near Bottom-Left
        new PurpleParticle(-dimensions.width * 0.1, -dimensions.height * 0.8, '9'), // Near Top-Left
      ];
    }
  }, []);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setDimensions({ width: w, height: h });
      instancesRef.current.forEach(inst => {
        inst.width = w;
        inst.height = h;
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const digitNineOffsets = useMemo(() => generateDigitNineOffsets(1), []);
  const digitOneOffsets = useMemo(() => generateDigitOneOffsets(1), []);
  const digitZeroOffsets = useMemo(() => generateDigitZeroOffsets(1), []);
  const [hasStarted, setHasStarted] = useState(false);
  const [launchCountdown, setLaunchCountdown] = useState(3);
  const palmHoldStartRef = useRef<number | null>(null);

  const [isAnyFocused, setIsAnyFocused] = useState(false);
  const isAnyFocusedRef = useRef(false);
  const [isPurpleStarVisible, setIsPurpleStarVisible] = useState(false);
  const isPurpleStarVisibleRef = useRef(false);
  const [hasGatheredCurrent, setHasGatheredCurrent] = useState(false);
  const hasGatheredCurrentRef = useRef(false);
  const lastFocusedStarRef = useRef<string | null>(null);

  useEffect(() => {
    if (hasStarted) {
      return;
    }

    if (!gesture.handDetected) {
      palmHoldStartRef.current = null;
      setLaunchCountdown(3);
      return;
    }

    if (palmHoldStartRef.current === null) {
      palmHoldStartRef.current = performance.now();
      setLaunchCountdown(3);
    }

    let animationFrameId = 0;

    const tick = () => {
      if (palmHoldStartRef.current === null) {
        return;
      }

      const elapsed = performance.now() - palmHoldStartRef.current;
      const remainingSeconds = Math.max(0, Math.ceil((3000 - elapsed) / 1000));

      setLaunchCountdown(remainingSeconds === 0 ? 1 : remainingSeconds);

      if (elapsed >= 3000) {
        setHasStarted(true);
        setLaunchCountdown(0);
        return;
      }

      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(animationFrameId);
  }, [gesture.handDetected, hasStarted]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particleCountOffset = 0;
    const particleOffsets = ZI_WEI_STARS.map(star => {
      const start = particleCountOffset;
      particleCountOffset += star.points.length;
      return start;
    });

    const render = () => {
      ctx.clearRect(0, 0, dimensions.width, dimensions.height);
      
      // Deep navy background
      ctx.fillStyle = '#02041a';
      ctx.fillRect(0, 0, dimensions.width, dimensions.height);

      // Camera logic - Edge-based continuous movement
      const edgeThreshold = 0.45; // Larger tracking zone so movement starts sooner
      let moveSpeed = 18; // Faster response to open-palm movement
      
      // Slow down if any star is focused
      if (isAnyFocusedRef.current) {
        moveSpeed *= 0.45;
      }
      
      if (hasStarted && !gestureRef.current.isFist) {
        // Horizontal movement
        if (gestureRef.current.handX < edgeThreshold) {
          // Hand on left edge -> Move camera right (reveal right) -> cameraX decreases
          const intensity = (edgeThreshold - gestureRef.current.handX) / edgeThreshold;
          cameraRef.current.x -= moveSpeed * intensity;
        } else if (gestureRef.current.handX > 1 - edgeThreshold) {
          // Hand on right edge -> Move camera left (reveal left) -> cameraX increases
          const intensity = (gestureRef.current.handX - (1 - edgeThreshold)) / edgeThreshold;
          cameraRef.current.x += moveSpeed * intensity;
        }
        
        // Vertical movement
        if (gestureRef.current.handY < edgeThreshold) {
          // Hand on top edge -> Move camera up (reveal top) -> cameraY increases
          const intensity = (edgeThreshold - gestureRef.current.handY) / edgeThreshold;
          cameraRef.current.y += moveSpeed * intensity;
        } else if (gestureRef.current.handY > 1 - edgeThreshold) {
          // Hand on bottom edge -> Move camera down (reveal bottom) -> cameraY decreases
          const intensity = (gestureRef.current.handY - (1 - edgeThreshold)) / edgeThreshold;
          cameraRef.current.y -= moveSpeed * intensity;
        }
      }

      // Bounds to prevent getting lost (world is 3x screen size)
      const limitX = dimensions.width * 2.5;
      const limitY = dimensions.height * 2.5;
      cameraRef.current.x = Math.max(-limitX, Math.min(limitX, cameraRef.current.x));
      cameraRef.current.y = Math.max(-limitY, Math.min(limitY, cameraRef.current.y));

      // Update purple particles
      let focusedParticle: PurpleParticle | null = null;
      let anyFocused = false;
      let anyVisible = false;
      purpleParticlesRef.current.forEach(p => {
        p.update(cameraRef.current.x, cameraRef.current.y, dimensions.width, dimensions.height);
        const isVisible =
          p.currentX >= 0 &&
          p.currentX <= dimensions.width &&
          p.currentY >= 0 &&
          p.currentY <= dimensions.height;
        if (isVisible) {
          anyVisible = true;
        }
        if (p.isFocused) {
          focusedParticle = p;
          anyFocused = true;
        }
      });

      // Reset gathering state if focus changes
      if (focusedParticle?.shapeType !== lastFocusedStarRef.current) {
        lastFocusedStarRef.current = focusedParticle?.shapeType || null;
        hasGatheredCurrentRef.current = false;
        setHasGatheredCurrent(false);
      }

      if (anyFocused !== isAnyFocusedRef.current) {
        isAnyFocusedRef.current = anyFocused;
        setIsAnyFocused(anyFocused);
      }

      if (anyVisible !== isPurpleStarVisibleRef.current) {
        isPurpleStarVisibleRef.current = anyVisible;
        setIsPurpleStarVisible(anyVisible);
      }

      const isGathering = hasStarted && gestureRef.current.isFist && focusedParticle !== null;
      
      // If we are gathering, mark it as gathered
      if (isGathering && !hasGatheredCurrentRef.current) {
        hasGatheredCurrentRef.current = true;
        setHasGatheredCurrent(true);
      }

      const targetPos = isGathering ? { x: focusedParticle!.currentX, y: focusedParticle!.currentY } : null;
      
      let currentOffsets = digitNineOffsets;
      if (focusedParticle) {
        if (focusedParticle.shapeType === '1') currentOffsets = digitOneOffsets;
        else if (focusedParticle.shapeType === '0') currentOffsets = digitZeroOffsets;
      }

      // Update and draw static stars
      staticStarsRef.current.forEach((star, i) => {
        const targetNineOffset = isGathering ? currentOffsets[i % currentOffsets.length] : null;
        star.update(cameraRef.current.x, cameraRef.current.y, gestureRef.current.isFist, targetPos, targetNineOffset, dimensions.width, dimensions.height);
        star.draw(ctx);
      });

      // Update and draw constellations
      instancesRef.current.forEach((inst, i) => {
        inst.update(cameraRef.current.x, cameraRef.current.y, gestureRef.current.isFist, targetPos, currentOffsets, particleOffsets[i], dimensions.width, dimensions.height);
        inst.draw(ctx, gestureRef.current.isFist, isGathering);
      });

      // Draw purple particles last so they are on top
      purpleParticlesRef.current.forEach(p => {
        p.draw(ctx);
        p.drawIndicator(ctx, dimensions.width, dimensions.height);
      });

      animationFrameId = requestAnimationFrame(render);
    };
    
    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [dimensions, digitNineOffsets, digitOneOffsets, digitZeroOffsets, hasStarted]);

  return (
    <div className="relative w-full h-screen bg-[#02041a] overflow-hidden font-sans text-[#F4EAE2]">
      <canvas 
        ref={canvasRef} 
        width={dimensions.width} 
        height={dimensions.height}
        className="absolute inset-0 z-0"
      />

      {/* UI Overlay removed */}

      {/* Instructions removed */}

      <AnimatePresence>
        {!hasStarted && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-[radial-gradient(circle_at_top,rgba(44,56,116,0.2),transparent_35%),linear-gradient(180deg,rgba(2,4,26,0.94),rgba(2,4,26,0.98))] px-6"
          >
            <div className="w-full max-w-xl rounded-[2rem] border border-white/10 bg-white/5 px-6 pt-6 pb-52 shadow-[0_25px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:px-8 sm:pt-8 sm:pb-60">
              <p className="whitespace-pre-line text-center text-sm leading-7 text-[#F4EAE2]/88 sm:text-base sm:leading-8">
                {'Some dates are written in the stars.\n\nFind the three hidden stars.\nEach reveals a number.\n\nPut them in the order that matters most,\nand the answer will find you.\n\nOpen your palm to the sky.\nHold it still for 3 seconds...\nthen begin finding the stars.'}
              </p>

              <div className="mt-8 flex flex-col items-center gap-4">
                <p className="text-center text-[0.68rem] uppercase tracking-[0.35em] text-[#E8C9B9]/80">
                  {gesture.handDetected
                    ? `Hold steady... ${launchCountdown}`
                    : 'Place your hand in front of the camera'}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gesture Sensor (Webcam Preview) */}
      <div className={`${hasStarted ? 'fixed bottom-10 left-1/2 -translate-x-1/2 z-30' : 'absolute left-1/2 top-1/2 z-50 -translate-x-1/2 translate-y-36 sm:translate-y-40'} flex flex-col items-center gap-2`}>
        {hasStarted && (
          <div className="h-10 flex items-end justify-center">
            <AnimatePresence mode="wait">
              {!isAnyFocused || (hasGatheredCurrent && !gesture.isFist) ? (
                <motion.div
                  key="move"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.5 }}
                  className="text-[0.6rem] uppercase tracking-[0.4em] opacity-40 text-[#E8C9B9] pointer-events-none text-center pl-[0.4em] leading-relaxed"
                >
                  {isPurpleStarVisible ? 'Move toward the brightest star until it flashes.' : <>Open your palm.<br />Move the stars to find the 3 brightest.</>}
                </motion.div>
              ) : gesture.isFist ? (
                <motion.div
                  key="continue"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.5 }}
                  className="text-[0.6rem] uppercase tracking-[0.4em] text-[#E8C9B9] pointer-events-none text-center pl-[0.4em] glow-text-focused"
                >
                  Open your palm to continue
                </motion.div>
              ) : (
                <motion.div
                  key="gather"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.5 }}
                  className="text-[0.6rem] uppercase tracking-[0.4em] text-[#E8C9B9] pointer-events-none text-center pl-[0.4em] glow-text-focused"
                >
                  Close your fist—gather stars.
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        <div className={`${hasStarted ? 'relative w-24 h-24 rounded-full p-1' : 'relative h-44 w-44 rounded-[1.75rem] p-2'} overflow-hidden glass-panel border border-white/10 shadow-[0_0_30px_rgba(232,201,185,0.1)]`}>
          <Webcam
            ref={webcamRef}
            audio={false}
            mirrored={true}
            className={`${hasStarted ? 'w-full h-full opacity-20 brightness-50' : 'h-full w-full rounded-[1.25rem] opacity-40 brightness-75'} object-cover grayscale`}
            videoConstraints={{ width: 640, height: 480, facingMode: "user" }}
            onUserMedia={() => {}}
            onUserMediaError={(err) => console.error("Webcam error:", err)}
            screenshotFormat="image/webp"
            screenshotQuality={0.92}
            minScreenshotWidth={0}
            minScreenshotHeight={0}
            imageSmoothing={true}
            forceScreenshotSourceSize={false}
            disablePictureInPicture={true}
            playsInline={true}
          />
          <canvas
            ref={sensorCanvasRef}
            width={hasStarted ? 96 : 176}
            height={hasStarted ? 96 : 176}
            className={`${hasStarted ? 'absolute inset-0 w-full h-full opacity-60' : 'absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)] rounded-[1.25rem] opacity-80'} object-cover pointer-events-none`}
            style={{ transform: 'scaleX(-1)' }}
          />
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {hasStarted ? (
              gesture.isFist ? (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-10 h-10 rounded-full bg-[#E8C9B9]/20 border border-[#E8C9B9]/40 flex items-center justify-center">
                  <Sparkles size={14} className="text-[#E8C9B9]" />
                </motion.div>
              ) : (
                <div className="w-8 h-8 rounded-full border border-white/10 animate-pulse" />
              )
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#E8C9B9]/35 bg-[#E8C9B9]/10 backdrop-blur-sm">
                <AnimatePresence mode="wait">
                  {gesture.handDetected ? (
                    <motion.span
                      key={`countdown-${launchCountdown}`}
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.15 }}
                      transition={{ duration: 0.25 }}
                      className="text-3xl font-light text-[#F4EAE2]"
                    >
                      {launchCountdown}
                    </motion.span>
                  ) : (
                    <motion.span
                      key="prompt"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="px-4 text-center text-[0.6rem] uppercase tracking-[0.35em] text-[#E8C9B9]"
                    >
                      Show hand
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
          {hasStarted && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex flex-col items-center gap-0.5">
              <span className="text-[0.35rem] uppercase tracking-[0.4em] text-[#F4EAE2]/30">Sensor</span>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .glass-panel {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
        }
        .glow-text {
          text-shadow: 0 0 20px rgba(244, 234, 226, 0.3);
        }
      `}</style>
    </div>
  );
}
