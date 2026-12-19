// All GLSL lives here. Fragment shaders that use fbm are factories taking the octave count (quality tier).

const COMMON = /* glsl */ `
float hash11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){
  float a = .5, s = 0.;
  for (int i = 0; i < OCT; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; }
  return s;
}
const vec3 EMERALD = vec3(0.0, 1.0, 0.53);
const vec3 DEEP = vec3(0.0, 0.32, 0.2);
// voronoi edge distance (cracks)
float crackField(vec2 p){
  vec2 n = floor(p), f = fract(p);
  float md = 8.; vec2 mg, mr;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
    vec2 g = vec2(float(i), float(j));
    vec2 o = hash22(n + g);
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < md){ md = d; mr = r; mg = g; }
  }
  md = 8.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++){
    vec2 g = mg + vec2(float(i), float(j));
    vec2 o = hash22(n + g);
    vec2 r = g + o - f;
    if (dot(mr - r, mr - r) > .00001) md = min(md, dot(.5 * (mr + r), normalize(r - mr)));
  }
  return md;
}
`;

const defOct = (oct) => `#define OCT ${Math.max(2, oct | 0)}\n`;
const head = `precision highp float;\n`;

/* ------------------------------------------------------------------ BACKDROP */
export const backdropVert = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

export const backdropFrag = (oct) =>
  head +
  defOct(oct) +
  /* glsl */ `
uniform float uTime, uAspect, uFlash, uSeed, uBoltX, uCrack, uLum, uRed, uWhite, uTension;
uniform vec2 uParallax;
varying vec2 vUv;
${COMMON}

float bolt(vec2 p, float x0, float seed, float width){
  // jagged vertical path from the top of the frame
  float y = p.y;
  float dx = (fbm(vec2(y * 5. + seed * 13., seed)) - .5) * .5 + (fbm(vec2(y * 17. + seed, seed * 3.)) - .5) * .12;
  float path = x0 + dx * (.4 + (1. - y) * .9) + (y - 1.) * .08 * sin(seed * 9.);
  float d = abs(p.x - path);
  float core = exp(-d * d / (width * width));
  float glow = exp(-d * 9.) * .35;
  return (core * 1.4 + glow) * smoothstep(-.3, .9, y);
}

void main(){
  vec2 uv = vUv;
  vec2 p = vec2((uv.x - .5) * uAspect, uv.y);
  vec2 par = uParallax * vec2(.02, .012);

  // storm clouds
  float t = uTime * .02;
  float c1 = fbm(vec2(p.x * .9 + t, p.y * 1.7 - t * .4) + par * 2.);
  float c2 = fbm(vec2(p.x * 2.1 - t * 1.6, p.y * 3.0) + c1 * 1.3);
  float clouds = smoothstep(.25, .85, mix(c1, c2, .55));

  vec3 sky = mix(vec3(.004, .012, .01), vec3(.01, .05, .04), pow(uv.y, 1.3));
  sky += vec3(0., .035, .02) * clouds * (.4 + uv.y);
  // horizon glow behind the city
  sky += EMERALD * .06 * exp(-pow((uv.y - .28) * 5., 2.)) * (.5 + uTension);

  // lightning
  float f = uFlash;
  float b = bolt(p, uBoltX * uAspect * .5, uSeed, .006 + .004 * f);
  b += .55 * bolt(p, uBoltX * uAspect * .5 + .35, uSeed + 2.7, .004) * step(.4, hash11(uSeed));
  vec3 boltCol = mix(EMERALD, vec3(.85, 1., .95), clamp(b * .6, 0., 1.));
  vec3 col = sky + sky * clouds * f * 9.;
  col += boltCol * b * f * 1.8;
  col += EMERALD * f * .18 * (.4 + clouds);

  // dimensional cracks spreading from the centre
  vec2 cp = (uv - vec2(.5, .52)) * vec2(uAspect, 1.);
  float cr = length(cp);
  float warp = (fbm(cp * 4. + uSeed) - .5) * .25;
  float cf = crackField((cp + warp * cp) * 5.5);
  float line = smoothstep(.05, .0, cf) * smoothstep(uCrack * 1.15, uCrack * .35, cr);
  float cglow = smoothstep(.22, .0, cf) * smoothstep(uCrack * 1.2, uCrack * .2, cr) * .4;
  col += (EMERALD * line * 2.2 + DEEP * cglow * 2.) * (.4 + .6 * uCrack);
  col += vec3(.75, 1., .9) * line * line * .6;

  // tension vignette
  float v = smoothstep(1.2, .25, length((uv - .5) * vec2(uAspect * .8, 1.)));
  col *= mix(.55, 1., v);

  col = mix(col, col.gbb * vec3(1.6, .2, .2) + vec3(.06, 0., 0.), uRed);
  col += vec3(uWhite);
  col *= uLum;
  gl_FragColor = vec4(col, 1.);
}`;

/* ---------------------------------------------------------------------- CITY */
export const cityVert = /* glsl */ `
attribute float aSeed;
varying vec3 vWorld;
varying vec3 vN;
varying vec3 vLocal;
varying float vSeed;
void main(){
  mat4 M = modelMatrix * instanceMatrix;
  vec4 wp = M * vec4(position, 1.);
  vWorld = wp.xyz;
  mat3 R = mat3(normalize(M[0].xyz), normalize(M[1].xyz), normalize(M[2].xyz));
  vN = normalize(R * normal);
  vec3 sc = vec3(length(M[0].xyz), length(M[1].xyz), length(M[2].xyz));
  vLocal = position * sc;
  vSeed = aSeed;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const cityFrag = (oct) =>
  head +
  defOct(oct) +
  /* glsl */ `
uniform float uTime, uFlash, uCrack, uLum, uRed, uWhite, uWindows;
varying vec3 vWorld; varying vec3 vN; varying vec3 vLocal; varying float vSeed;
${COMMON}
void main(){
  vec3 n = normalize(vN);
  float side = 1. - abs(n.y);
  // procedural window grid on vertical faces
  vec2 wuv = abs(n.x) > abs(n.z) ? vLocal.zy : vLocal.xy;
  vec2 cell = floor(wuv * vec2(1.1, .8) + vSeed * 40.);
  vec2 fc = fract(wuv * vec2(1.1, .8));
  float rnd = hash21(cell + vSeed * 91.);
  float on = step(.935, rnd) * step(.12, fc.x) * step(fc.x, .8) * step(.2, fc.y) * step(fc.y, .75);
  float flick = .75 + .25 * sin(uTime * (2. + rnd * 6.) + rnd * 40.);
  vec3 win = mix(EMERALD, vec3(.7, 1., .85), step(.985, rnd)) * on * flick * uWindows * side;

  // concrete / obsidian grime
  float grime = fbm(vLocal.xy * .6 + vSeed * 7.);
  vec3 base = mix(vec3(.012, .02, .018), vec3(.05, .07, .065), grime);
  // lightning key light from above-left + emerald crack-light from the street
  vec3 L = normalize(vec3(-.4, .8, .45));
  float diff = max(dot(n, L), 0.);
  vec3 col = base * (.35 + diff * uFlash * 14.);
  col += EMERALD * uFlash * .12 * (.2 + side);
  col += EMERALD * .05 * (1. - smoothstep(-4.4, 6., vWorld.y)) * (.3 + uCrack);
  col += win;

  // atmospheric fog bake
  float dist = length(vWorld - cameraPosition);
  float fogF = 1. - exp(-dist * .018);
  vec3 fogC = vec3(.008, .05, .035) + EMERALD * uFlash * .08;
  col = mix(col, fogC, fogF);

  col = mix(col, col.gbb * vec3(1.6, .2, .2) + vec3(.05, 0., 0.), uRed);
  col += vec3(uWhite);
  col *= uLum;
  gl_FragColor = vec4(col, 1.);
}`;

export const groundVert = /* glsl */ `
varying vec3 vWorld;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const groundFrag =
  head +
  defOct(4) +
  /* glsl */ `
uniform float uTime, uFlash, uCrack, uLum, uRed, uWhite;
varying vec3 vWorld;
${COMMON}
void main(){
  vec2 p = vWorld.xz;
  float wet = fbm(p * .08);
  vec3 col = mix(vec3(.006, .012, .011), vec3(.03, .05, .045), wet);
  // cracks of emerald light running down the street
  float cf = crackField(p * .09);
  float line = smoothstep(.045, .0, cf);
  float near = exp(-abs(p.x) * .07) * smoothstep(-90., 10., p.y);
  col += EMERALD * line * (.25 + uCrack * 1.4) * near;
  col += DEEP * smoothstep(.3, .0, cf) * .25 * near * uCrack;
  // wet sheen reflecting the lightning
  vec3 V = normalize(cameraPosition - vWorld);
  float sheen = pow(1. - max(V.y, 0.), 3.);
  col += EMERALD * sheen * uFlash * .5 * wet;
  float dist = length(vWorld - cameraPosition);
  float fogF = 1. - exp(-dist * .016);
  col = mix(col, vec3(.008, .05, .035) + EMERALD * uFlash * .08, fogF);
  col = mix(col, col.gbb * vec3(1.6, .2, .2) + vec3(.05, 0., 0.), uRed);
  col += vec3(uWhite);
  col *= uLum;
  gl_FragColor = vec4(col, 1.);
}`;

/* ----------------------------------------------------------------------- FOG */
export const fogVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

export const fogFrag = (oct) =>
  head +
  defOct(oct) +
  /* glsl */ `
uniform float uTime, uOpacity, uFlash, uLum, uSeed, uSpeed, uEye, uRed;
uniform vec3 uColor;
varying vec2 vUv;
${COMMON}
void main(){
  vec2 p = vUv * vec2(4., 1.6);
  p.x += uTime * uSpeed * 6.;
  float n = fbm(p * 1.3 + uSeed * 10.);
  float n2 = fbm(p * 2.4 - vec2(uTime * uSpeed * 3., uSeed) + n);
  float d = smoothstep(.32, .85, mix(n, n2, .5));
  vec2 e = abs(vUv - .5) * 2.;
  float edge = (1. - pow(e.x, 3.)) * (1. - pow(e.y, 2.));
  float a = d * edge * uOpacity;
  vec3 col = uColor * 3. + EMERALD * uFlash * .5;
  col += EMERALD * uEye * .22 * exp(-length(vUv - .5) * 5.) ;
  col = mix(col, vec3(.5, .02, .02), uRed * .8);
  gl_FragColor = vec4(col * uLum, a);
}`;

/* ------------------------------------------------------------------ PARTICLES */
export const particleVert = /* glsl */ `
attribute float aSeed;
attribute float aSize;
uniform float uTime, uPx, uBurst, uSpeedMul;
uniform vec3 uMouse, uRange;
varying float vA;
varying float vSeed;
void main(){
  vec3 p = position;
  float t = uTime * uSpeedMul;
  p.y = mod(p.y + 6. + t * (.25 + aSeed * .6), uRange.y) - 6.;
  p.x += sin(t * (.2 + aSeed * .4) + aSeed * 40.) * 1.2;
  p.z += cos(t * .15 + aSeed * 20.) * .8;
  vec3 d = p - uMouse;
  float f = smoothstep(3.2, 0., length(d));
  p += normalize(d + .001) * f * 1.8;
  p += normalize(p + vec3(0., 0., 3.)) * uBurst * (8. + aSeed * 22.);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uPx * 38. / max(-mv.z, .5), 1., 26.);
  vA = (.35 + .65 * fract(aSeed * 17. + t * .2)) * smoothstep(-6., -3., p.y) * smoothstep(12., 8., p.y);
  vSeed = aSeed;
}`;

export const particleFrag = /* glsl */ `
precision highp float;
uniform float uLum, uRed, uWhite, uOpacity;
varying float vA; varying float vSeed;
void main(){
  vec2 c = gl_PointCoord - .5;
  float d = length(c);
  float a = smoothstep(.5, .0, d);
  a = a * a;
  vec3 col = mix(vec3(0., 1., .53), vec3(.7, 1., .9), step(.9, vSeed));
  col = mix(col, vec3(1., .12, .08), uRed);
  col += uWhite;
  gl_FragColor = vec4(col * uLum, a * vA * uOpacity);
}`;

/* --------------------------------------------------------------------- TITLE */
export const titleVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

export const titleFrag = (oct) =>
  head +
  defOct(oct) +
  /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uTexel, uLight;
uniform float uTime, uReveal, uRevealSub, uFlash, uLum, uDim, uRed, uWhite, uSplit;
varying vec2 vUv;
${COMMON}
float A(vec2 uv){ return texture2D(uMap, uv).a; }
void main(){
  float a = A(vUv);
  bool sub = vUv.y < .26;
  float prog = sub ? uRevealSub : uReveal;
  float n = fbm(vUv * vec2(18., 6.) + uTime * .05);
  float x = sub ? vUv.x : vUv.x;
  float thr = prog * 1.35 - .2;
  float vis = smoothstep(thr, thr - .12, x + n * .12);
  float edge = smoothstep(.0, .06, thr - x - n * .12 + .06) * (1. - smoothstep(.06, .16, thr - x - n * .12 + .06));
  if (a < .004 && edge < .004) discard;

  // fake bevel from the alpha field
  float k = 5.;
  vec2 o = uTexel * k;
  float gx = A(vUv + vec2(o.x, 0.)) - A(vUv - vec2(o.x, 0.));
  float gy = A(vUv + vec2(0., o.y)) - A(vUv - vec2(0., o.y));
  vec3 N = normalize(vec3(-gx * 1.8, -gy * 1.8, .55));
  vec3 L = normalize(vec3(uLight - .5, .8));
  float diff = max(dot(N, L), 0.);
  vec3 H = normalize(L + vec3(0., 0., 1.));
  float spec = pow(max(dot(N, H), 0.), 40.);

  // brushed titanium streaks
  float brush = vnoise(vec2(vUv.x * 520., vUv.y * 10.)) * .6 + vnoise(vec2(vUv.x * 130., vUv.y * 4.)) * .4;
  float grad = mix(.35, .95, smoothstep(.0, 1., vUv.y * 1.1));
  vec3 ti = vec3(.45, .5, .52) * (.5 + brush * .8) * grad;
  vec3 col = ti * (.25 + diff * 1.1) + spec * vec3(.8, 1., .9) * 1.2;
  col += EMERALD * (1. - smoothstep(.0, .5, a)) * .35; // soft emerald rim
  col += EMERALD * uFlash * .5 * a;
  col += EMERALD * edge * 2.2;
  col = mix(col, col.gbb * vec3(1.6, .2, .2), uRed);
  col += vec3(uWhite);
  float alpha = (a * vis + edge * .8 * step(.004, a + .01)) * uDim;
  gl_FragColor = vec4(col * uLum, alpha);
}`;

/* -------------------------------------------------------------------- PORTAL */
export const portalVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export const portalFrag = (oct) =>
  head +
  defOct(oct) +
  /* glsl */ `
uniform float uTime, uAspect, uRadius, uDissolve, uFlash;
varying vec2 vUv;
${COMMON}
void main(){
  vec2 p = (vUv - .5) * 2.;
  p.x *= uAspect;
  float r = length(p);
  float ang = atan(p.y, p.x);

  float R = uRadius * 2.9;
  float wob = (fbm(vec2(ang * 2.2 + uTime * .6, uTime * .4)) - .5) * .35 * min(1., uRadius * 3.);
  float Rw = R * (1. + wob * .3) + wob * .1;
  float inside = smoothstep(.0, .03, Rw - r);
  float ring = exp(-pow((r - Rw) * 14., 2.)) * step(.001, uRadius);
  float halo = exp(-max(r - Rw, 0.) * 3.5) * step(.001, uRadius) * .5;

  // swirling tunnel
  float sw = ang + 3.2 / (r + .35) - uTime * 1.4;
  float tun = fbm(vec2(sw * 1.4, 1.6 / (r + .12) - uTime * .9));
  float rings = .5 + .5 * sin(8. / (r + .2) - uTime * 4.);
  float core = exp(-r * 2.2 / max(uRadius, .05));
  vec3 col = mix(vec3(0., .03, .02), EMERALD, smoothstep(.25, .85, tun)) * (.5 + rings * .6);
  col += vec3(.8, 1., .9) * core * .9;
  col += vec3(.7, 1., .85) * ring * 2.2 + EMERALD * halo;
  col *= inside + (1. - inside) * 0.;
  float alpha = clamp(inside + ring + halo * .4, 0., 1.);

  // burn-away dissolve
  float dn = fbm(p * 2.6 + vec2(0., uTime * .2));
  float lim = uDissolve * 1.25;
  float burn = smoothstep(lim - .06, lim, dn);
  float edge = smoothstep(lim - .14, lim - .02, dn) * (1. - burn) * step(.001, uDissolve);
  alpha *= burn;
  col += (EMERALD * 2.4 + vec3(.5)) * edge * inside;
  alpha = max(alpha, edge * inside);

  col += vec3(uFlash);
  alpha = max(alpha, clamp(uFlash, 0., 1.));
  gl_FragColor = vec4(col, alpha);
}`;
