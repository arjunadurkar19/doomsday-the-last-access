// Mutable per-frame state shared between GSAP (writes) and the 3D scene (reads).
// Plain objects on purpose: no React re-renders in the render loop.
export const DEFAULT_STAGE = {
  exposure: 0.03,
  flash: 0,
  seed: 1,
  boltX: 0,
  crack: 0,
  red: 0,
  white: 0,
  threat: 0,
  fogOpacity: 0.6,
  eye: 0,
  maskLight: 0,
  burst: 0,
  shake: 0,
  title: 0,
  titleSub: 0,
  titleDim: 1,
  portal: 0,
  portalDissolve: 0,
  portalFlash: 0,
  layout: 0,
  welcome: 0,
  camX: -3,
  camY: 0.4,
  camZ: 27,
  lookY: 0.3,
  fov: 38,
};

export const stage = { ...DEFAULT_STAGE };
export const resetStage = () => Object.assign(stage, DEFAULT_STAGE);

export const pointer = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0, active: false };
