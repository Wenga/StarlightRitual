import React, { useEffect, useRef, useState } from 'react';
import { Hands, Results, HAND_CONNECTIONS } from '@mediapipe/hands';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import Webcam from 'react-webcam';

export interface GestureState {
  isFist: boolean;
  isOpenPalm: boolean;
  handDetected: boolean;
  handSize: number; // Normalized size of the hand
  swipeVelocity: number; // Positive for right, negative for left
  handX: number; // 0-1
  handY: number; // 0-1
}

export function useHandTracking(
  webcamRef: React.RefObject<Webcam | null>,
  canvasRef: React.RefObject<HTMLCanvasElement | null>
) {
  const initialGestureState: GestureState = {
    isFist: false,
    isOpenPalm: false,
    handDetected: false,
    handSize: 0.2,
    swipeVelocity: 0,
    handX: 0.5,
    handY: 0.5,
  };
  const [gesture, setGesture] = useState<GestureState>(initialGestureState);
  const gestureRef = useRef<GestureState>(initialGestureState);
  const handsRef = useRef<Hands | null>(null);
  const lastHandX = useRef<number | null>(null);
  const lastTime = useRef<number>(Date.now());
  const lastUiUpdateTime = useRef<number>(0);
  const fistFrames = useRef<number>(0);
  const openPalmFrames = useRef<number>(0);

  useEffect(() => {
    const hands = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      },
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    hands.onResults((results: Results) => {
      // Draw visualization
      const canvas = canvasRef.current;
      const video = webcamRef.current?.video;
      if (canvas && video) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          
          if (results.multiHandLandmarks) {
            for (const landmarks of results.multiHandLandmarks) {
              drawConnectors(ctx, landmarks, HAND_CONNECTIONS, { color: '#E8C9B9', lineWidth: 2 });
              drawLandmarks(ctx, landmarks, { color: '#FFFFFF', lineWidth: 1, radius: 2 });
            }
          }
          ctx.restore();
        }
      }

      let isFist = false;
      let isOpenPalm = false;
      let handDetected = false;
      let handSize = 0.2;
      let handX = 0.5;
      let handY = 0.5;

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        handDetected = true;
        // Use the first hand for position and fist detection
        const landmarks = results.multiHandLandmarks[0];
        const wrist = landmarks[0];
        const fingerIndices = [8, 12, 16, 20];
        const mcpIndices = [5, 9, 13, 17];
        
        let foldedFingers = 0;
        fingerIndices.forEach((tipIdx, i) => {
          const tip = landmarks[tipIdx];
          const mcp = landmarks[mcpIndices[i]];
          const distTip = Math.sqrt(Math.pow(tip.x - wrist.x, 2) + Math.pow(tip.y - wrist.y, 2));
          const distMcp = Math.sqrt(Math.pow(mcp.x - wrist.x, 2) + Math.pow(mcp.y - wrist.y, 2));
          if (distTip < distMcp * 1.1) foldedFingers++;
        });

        const isFistNow = foldedFingers >= 3;
        if (isFistNow) {
          fistFrames.current = Math.min(fistFrames.current + 1, 5);
        } else {
          fistFrames.current = Math.max(fistFrames.current - 1, 0);
        }
        isFist = fistFrames.current >= 3;

        const isOpenPalmNow = foldedFingers <= 1;
        if (isOpenPalmNow) {
          openPalmFrames.current = Math.min(openPalmFrames.current + 1, 5);
        } else {
          openPalmFrames.current = Math.max(openPalmFrames.current - 1, 0);
        }
        isOpenPalm = openPalmFrames.current >= 3;

        handX = landmarks[9].x;
        handY = landmarks[9].y;

        // Calculate hand size (distance between wrist and middle finger base)
        // This serves as a proxy for depth
        const p0 = landmarks[0];
        const p9 = landmarks[9];
        handSize = Math.sqrt(Math.pow(p9.x - p0.x, 2) + Math.pow(p9.y - p0.y, 2));
      } else {
        fistFrames.current = 0;
        openPalmFrames.current = 0;
      }

      const currentTime = Date.now();
      let velocity = 0;
      if (lastHandX.current !== null) {
        const dt = (currentTime - lastTime.current) / 1000;
        if (dt > 0.01) {
          velocity = (handX - lastHandX.current) / dt;
        }
      }
      lastHandX.current = handX;
      lastTime.current = currentTime;

      const previousGesture = gestureRef.current;
      const nextGesture = {
        isFist,
        isOpenPalm,
        handDetected,
        handSize,
        swipeVelocity: previousGesture.swipeVelocity * 0.8 + velocity * 0.2,
        handX,
        handY
      };

      gestureRef.current = nextGesture;

      const now = performance.now();
      const shouldUpdateUi =
        now - lastUiUpdateTime.current > 50 ||
        previousGesture.isFist !== nextGesture.isFist ||
        previousGesture.isOpenPalm !== nextGesture.isOpenPalm ||
        previousGesture.handDetected !== nextGesture.handDetected;

      if (shouldUpdateUi) {
        lastUiUpdateTime.current = now;
        setGesture(nextGesture);
      }
    });

    handsRef.current = hands;

    return () => {
      hands.close();
    };
  }, []);

  useEffect(() => {
    let animationFrameId: number;

    const processVideo = async () => {
      const video = webcamRef.current?.video;
      if (video && video.readyState >= 2 && !video.paused && handsRef.current) {
        try {
          await handsRef.current.send({ image: video });
        } catch (e) {
          console.error("Hands send error", e);
        }
      }
      animationFrameId = requestAnimationFrame(processVideo);
    };

    processVideo();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [webcamRef]);

  return { gesture, gestureRef };
}
