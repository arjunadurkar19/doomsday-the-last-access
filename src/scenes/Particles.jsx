import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { particleVert, particleFrag } from './shaders';
import { stage, pointer } from '../lib/stage';
import { prefersReducedMotion } from '../lib/quality';
import { useQuality } from './QualityContext';

/** Emerald embers. Mouse repels them, the easter egg blasts them outward. */
export default function Particles() {
  const q = useQuality();
  const { camera, size, gl } = useThree();
  const reduced = useMemo(() => prefersReducedMotion(), []);

  const { geometry, material } = useMemo(() => {
    const n = reduced ? Math.floor(q.particles * 0.35) : q.particles;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    const sz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = Math.random() * 18 - 6;
      pos[i * 3 + 2] = -34 + Math.random() * 50;
      seed[i] = Math.random();
      sz[i] = 0.5 + Math.random() * 1.6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: particleVert,
      fragmentShader: particleFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPx: { value: 1 },
        uBurst: { value: 0 },
        uSpeedMul: { value: reduced ? 0.25 : 1 },
        uMouse: { value: new THREE.Vector3(999, 999, 999) },
        uRange: { value: new THREE.Vector3(34, 18, 50) },
        uLum: { value: 0 },
        uRed: { value: 0 },
        uWhite: { value: 0 },
        uOpacity: { value: 1 },
      },
    });
    return { geometry: g, material: m };
  }, [q.particles, reduced]);

  const mouse = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);

  useFrame((s) => {
    const u = material.uniforms;
    u.uTime.value = s.clock.elapsedTime;
    u.uPx.value = gl.getPixelRatio() * (size.height / 900);
    u.uBurst.value = stage.burst;
    u.uLum.value = Math.min(1.4, stage.exposure * 1.4 + stage.flash);
    u.uRed.value = stage.red;
    u.uWhite.value = stage.white;
    u.uOpacity.value = Math.min(1, stage.fogOpacity * 1.2 + 0.1);

    // un-project the pointer onto a plane ~z=1 so embers dodge the cursor
    mouse.set(pointer.sx, pointer.sy, 0.5).unproject(camera);
    dir.copy(mouse).sub(camera.position).normalize();
    const dist = (1 - camera.position.z) / (dir.z || -1);
    u.uMouse.value.copy(camera.position).addScaledVector(dir, Math.abs(dist));
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />;
}