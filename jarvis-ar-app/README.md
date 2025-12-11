# JARVIS AR Gesture Interaction System

A cyberpunk-style holographic interface with gesture controls, inspired by Iron Man's J.A.R.V.I.S system. This application features real-time hand tracking, 3D holographic Earth visualization, and a futuristic HUD interface.

## Features

- **Real-time Hand Tracking**: Uses MediaPipe for hand landmark detection
- **3D Holographic Earth**: Interactive 3D Earth visualization with continent detection
- **Gesture Controls**: 
  - Left hand controls Earth rotation
  - Right hand pinches to drag UI panels
- **Cyberpunk UI**:青色 (cyan) themed HUD with scan lines, glowing text, and dynamic elements
- **Real-time Data**: Shows current time, system status, and tracking information

## Technologies Used

- React + TypeScript
- Vite (bundler)
- MediaPipe (hand tracking)
- HTML5 Canvas (for 3D Earth visualization)
- Cyberpunk/Cyberdeck UI design

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Access the application in your browser (usually at http://localhost:5173)

## Usage

1. Grant camera permissions when prompted
2. Position your hands in view of the camera
3. Move your left hand horizontally to rotate the holographic Earth
4. Use your right hand to pinch and drag the information panel
5. Watch as the system detects which continent is facing based on Earth rotation

## Project Structure

```
src/
├── App.tsx              # Main application component
├── App.css              # Cyberpunk UI styling
├── components/
│   └── HolographicEarth.tsx  # 3D Earth visualization component
```

## Note

Due to memory constraints in some environments, this implementation uses HTML5 Canvas for the 3D Earth visualization instead of Three.js. In a full implementation, Three.js would provide more advanced 3D capabilities.

## License

This project is created for demonstration purposes.
