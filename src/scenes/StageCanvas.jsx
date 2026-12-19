import { Component, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import Scene from './Scene';
import { QualityContext } from './QualityContext';
import { pointer } from '../lib/stage';

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    // eslint-disable-next-line no-console
    console.warn('[DOOMSDAY] 3D scene failed, switching to static fallback:', err?.message);
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function usePointerTracking() {
  useEffect(() => {
    const move = (e) => {
      pointer.px = e.clientX;
      pointer.py = e.clientY;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      pointer.active = true;
    };
    const leave = () => {
      pointer.x = 0;
      pointer.y = 0;
      pointer.active = false;
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    window.addEventListener('blur', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', leave);
    };
  }, []);
}

export default function StageCanvas({ quality, onReady, onSlow, onFail }) {
  usePointerTracking();

  return (
    <div className="stage" aria-hidden="true">
      <SceneBoundary onFail={onFail}>
        <QualityContext.Provider value={quality}>
          <Canvas
            dpr={quality.dpr}
            frameloop="always"
            camera={{ fov: 38, near: 0.1, far: 400, position: [0, 0, 27] }}
            gl={{
              antialias: quality.antialias,
              alpha: false,
              powerPreference: 'high-performance',
              preserveDrawingBuffer: false,
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                onFail?.();
              });
            }}
          >
            <Scene onReady={onReady} onSlow={onSlow} watchdog={quality.name === 'high'} />
          </Canvas>
        </QualityContext.Provider>
      </SceneBoundary>
    </div>
  );
}