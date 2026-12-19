import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { cityVert, cityFrag, groundVert, groundFrag } from './shaders';
import { stage } from '../lib/stage';
import { mulberry } from './textures';
import { useQuality } from './QualityContext';

export const GROUND_Y = -4.4;

function makeCityMaterial(oct, windows) {
  return new THREE.ShaderMaterial({
    vertexShader: cityVert,
    fragmentShader: cityFrag(oct),
    uniforms: {
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uCrack: { value: 0 },
      uLum: { value: 0 },
      uRed: { value: 0 },
      uWhite: { value: 0 },
      uWindows: { value: windows },
    },
  });
}

function syncCityUniforms(mat, time) {
  const u = mat.uniforms;
  u.uTime.value = time;
  u.uFlash.value = stage.flash;
  u.uCrack.value = stage.crack;
  u.uLum.value = Math.min(1.4, stage.exposure + stage.flash * 0.9);
  u.uRed.value = stage.red;
  u.uWhite.value = stage.white;
}

/** Ruined skyline: instanced boxes (+ broken tops), procedural window grid, fog baked in the shader. */
export function Skyline() {
  const q = useQuality();
  const ref = useRef();

  const { count, matrices, seeds } = useMemo(() => {
    const rnd = mulberry(1337);
    const list = [];
    const N = q.buildings;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const far = rnd() < 0.38;
      const side = rnd() < 0.5 ? -1 : 1;
      const z = far ? -34 - rnd() * 90 : 20 - Math.pow(rnd(), 0.9) * 56;
      const x = far ? (rnd() - 0.5) * 120 : side * (8.5 + Math.pow(rnd(), 1.5) * 38);
      const w = 2 + rnd() * 6;
      const d = 2 + rnd() * 6;
      let h = 7 + rnd() * 20 + Math.max(0, -z) * 0.22 * rnd();
      if (rnd() < 0.12) h *= 1.8; // spires
      dummy.position.set(x, GROUND_Y + h / 2 - 0.3, z);
      dummy.rotation.set(0, (rnd() - 0.5) * 0.35, rnd() < 0.16 ? (rnd() - 0.5) * 0.22 : 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      list.push({ m: dummy.matrix.clone(), s: rnd() });

      // broken, tilted top chunk
      if (rnd() < 0.55) {
        const ch = h * (0.12 + rnd() * 0.2);
        dummy.position.set(x + (rnd() - 0.5) * w * 0.4, GROUND_Y + h - 0.3 + ch * 0.3, z);
        dummy.rotation.set((rnd() - 0.5) * 0.6, rnd() * 3, (rnd() - 0.5) * 0.8);
        dummy.scale.set(w * (0.45 + rnd() * 0.4), ch, d * (0.45 + rnd() * 0.4));
        dummy.updateMatrix();
        list.push({ m: dummy.matrix.clone(), s: rnd() });
      }
    }
    return {
      count: list.length,
      matrices: list.map((l) => l.m),
      seeds: new Float32Array(list.map((l) => l.s)),
    };
  }, [q.buildings]);

  const material = useMemo(() => makeCityMaterial(q.fbmOct, 1), [q.fbmOct]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  }, [matrices, seeds]);

  useFrame((s) => syncCityUniforms(material, s.clock.elapsedTime));

  return (
    <instancedMesh ref={ref} args={[null, null, count]} material={material} frustumCulled={false} renderOrder={1}>
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  );
}

/** Cracked, wet obsidian ground plane that fades into the fog. */
export function Ground() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: groundVert,
        fragmentShader: groundFrag,
        uniforms: {
          uTime: { value: 0 },
          uFlash: { value: 0 },
          uCrack: { value: 0 },
          uLum: { value: 0 },
          uRed: { value: 0 },
          uWhite: { value: 0 },
        },
      }),
    [],
  );
  useFrame((s) => syncCityUniforms(material, s.clock.elapsedTime));
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, -30]} frustumCulled={false} renderOrder={0}>
      <planeGeometry args={[240, 200]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

/** Scattered debris chunks on the street. */
export function Rubble() {
  const ref = useRef();
  const N = 46;
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: 0x1a2022, metalness: 0.7, roughness: 0.55, flatShading: true }),
    [],
  );
  useLayoutEffect(() => {
    const rnd = mulberry(99);
    const d = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const side = rnd() < 0.5 ? -1 : 1;
      d.position.set(side * (4 + rnd() * 14), GROUND_Y + 0.15, 6 - rnd() * 40);
      d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      const s = 0.3 + rnd() * 1.1;
      d.scale.set(s, s * (0.5 + rnd()), s);
      d.updateMatrix();
      ref.current.setMatrixAt(i, d.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(() => {
    mat.envMapIntensity = 0.4 + stage.flash * 2;
  });
  return (
    <instancedMesh ref={ref} args={[null, null, N]} material={mat} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
    </instancedMesh>
  );
}
