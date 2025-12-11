import { useEffect, useRef, useState, useCallback } from 'react';
import HolographicEarth from './components/HolographicEarth';
import './App.css';

declare global {
  interface Window {
    MediaPipeTasksVision: any;
  }
}

// Define types for hand landmarks
interface Landmark {
  x: number;
  y: number;
  z: number;
}

interface HandLandmarkerResult {
  landmarks: Landmark[][];
  handednesses: string[][];
}

const App = () => {
  // Refs for canvas elements and video stream
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const threeCanvasRef = useRef<HTMLCanvasElement>(null);
  
  // State for UI elements
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [handTrackingStatus, setHandTrackingStatus] = useState('未检测到手势');
  const [currentContinent, setCurrentContinent] = useState('未知');
  const [time, setTime] = useState(new Date().toLocaleTimeString());
  const [panelPosition, setPanelPosition] = useState({ x: window.innerWidth * 0.7, y: window.innerHeight * 0.3 });
  const [isDragging, setIsDragging] = useState(false);
  const [earthRotation, setEarthRotation] = useState(0);
  
  // Animation frame reference
  const animationFrameRef = useRef<number>(0);
  
  // Initialize camera
  const initCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: 'user' }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error('无法访问摄像头:', err);
      setHandTrackingStatus('摄像头访问失败');
    }
  }, []);

  // Calculate continent based on rotation
  const getContinentFromRotation = (rotationY: number): string => {
    // Normalize rotation to 0-360 degrees
    const normalizedRotation = ((rotationY % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const degrees = (normalizedRotation * 180) / Math.PI;
    
    if (degrees >= 0 && degrees < 45) return '美洲';
    if (degrees >= 45 && degrees < 135) return '欧洲/非洲';
    if (degrees >= 135 && degrees < 225) return '亚洲';
    if (degrees >= 225 && degrees < 315) return '太平洋';
    return '美洲';
  };
  
  // Update continent when Earth rotation changes
  useEffect(() => {
    setCurrentContinent(getContinentFromRotation(earthRotation));
  }, [earthRotation]);

  // Draw hand landmarks on canvas
  const drawHandLandmarks = (ctx: CanvasRenderingContext2D, landmarks: Landmark[]) => {
    if (!landmarks || landmarks.length === 0) return;
    
    ctx.strokeStyle = '#00FFFF';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00FFFF';
    ctx.shadowBlur = 10;
    
    // Draw connections between landmarks
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
      [0, 5], [5, 6], [6, 7], [7, 8], // Index
      [0, 9], [9, 10], [10, 11], [11, 12], // Middle
      [0, 13], [13, 14], [14, 15], [15, 16], // Ring
      [0, 17], [17, 18], [18, 19], [19, 20] // Pinky
    ];
    
    // Draw points
    landmarks.forEach(point => {
      ctx.beginPath();
      ctx.arc(point.x * ctx.canvas.width, point.y * ctx.canvas.height, 5, 0, 2 * Math.PI);
      ctx.fillStyle = '#00FFFF';
      ctx.fill();
    });
    
    // Draw connections
    connections.forEach(([startIdx, endIdx]) => {
      if (landmarks[startIdx] && landmarks[endIdx]) {
        ctx.beginPath();
        ctx.moveTo(landmarks[startIdx].x * ctx.canvas.width, landmarks[startIdx].y * ctx.canvas.height);
        ctx.lineTo(landmarks[endIdx].x * ctx.canvas.width, landmarks[endIdx].y * ctx.canvas.height);
        ctx.stroke();
      }
    });
  };

  // Calculate distance between two points
  const calculateDistance = (point1: Landmark, point2: Landmark): number => {
    return Math.sqrt(Math.pow(point1.x - point2.x, 2) + Math.pow(point1.y - point2.y, 2));
  };

  // Initialize MediaPipe hand tracking
  const initHandTracking = useCallback(async () => {
    if (!window.MediaPipeTasksVision) {
      // Load MediaPipe script dynamically
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0-rc.3/wasm/vision_wasm_internal.js';
      document.head.appendChild(script);
      
      script.onload = async () => {
        try {
          // Wait for the library to load
          setTimeout(async () => {
            const vision = await window.MediaPipeTasksVision.Vision;
            const handLandmarker = await vision.HandLandmarker.createFromOptions({
              baseOptions: {
                modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker.task',
                delegate: 'GPU'
              },
              runningMode: 'VIDEO',
              numHands: 2,
              minHandDetectionConfidence: 0.5,
              minHandPresenceConfidence: 0.5,
              minTrackingConfidence: 0.5
            });

            const detectHands = () => {
              if (videoRef.current && canvasRef.current) {
                const video = videoRef.current;
                const canvas = canvasRef.current;
                const ctx = canvas.getContext('2d');
                
                if (ctx) {
                  // Set canvas dimensions to match video
                  canvas.width = video.videoWidth;
                  canvas.height = video.videoHeight;
                  
                  // Clear canvas
                  ctx.clearRect(0, 0, canvas.width, canvas.height);
                  
                  // Draw video frame with reduced brightness
                  ctx.globalAlpha = 0.7;
                  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                  ctx.globalAlpha = 1.0;
                  
                  // Detect hands in video frame
                  const startTimeMs = performance.now();
                  const results = handLandmarker.detectForVideo(video, startTimeMs);
                  
                  if (results.landmarks && results.landmarks.length > 0) {
                    setHandTrackingStatus(`检测到 ${results.landmarks.length} 只手`);
                    
                    // Process each detected hand
                    results.landmarks.forEach((landmarks: Landmark[], index: number) => {
                      drawHandLandmarks(ctx, landmarks);
                      
                      // Get thumb tip and index finger tip for pinch detection
                      if (landmarks.length >= 8) {
                        const thumbTip = landmarks[4];
                        const indexTip = landmarks[8];
                        
                        const pinchDistance = calculateDistance(thumbTip, indexTip);
                        
                        // Left hand controls Earth rotation
                        if (index === 0) { // Assuming first hand is left
                          // Update Earth rotation based on hand movement
                          // Calculate rotation based on hand position changes
                          const rotationSpeed = 0.02;
                          setEarthRotation(prev => prev + (thumbTip.x - 0.5) * rotationSpeed);
                        }
                        
                        // Right hand controls panel dragging
                        if (index === 1) { // Assuming second hand is right
                          if (pinchDistance < 0.05 && !isDragging) {
                            setIsDragging(true);
                          } else if (pinchDistance > 0.05 && isDragging) {
                            setIsDragging(false);
                          }
                          
                          if (isDragging) {
                            // Update panel position based on hand position
                            setPanelPosition({
                              x: thumbTip.x * window.innerWidth,
                              y: thumbTip.y * window.innerHeight
                            });
                          }
                        }
                      }
                    });
                  } else {
                    setHandTrackingStatus('未检测到手势');
                  }
                }
              }
              
              animationFrameRef.current = requestAnimationFrame(detectHands);
            };
            
            detectHands();
          }, 1000);
        } catch (err) {
          console.error('手部追踪初始化失败:', err);
        }
      };
    }
  }, [isDragging]);

  // Handle mouse events for panel dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPanelPosition({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Initialize camera and hand tracking
  useEffect(() => {
    initCamera();
    
    // Delay hand tracking initialization to ensure MediaPipe is loaded
    const handTrackingTimer = setTimeout(initHandTracking, 2000);
    
    return () => {
      clearTimeout(handTrackingTimer);
      cancelAnimationFrame(animationFrameRef.current);
    };
  }, [initCamera, initHandTracking]);

  // Generate random hex codes for system status
  const generateHexCodes = () => {
    const codes = [];
    for (let i = 0; i < 10; i++) {
      codes.push(Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'));
    }
    return codes;
  };

  return (
    <div className="app-container" onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}>
      {/* Video feed */}
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted 
        style={{ display: 'none' }} 
      />
      
      {/* Camera overlay canvas */}
      <canvas 
        ref={canvasRef} 
        className="camera-overlay"
      />
      
      {/* Three.js canvas placeholder */}
      <canvas 
        ref={threeCanvasRef} 
        className="three-canvas"
      />
      
      {/* Holographic Earth */}
      <HolographicEarth 
        rotationY={earthRotation} 
        onRotationChange={setEarthRotation} 
      />
      
      {/* HUD Elements */}
      {/* Top-left: System status */}
      <div className="hud-element top-left">
        <div className="system-status">
          <div className="status-title">系统状态</div>
          <div className="status-indicator">{isCameraActive ? '● 运行中' : '○ 待机'}</div>
          <div className="hex-codes">
            {generateHexCodes().map((code, i) => (
              <span key={i} className="hex-code">{code} </span>
            ))}
          </div>
        </div>
      </div>
      
      {/* Top-right: JARVIS title */}
      <div className="hud-element top-right">
        <div className="jarvis-title">贾维斯 (J.A.R.V.I.S)</div>
        <div className="current-time">{time}</div>
        <div className="pulse-animation"></div>
      </div>
      
      {/* Bottom-left: Hand tracking status */}
      <div className="hud-element bottom-left">
        <div className="tracking-status">
          <div className="status-label">手部追踪:</div>
          <div className="status-value">{handTrackingStatus}</div>
        </div>
      </div>
      
      {/* Right-side draggable panel */}
      <div 
        className="info-panel"
        style={{
          left: `${panelPosition.x}px`,
          top: `${panelPosition.y}px`,
          transform: 'translate(-50%, -50%)'
        }}
        onMouseDown={handleMouseDown}
      >
        <div className="panel-header">地理情报分析</div>
        <div className="panel-content">
          <div>当前面向: <span className="highlight">{currentContinent}</span></div>
          <div>扫描精度: <span className="highlight">98.7%</span></div>
          <div>数据流速: <span className="highlight">4.2 GB/s</span></div>
          <div>系统负载: <span className="highlight">23%</span></div>
        </div>
      </div>
      
      {/* Scan lines effect */}
      <div className="scan-lines"></div>
    </div>
  );
};

export default App;
