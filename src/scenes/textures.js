import * as THREE from 'three';

// Deterministic PRNG (so the skyline / shards are identical every load).
export function mulberry(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Giant "DOOMSDAY" + subtitle drawn on a canvas; only the alpha channel is used by the shader. */
export async function makeTitleTexture() {
  const w = 2048;
  const h = 512;
  try {
    await Promise.all([document.fonts.load('800 300px Oxanium'), document.fonts.load('600 60px Oxanium')]);
  } catch {
    /* fall back to system font */
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = '800 330px Oxanium, "Arial Black", sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '18px';
  // fit width
  let m = g.measureText('DOOMSDAY');
  const maxW = w * 0.94;
  if (m.width > maxW) {
    const s = maxW / m.width;
    g.font = `800 ${Math.floor(330 * s)}px Oxanium, "Arial Black", sans-serif`;
  }
  g.fillText('DOOMSDAY', w / 2, 345);
  g.font = '600 62px Oxanium, Arial, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '58px';
  g.fillText('THE LAST ACCESS', w / 2 + 29, 470);

  const texture = new THREE.CanvasTexture(c);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  return { texture, w, h, aspect: w / h };
}

/** Brushed-metal roughness map. */
export function makeBrushedTexture(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#777';
  g.fillRect(0, 0, size, size);
  const rnd = mulberry(7);
  for (let i = 0; i < 2600; i++) {
    const v = 90 + rnd() * 110;
    g.strokeStyle = `rgba(${v},${v},${v},${0.18 + rnd() * 0.25})`;
    g.lineWidth = 0.6 + rnd();
    const y = rnd() * size;
    const x = rnd() * size;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 30 + rnd() * 180, y + (rnd() - 0.5) * 2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Soft radial glow sprite. */
export function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(120,255,190,0.6)');
  gr.addColorStop(1, 'rgba(0,255,136,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
