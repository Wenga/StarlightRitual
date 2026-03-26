import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * CelestialParticles Component
 * Replicates the specific Three.js particle system logic from the provided reference.
 */
const CelestialParticles: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const scene = new THREE.Scene();
    
    // Background and Fog for depth
    scene.fog = new THREE.FogExp2(0x0a0910, 0.0015);

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.z = 400;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // 1. 分布逻辑：粒子数量 25,000 个
    const particleCount = 25000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    const colorVoid = new THREE.Color('#3A324E'); 
    const colorWarm = new THREE.Color('#E8C9B9'); 
    const colorWhite = new THREE.Color('#FFFFFF');

    for (let i = 0; i < particleCount; i++) {
      // X 轴采用立方分布 (x^3) 以形成中心密集、边缘稀疏的效果
      let x = (Math.random() - 0.5) * 2;
      x = (x * x * x) * window.innerWidth * 1.5; 

      // Y 轴随机分布
      let y = (Math.random() - 0.5) * window.innerHeight * 2;
      
      // Z 轴深度在 -500 到 500 之间
      let z = (Math.random() - 0.5) * 1000;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      // 2. 色彩分层逻辑：根据粒子到中心的距离进行插值 (Lerp)
      const distFromCenter = Math.abs(x);
      const mixedColor = new THREE.Color();
      
      if (distFromCenter < 150) {
        // 中心层 (<150) 使用 #E8C9B9 到 #FFFFFF
        mixedColor.lerpColors(colorWarm, colorWhite, Math.random());
        sizes[i] = Math.random() * 2.5 + 0.5; 
      } else if (distFromCenter < 400) {
        // 中层 (<400) 使用 #3A324E 到 #E8C9B9
        mixedColor.lerpColors(colorVoid, colorWarm, Math.random() * (1 - distFromCenter/400));
        sizes[i] = Math.random() * 1.5 + 0.5;
      } else {
        // 外层为暗色
        mixedColor.copy(colorVoid);
        mixedColor.lerp(new THREE.Color('#1C1929'), Math.random());
        sizes[i] = Math.random() * 1.0 + 0.1; 
      }

      // 随机色彩微调
      mixedColor.r += (Math.random() - 0.5) * 0.1;
      mixedColor.g += (Math.random() - 0.5) * 0.1;
      mixedColor.b += (Math.random() - 0.5) * 0.1;

      colors[i * 3] = mixedColor.r;
      colors[i * 3 + 1] = mixedColor.g;
      colors[i * 3 + 2] = mixedColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    // 3. 着色器效果 (ShaderMaterial)
    const vertexShader = `
      attribute float size;
      attribute vec3 color;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        // 顶点着色器：随距离衰减的大小 (Size Attenuation)
        gl_PointSize = size * (300.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `;

    const fragmentShader = `
      varying vec3 vColor;
      void main() {
        // 片元着色器：柔和的圆形发光效果
        vec2 xy = gl_PointCoord.xy - vec2(0.5);
        float ll = length(xy);
        if (ll > 0.5) discard;
        
        // Alpha 采用 1.5 次幂的指数衰减
        float alpha = (0.5 - ll) * 2.0;
        alpha = pow(alpha, 1.5);
        
        gl_FragColor = vec4(vColor, alpha * 0.8);
      }
    `;

    const material = new THREE.ShaderMaterial({
      uniforms: {},
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      transparent: true,
      depthWrite: false,
      // 5. 混合模式：AdditiveBlending (叠加混合)
      blending: THREE.AdditiveBlending 
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    let time = 0;
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      time += 0.001;

      const posAttr = particleSystem.geometry.attributes.position;
      const posArray = posAttr.array as Float32Array;

      for (let i = 0; i < particleCount; i++) {
        // 4. 动态行为：持续向上漂移
        posArray[i * 3 + 1] += 0.2;
        
        // X 轴有基于正弦函数 (Sin) 的微弱摆动，模拟星云流动的呼吸感
        posArray[i * 3] += Math.sin(time * 2 + posArray[i * 3 + 1] * 0.01) * 0.1;

        // 循环边界处理
        if (posArray[i * 3 + 1] > window.innerHeight) {
          posArray[i * 3 + 1] = -window.innerHeight;
        }
      }
      posAttr.needsUpdate = true;

      // 摄像机轻微晃动
      camera.position.x = Math.sin(time * 0.5) * 30;
      camera.position.y = Math.cos(time * 0.3) * 20;
      camera.lookAt(scene.position);

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="fixed inset-0 pointer-events-none z-0" />;
};

export default CelestialParticles;
