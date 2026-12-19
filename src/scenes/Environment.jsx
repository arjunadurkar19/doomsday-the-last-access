import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

// Procedural studio-less environment: a dark vault with a few emissive strip
// lights (cool white + emerald). Baked once through PMREM so the metal has
// something moody to reflect — no HDRI file required.
export default function Environment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const env = new THREE.Scene();
    const room = new THREE.Mesh(
      new THREE.BoxGeometry(30, 20, 30),
      new THREE.MeshBasicMaterial({ color: 0x020504, side: THREE.BackSide }),
    );
    env.add(room);

    const panel = (w, h, color, k, pos, look) => {
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      mesh.position.set(...pos);
      mesh.lookAt(...look);
      env.add(mesh);
    };
    // cold key from above-left
    panel(9, 2.2, 0xcfe9ff, 9, [-6, 8, 4], [0, 0, 0]);
    // emerald rim from the back-right
    panel(2.2, 14, 0x00ff88, 11, [9, 1, -7], [0, 0, 0]);
    // emerald kicker low-left
    panel(7, 1.4, 0x00ff88, 6, [-8, -6, 5], [0, 0, 0]);
    // thin white strips
    panel(0.5, 12, 0xffffff, 12, [5, 2, 8], [0, 0, 0]);
    panel(0.4, 10, 0xaaffdd, 8, [-9, 1, -3], [0, 0, 0]);

    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(env, 0.035);
    scene.environment = rt.texture;
    scene.environmentIntensity = 1;

    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
      room.geometry.dispose();
      room.material.dispose();
    };
  }, [gl, scene]);

  return null;
}