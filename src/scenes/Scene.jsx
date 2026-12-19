import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Environment from './Environment';
import Backdrop from './Backdrop';
import { Skyline, Ground, Rubble } from './City';
import Fog from './Fog';
import Particles from './Particles';
import Shards from './Shards';
import Mask from './Mask';
import TitleText from './TitleText';
import Portal from './Portal';
import CameraRig from './CameraRig';
import { stage } from '../lib/stage';

// Per-frame global state: exposure, FPS watchdog, "ready" signal for the preloader.
function FrameDirector({ onReady, onSlow, watchdog }) {
  const { gl, scene, camera } = useThree();
  const samples = useRef({ n: 0, acc: 0, warmup: 0, fired: false });
  const readyRef = useRef(false);

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    scene.background = new THREE.Color(0x050706);
  }, [gl, scene]);

  // Pre-compile every program while the preloader is on screen so nothing hitches later.
  useEffect(() => {
    let cancelled = false;
    const id = setTimeout(async () => {
      try {
        if (gl.compileAsync) await gl.compileAsync(scene, camera);
        else gl.compile(scene, camera);
      } catch { /* non-fatal */ }
      if (!cancelled && !readyRef.current) {
        readyRef.current = true;
        onReady?.();
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [gl, scene, camera, onReady]);

  useFrame((_, dt) => {
    gl.toneMappingExposure = Math.min(1.4, Math.max(0.0001, stage.exposure + stage.flash * 0.9));

    if (!watchdog) return;
    const s = samples.current;
    s.warmup += dt;
    if (s.warmup < 6 || s.fired) return; // ignore compile/warm-up hitches
    s.n += 1;
    s.acc += dt;
    if (s.n >= 150) {
      const fps = s.n / s.acc;
      if (fps < 24) {
        s.fired = true;
        onSlow?.(fps);
      }
      s.n = 0;
      s.acc = 0;
    }
  });

  return null;
}

export default function Scene({ onReady, onSlow, watchdog }) {
  return (
    <>
      <FrameDirector onReady={onReady} onSlow={onSlow} watchdog={watchdog} />
      <Environment />
      <Backdrop />
      <Ground />
      <Skyline />
      <Rubble />
      <Fog />
      <TitleText />
      <Mask />
      <Shards />
      <Particles />
      <Portal />
      <CameraRig />
    </>
  );
}