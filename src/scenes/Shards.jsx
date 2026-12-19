import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { stage } from '../lib/stage';
import { mulberry } from './textures';
import { prefersReducedMotion } from '../lib/quality';
import { useQuality } from './QualityContext';

/** Floating metallic fragments orbiting the mask. Easter egg blasts them outward. */
export default function Shards() {
  const q = useQuality();
  const ref = useRef();
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const items = useMemo(() => {
    const rnd = mulberry(4242);
    return Array.from({ length: q.shards }, () => {
      const ang = rnd() * Math.PI * 2;
      const rad = 2.8 + rnd() * 6.5;
      return {
        base: new THREE.Vector3(Math.cos(ang) * rad, (rnd() - 0.5) * 6.5, -3 + Math.sin(ang) * rad * 0.7 + 1.5),
        rot: new THREE.Vector3(rnd() * 6, rnd() * 6, rnd() * 6),
        spin: new THREE.Vector3((rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.8),
        scale: new THREE.Vector3(0.07 + rnd() * 0.3, 0.14 + rnd() * 0.7, 0.04 + rnd() * 0.18),
        bob: rnd() * 6.28,
        speed: 0.15 + rnd() * 0.35,
        orbit: (rnd() - 0.5) * 0.25,
      };
    });
  }, [q.shards]);

  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: 0x93a1a4,
        metalness: 1,
        roughness: 0.28,
        flatShading: true,
        envMapIntensity: 1.6,
      }),
    [],
  );

  useFrame((s) => {
    const t = s.clock.elapsedTime * (reduced ? 0.25 : 1);
    mat.envMapIntensity = 1.6 * Math.max(0.15, stage.maskLight) + stage.flash;
    items.forEach((it, i) => {
      const a = t * it.orbit;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const bx = it.base.x * c - (it.base.z - 1.5) * sn;
      const bz = it.base.x * sn + (it.base.z - 1.5) * c + 1.5;
      const burst = 1 + stage.burst * 3.5;
      dummy.position.set(
        bx * burst,
        it.base.y * (1 + stage.burst) + Math.sin(t * it.speed + it.bob) * 0.45,
        bz * burst,
      );
      dummy.rotation.set(it.rot.x + t * it.spin.x, it.rot.y + t * it.spin.y, it.rot.z + t * it.spin.z);
      dummy.scale.copy(it.scale);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, items.length]} material={mat} frustumCulled={false}>
      <tetrahedronGeometry args={[1, 0]} />
    </instancedMesh>
  );
}