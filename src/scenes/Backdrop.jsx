import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { backdropVert, backdropFrag } from './shaders';
import { stage, pointer } from '../lib/stage';
import { useQuality } from './QualityContext';

// Full-screen sky: storm clouds, procedural lightning bolts, dimensional cracks.
export default function Backdrop() {
  const q = useQuality();
  const { size } = useThree();

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: backdropVert,
        fragmentShader: backdropFrag(q.fbmOct),
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uAspect: { value: 1.7 },
          uFlash: { value: 0 },
          uSeed: { value: 1 },
          uBoltX: { value: 0 },
          uCrack: { value: 0 },
          uLum: { value: 0 },
          uRed: { value: 0 },
          uWhite: { value: 0 },
          uTension: { value: 0 },
          uParallax: { value: new THREE.Vector2() },
        },
      }),
    [q.fbmOct],
  );

  useFrame((state) => {
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uAspect.value = size.width / size.height;
    u.uFlash.value = stage.flash;
    u.uSeed.value = stage.seed;
    u.uBoltX.value = stage.boltX;
    u.uCrack.value = stage.crack;
    u.uLum.value = Math.min(1.4, stage.exposure + stage.flash * 0.9);
    u.uRed.value = stage.red;
    u.uWhite.value = stage.white;
    u.uTension.value = stage.threat;
    u.uParallax.value.set(pointer.sx, pointer.sy);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-100}>
      <planeGeometry args={[2, 2]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}