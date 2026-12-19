import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { stage, pointer } from '../lib/stage';
import { prefersReducedMotion } from '../lib/quality';
import { makeBrushedTexture, makeGlowTexture } from './textures';
import { audio } from '../lib/audio';

const mirror = (pts) => pts.map(([x, y]) => [-x, y]);

function polyShape(pts) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

// Right-hand half of the faceplate outline (top → chin). Mirrored for the left.
const HALF = [
  [0.0, 2.15], [0.95, 2.05], [1.48, 1.7], [1.68, 1.1], [1.62, 0.3], [1.5, -0.4],
  [1.2, -1.1], [0.78, -1.72], [0.36, -2.08], [0.0, -2.2],
];
const EYE_R = [[0.26, 0.46], [1.22, 0.78], [1.36, 0.5], [0.44, 0.16]];

function buildPlate() {
  const right = HALF.slice(0, -1);
  const left = mirror(HALF).reverse();
  const outline = [...right, HALF[HALF.length - 1], ...left.slice(1)];
  const shape = polyShape(outline);
  shape.holes.push(polyShape(EYE_R), polyShape(mirror(EYE_R).reverse()));
  shape.holes.push(polyShape([[-0.13, -0.05], [0.13, -0.05], [0, -0.78]]));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.17);
  geo.computeVertexNormals();
  return geo;
}

function buildBrow() {
  const s = polyShape([[-1.6, 1.0], [-1.25, 1.3], [0, 1.52], [1.25, 1.3], [1.6, 1.0], [1.2, 0.9], [0, 1.08], [-1.2, 0.9]]);
  return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 });
}

/** Original angular obsidian-and-titanium war mask, hooded, with emerald eye slits. */
export default function Mask() {
  const group = useRef();
  const rig = useRef();
  const eyeLight = useRef();
  const keyLight = useRef();
  const rimLight = useRef();
  const glowL = useRef();
  const glowR = useRef();
  const reduced = useMemo(() => prefersReducedMotion(), []);

  const assets = useMemo(() => {
    const rough = makeBrushedTexture();
    const metal = new THREE.MeshStandardMaterial({
      color: 0x9aa7a9, metalness: 1, roughness: 0.34, roughnessMap: rough, flatShading: true, envMapIntensity: 1.5,
    });
    const dark = new THREE.MeshStandardMaterial({
      color: 0x1b2224, metalness: 1, roughness: 0.42, roughnessMap: rough, flatShading: true, envMapIntensity: 1.2,
    });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x040807, metalness: 0.1, roughness: 0.95, flatShading: true });
    const eyeShape = polyShape(EYE_R);
    return {
      rough, metal, dark, cloth,
      plate: buildPlate(),
      brow: buildBrow(),
      eyeR: new THREE.ShapeGeometry(eyeShape),
      eyeL: new THREE.ShapeGeometry(polyShape(mirror(EYE_R).reverse())),
      glowTex: makeGlowTexture(),
      eyeMat: new THREE.MeshBasicMaterial({ color: 0x00ff88, toneMapped: false, side: THREE.DoubleSide }),
    };
  }, []);

  useEffect(
    () => () => {
      Object.values(assets).forEach((a) => a?.dispose?.());
    },
    [assets],
  );

  const rivets = useMemo(() => {
    const out = [];
    [[1.38, 1.2], [1.52, 0.1], [1.3, -0.55], [1.0, -1.2], [0.6, 1.85], [0.2, -1.8]].forEach(([x, y]) => {
      out.push([x, y]);
      if (x > 0.3) out.push([-x, y]);
    });
    return out;
  }, []);

  const hover = useRef(false);
  const lastClick = useRef(0);

  // Easter egg: click the mask → shockwave.
  const onClick = () => {
    const now = performance.now();
    if (now - lastClick.current < 1600) return;
    lastClick.current = now;
    audio.boom();
    gsap.timeline()
      .to(stage, { burst: 1, flash: 0.9, shake: 1, duration: 0.18, ease: 'power3.out' })
      .to(stage, { flash: 0, shake: 0, duration: 0.9, ease: 'power2.out' }, 0.18)
      .to(stage, { burst: 0, duration: 1.8, ease: 'power2.inOut' }, 0.2);
  };

  useFrame((s, dt) => {
    const g = group.current;
    if (!g) return;
    const t = s.clock.elapsedTime;
    const L = stage.maskLight;
    const eye = stage.eye;

    s.scene.environmentIntensity = 0.04 + 0.96 * L;
    assets.metal.envMapIntensity = 1.5 * (0.3 + L) + stage.flash * 2.5;
    assets.dark.envMapIntensity = 1.2 * (0.3 + L) + stage.flash * 2;

    const flick = reduced ? 1 : 0.9 + 0.1 * Math.sin(t * 23) * Math.sin(t * 7.3);
    const e = eye * flick;
    assets.eyeMat.color.setRGB(0, 1 * e * 1.6, 0.53 * e * 1.6);
    eyeLight.current.intensity = 14 * e + stage.flash * 10;
    const redMix = stage.red;
    eyeLight.current.color.setRGB(redMix, 1 - redMix * 0.9, 0.53 * (1 - redMix));
    if (redMix > 0.01) assets.eyeMat.color.setRGB(1.6 * e * redMix + 0, (1 - redMix) * 1.6 * e, 0.05);
    [glowL, glowR].forEach((r) => {
      r.current.material.opacity = Math.min(1, e * 0.9);
      r.current.material.color.setRGB(redMix, 1 - redMix * 0.85, 0.6 * (1 - redMix));
    });

    // pointer-reactive lights
    keyLight.current.position.set(pointer.sx * 7, pointer.sy * 5 + 1.5, 6.5);
    keyLight.current.intensity = (30 + (hover.current ? 20 : 0)) * L + stage.flash * 60;
    rimLight.current.intensity = 55 * L * (0.7 + 0.3 * Math.sin(t * 0.6));

    // head tracking + idle float
    const W = stage.welcome;
    const k = Math.min(1, dt * 4);
    const ty = pointer.sx * 0.42 + (reduced ? 0 : Math.sin(t * 0.4) * 0.05);
    const tx = -pointer.sy * 0.24 + (reduced ? 0 : Math.sin(t * 0.5) * 0.02);
    rig.current.rotation.y += (ty - rig.current.rotation.y) * k;
    rig.current.rotation.x += (tx - rig.current.rotation.x) * k;
    g.position.y = (reduced ? 0 : Math.sin(t * 0.7) * 0.08) - W * 0.1;
    const sc = 1 + W * 0.12 + stage.burst * 0.06;
    g.scale.setScalar(sc * (0.55 + 0.45 * Math.min(1, L * 1.6 + 0.0)));
    g.visible = L > 0.002 || eye > 0.002;
  });

  return (
    <group ref={group} onPointerOver={() => { hover.current = true; document.body.style.cursor = 'crosshair'; }} onPointerOut={() => { hover.current = false; document.body.style.cursor = ''; }} onClick={onClick}>
      <group ref={rig}>
        {/* faceplate */}
        <mesh geometry={assets.plate} material={assets.metal} />
        <mesh geometry={assets.brow} material={assets.dark} position={[0, 0, 0.17]} />
        {/* cheek vents */}
        {[1, -1].map((sx) =>
          [0, 1, 2].map((i) => (
            <mesh key={sx + '-' + i} material={assets.dark} position={[sx * (1.12 - i * 0.1), -0.45 - i * 0.2, 0.22]} rotation={[0, 0, sx * -0.55]}>
              <boxGeometry args={[0.5, 0.045, 0.1]} />
            </mesh>
          )),
        )}
        {/* mouth grille */}
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} material={assets.dark} position={[(i - 4) * 0.13, -1.38 - Math.abs(i - 4) * 0.045, 0.22]}>
            <boxGeometry args={[0.045, 0.5 - Math.abs(i - 4) * 0.025, 0.08]} />
          </mesh>
        ))}
        {/* nose ridge */}
        <mesh material={assets.dark} position={[0, 0.1, 0.24]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.07, 0.8, 0.07]} />
        </mesh>
        {/* rivets */}
        {rivets.map(([x, y], i) => (
          <mesh key={i} material={assets.dark} position={[x, y, 0.27]}>
            <sphereGeometry args={[0.06, 8, 6]} />
          </mesh>
        ))}

        {/* emerald eyes: glow sits just behind the plate, visible through the slits */}
        <mesh geometry={assets.eyeR} material={assets.eyeMat} position={[0, 0, -0.1]} />
        <mesh geometry={assets.eyeL} material={assets.eyeMat} position={[0, 0, -0.1]} />
        <sprite ref={glowR} position={[0.82, 0.5, 0.42]} scale={[1.9, 1.2, 1]} renderOrder={8}>
          <spriteMaterial map={assets.glowTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} toneMapped={false} />
        </sprite>
        <sprite ref={glowL} position={[-0.82, 0.5, 0.42]} scale={[1.9, 1.2, 1]} renderOrder={8}>
          <spriteMaterial map={assets.glowTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} toneMapped={false} />
        </sprite>

        {/* hood / cowl */}
        <mesh material={assets.cloth} position={[0, 0.1, -1.15]} scale={[2.35, 2.9, 1.7]}>
          <sphereGeometry args={[1, 14, 12]} />
        </mesh>
        <mesh material={assets.cloth} position={[0, 2.5, -1.2]} rotation={[0.15, 0, 0]} scale={[1.4, 1.6, 1.1]}>
          <coneGeometry args={[1, 1.8, 5]} />
        </mesh>
        <mesh material={assets.dark} position={[0, 0, -0.12]} scale={[1.28, 1.52, 1]} rotation={[0, 0, 0]}>
          <torusGeometry args={[1.5, 0.1, 6, 5, Math.PI * 2]} />
        </mesh>
        {/* shoulders */}
        <mesh material={assets.cloth} position={[0, -3.9, -0.9]} scale={[3.3, 1.9, 1.5]}>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
        {[1, -1].map((sx) => (
          <mesh key={sx} material={assets.metal} position={[sx * 2.9, -3.1, -0.5]} rotation={[0.3, 0, sx * -0.5]} scale={[1.2, 0.34, 1]}>
            <dodecahedronGeometry args={[1, 0]} />
          </mesh>
        ))}
      </group>

      <pointLight ref={eyeLight} position={[0, 0.4, 1.2]} distance={14} decay={2} color="#00ff88" />
      <pointLight ref={keyLight} position={[0, 1.5, 6.5]} distance={30} decay={2} color="#d9f3ff" />
      <pointLight ref={rimLight} position={[-5.5, 2, -3]} distance={26} decay={2} color="#00ff88" />
    </group>
  );
}
