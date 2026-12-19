import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { stage, pointer } from '../lib/stage';
import { prefersReducedMotion } from '../lib/quality';

const ease = (t) => t * t * (3 - 2 * t);

/**
 * Where the camera sits in the login composition so the mask lands in the
 * free left area, next to the form panel (desktop) or above it (mobile).
 */
export function gateComposition(width, height, fovDeg) {
  const aspect = width / height;
  const portrait = aspect < 0.95 || width < 760;
  const z = portrait ? 13.5 : aspect < 1.4 ? 12.6 : 11.2;
  const halfH = z * Math.tan(THREE.MathUtils.degToRad(fovDeg / 2));
  const halfW = halfH * aspect;
  if (portrait) {
    // mask in the upper half
    return { x: 0, y: -halfH * 0.44 + 0.1, z, portrait };
  }
  const panelW = Math.min(500, Math.max(380, width * 0.33)) + 90;
  const freeCenter = (width - panelW) / 2; // px from the left edge
  const ndcX = (freeCenter / width) * 2 - 1; // negative
  return { x: -ndcX * halfW, y: 0.15, z, portrait };
}

export default function CameraRig() {
  const { camera, size } = useThree();
  const reduced = prefersReducedMotion();
  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();

  useFrame((state, dt) => {
    // smooth pointer
    const k = Math.min(1, dt * 5);
    pointer.sx += (pointer.x - pointer.sx) * k;
    pointer.sy += (pointer.y - pointer.sy) * k;

    const t = state.clock.elapsedTime;
    const L = ease(THREE.MathUtils.clamp(stage.layout, 0, 1));
    const W = ease(THREE.MathUtils.clamp(stage.welcome, 0, 1));
    const gate = gateComposition(size.width, size.height, 38);

    // 1. cinematic path
    const sway = reduced ? 0 : Math.sin(t * 0.21) * 0.8 * (1 - L);
    const intro = pos.set(stage.camX + sway, stage.camY + (reduced ? 0 : Math.sin(t * 0.33) * 0.12), stage.camZ);

    // 2. login composition
    const gx = gate.x;
    const gy = gate.y + stage.camY * 0; // gate y fixed
    pos.set(
      THREE.MathUtils.lerp(intro.x, gx, L),
      THREE.MathUtils.lerp(intro.y, gy, L),
      THREE.MathUtils.lerp(intro.z, gate.z, L),
    );

    // 3. welcome: centre the mask & push in
    pos.x = THREE.MathUtils.lerp(pos.x, 0, W);
    pos.y = THREE.MathUtils.lerp(pos.y, gate.portrait ? gy : 0.35, W);
    pos.z = THREE.MathUtils.lerp(pos.z, gate.portrait ? gate.z : 9.4, W);

    // pointer parallax (3D)
    const par = reduced ? 0 : 1;
    pos.x += pointer.sx * 0.55 * par * (0.35 + 0.65 * L);
    pos.y += pointer.sy * 0.32 * par * (0.35 + 0.65 * L);

    // camera shake (easter egg / vault slam)
    if (stage.shake > 0.001 && !reduced) {
      pos.x += (Math.random() - 0.5) * stage.shake * 0.35;
      pos.y += (Math.random() - 0.5) * stage.shake * 0.35;
    }
    camera.position.copy(pos);

    // look target follows the camera laterally so the mask keeps its screen position
    look.set(pos.x - pointer.sx * 0.5 * par * L, THREE.MathUtils.lerp(stage.lookY, 0.05, L), 0);
    camera.lookAt(look);

    if (Math.abs(camera.fov - stage.fov) > 0.01) {
      camera.fov = stage.fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
