export const TIERS = {
  high: { name: 'high', dpr: [1, 2], antialias: true, fbmOct: 5, buildings: 90, fogLayers: 7, particles: 900, shards: 46 },
  medium: { name: 'medium', dpr: [1, 1.5], antialias: true, fbmOct: 4, buildings: 60, fogLayers: 3, particles: 550, shards: 28 },
  low: { name: 'low', dpr: 1, antialias: false, fbmOct: 3, buildings: 36, fogLayers: 2, particles: 260, shards: 14 },
};

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function detectTier() {
  const forced = new URLSearchParams(window.location.search).get('q');
  if (forced && TIERS[forced]) return TIERS[forced];
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 760;
  const mem = navigator.deviceMemory || 8;
  const cores = navigator.hardwareConcurrency || 8;
  if (mem <= 2 || cores <= 2) return TIERS.low;
  if (mobile) return mem <= 4 ? TIERS.low : TIERS.medium;
  if (mem <= 4 || cores <= 4) return TIERS.medium;
  return TIERS.high;
}
