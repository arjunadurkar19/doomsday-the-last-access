import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { titleVert, titleFrag } from './shaders';
import { makeTitleTexture } from './textures';
import { stage, pointer } from '../lib/stage';
import { useQuality } from './QualityContext';

export const TITLE_Z = -4.6;

/** Giant brushed-titanium DOOMSDAY lettering floating behind the mask. */
export default function TitleText() {
  const q = useQuality();
  const { size } = useThree();
  const [tex, setTex] = useState(null);
  const mesh = useRef();

  useEffect(() => {
    let alive = true;
    let made;
    makeTitleTexture().then((r) => {
      if (!alive) {
        r.texture.dispose();
        return;
      }
      made = r;
      setTex(r);
    });
    return () => {
      alive = false;
      if (made) made.texture.dispose();
    };
  }, []);

  const material = useMemo(() => {
    if (!tex) return null;
    return new THREE.ShaderMaterial({
      vertexShader: titleVert,
      fragmentShader: titleFrag(Math.min(4, q.fbmOct)),
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMap: { value: tex.texture },
        uTexel: { value: new THREE.Vector2(1 / tex.w, 1 / tex.h) },
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uRevealSub: { value: 0 },
        uFlash: { value: 0 },
        uLum: { value: 0 },
        uDim: { value: 1 },
        uRed: { value: 0 },
        uWhite: { value: 0 },
        uSplit: { value: 0 },
        uLight: { value: new THREE.Vector2(1, 1) },
      },
    });
  }, [tex, q.fbmOct]);

  useFrame((s) => {
    if (!material || !mesh.current) return;
    const u = material.uniforms;
    u.uTime.value = s.clock.elapsedTime;
    u.uReveal.value = stage.title;
    u.uRevealSub.value = stage.titleSub;
    u.uFlash.value = stage.flash;
    u.uLum.value = Math.min(1.4, stage.exposure * 1.15 + stage.flash * 0.9);
    u.uDim.value = stage.titleDim * (1 - stage.welcome * 0.55);
    u.uRed.value = stage.red;
    u.uWhite.value = stage.white;
    u.uLight.value.set(
      1 + pointer.sx * 1.2 + Math.sin(s.clock.elapsedTime * 0.35) * 0.3,
      0.7 + pointer.sy * 0.7,
    );

    // Fit to the viewport: ~84% of the visible width at the plane's depth in the
    // login composition (it bleeds under the form on wide screens by design).
    const cam = s.camera;
    const dist = Math.abs(cam.position.z - TITLE_Z);
    const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(38 / 2));
    const visW = visH * (size.width / size.height);
    const target = Math.min(visW * 0.9, visH * 1.5 * tex.aspect * 0.52);
    const w = THREE.MathUtils.lerp(26, target, stage.layout);
    mesh.current.scale.set(w, w / tex.aspect, 1);
    const portrait = size.width / size.height < 0.9;
    mesh.current.position.set(
      THREE.MathUtils.lerp(0, portrait ? 0 : 0.2, stage.layout) + cam.position.x * stage.layout * 0.0,
      THREE.MathUtils.lerp(0.4, portrait ? 1.3 : 0.9, stage.layout),
      TITLE_Z,
    );
  });

  if (!material) return null;
  return (
    <mesh ref={mesh} renderOrder={3} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
