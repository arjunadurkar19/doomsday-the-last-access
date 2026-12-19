import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { fogVert, fogFrag } from './shaders';
import { stage } from '../lib/stage';
import { useQuality } from './QualityContext';

// z-depth, width, height, y, opacity, speed
const LAYERS = [
  [-72, 150, 34, 2, 0.5, 0.004],
  [-48, 120, 28, 0, 0.45, -0.006],
  [-26, 90, 22, -1, 0.4, 0.007],
  [-9, 40, 14, 0, 0.28, -0.01],
  [-2.2, 22, 10, 0.2, 0.2, 0.012],
  [5, 26, 9, 0.5, 0.11, -0.014],
  [-14, 60, 8, -3.2, 0.34, 0.009],
];

/** Layered, noise-driven mist planes — a cheap stand-in for volumetric fog. */
export default function Fog() {
  const q = useQuality();
  const layers = useMemo(() => {
    // keep the nearest + farthest layers when running the low tier
    const picks = q.fogLayers >= LAYERS.length ? LAYERS : [LAYERS[0], LAYERS[3], LAYERS[4]].slice(0, q.fogLayers);
    return picks.map((L, i) => ({
      L,
      mat: new THREE.ShaderMaterial({
        vertexShader: fogVert,
        fragmentShader: fogFrag(Math.min(q.fbmOct, 4)),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: L[4] },
          uFlash: { value: 0 },
          uLum: { value: 0 },
          uSeed: { value: i * 0.37 + 0.1 },
          uSpeed: { value: L[5] },
          uEye: { value: 0 },
          uRed: { value: 0 },
          uColor: { value: new THREE.Color(0.012, 0.07, 0.05) },
        },
      }),
    }));
  }, [q.fogLayers, q.fbmOct]);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    layers.forEach(({ mat, L }) => {
      const u = mat.uniforms;
      u.uTime.value = t;
      u.uFlash.value = stage.flash;
      u.uLum.value = Math.min(1.4, stage.exposure + stage.flash * 0.9);
      u.uOpacity.value = L[4] * stage.fogOpacity;
      u.uEye.value = stage.eye * stage.maskLight;
      u.uRed.value = stage.red;
    });
  });

  return (
    <group>
      {layers.map(({ L, mat }, i) => (
        <mesh key={i} position={[0, L[3] + L[2] * 0.15, L[0]]} frustumCulled={false} renderOrder={i < 4 ? 2 : 6}>
          <planeGeometry args={[L[1], L[2]]} />
          <primitive object={mat} attach="material" />
        </mesh>
      ))}
    </group>
  );
}