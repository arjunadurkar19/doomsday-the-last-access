import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { portalVert, portalFrag } from './shaders';
import { stage } from '../lib/stage';
import { useQuality } from './QualityContext';

// Screen-space dimensional portal. It opens in front of the mask, swallows the
// frame (camera "flies through"), then burns away to reveal the login composition.
export default function Portal() {
  const q = useQuality();
  const { size } = useThree();

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: portalVert,
        fragmentShader: portalFrag(Math.min(4, q.fbmOct)),
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uAspect: { value: 1.7 },
          uRadius: { value: 0 },
          uDissolve: { value: 0 },
          uFlash: { value: 0 },
        },
      }),
    [q.fbmOct],
  );

  useFrame((s) => {
    const u = material.uniforms;
    u.uTime.value = s.clock.elapsedTime;
    u.uAspect.value = size.width / size.height;
    u.uRadius.value = stage.portal;
    u.uDissolve.value = stage.portalDissolve;
    u.uFlash.value = stage.portalFlash;
  });

  return (
    <mesh frustumCulled={false} renderOrder={1000}>
      <planeGeometry args={[2, 2]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}