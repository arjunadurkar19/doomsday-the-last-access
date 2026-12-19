import gsap from 'gsap';
import { stage, resetStage } from './stage';
import { audio } from './audio';

export const INTRO_DURATION = 12;

export const FINAL = {
  exposure: 1, flash: 0, crack: 0.6, red: 0, white: 0, threat: 0.25, fogOpacity: 1, eye: 1, maskLight: 1,
  burst: 0, shake: 0, title: 1, titleSub: 1, titleDim: 1, portal: 1, portalDissolve: 1, portalFlash: 0,
  layout: 1, camX: 0, camY: 0.4, camZ: 12, lookY: 0.05, fov: 38,
};

/** One lightning strike: sets a new bolt position and strobes the flash value. */
export function strike(at, tl, { x, big = false, sound = true }) {
  tl.call(
    () => {
      stage.seed = Math.random() * 50 + 1;
      stage.boltX = x ?? (Math.random() - 0.5) * 1.6;
      if (sound) big ? audio.thunder(true) : audio.thunder(false);
    },
    null,
    at,
  );
  const peak = big ? 1 : 0.7;
  tl.to(stage, { flash: peak, duration: 0.05, ease: 'none' }, at)
    .to(stage, { flash: 0.15, duration: 0.07 }, at + 0.05)
    .to(stage, { flash: peak * 0.85, duration: 0.04 }, at + 0.12)
    .to(stage, { flash: 0, duration: big ? 0.9 : 0.5, ease: 'power2.out' }, at + 0.16);
}

/**
 * The 12-second opening sequence. Callbacks:
 *   onCaption(text|null)   — on-screen lines
 *   onGate()               — time to slide in the login panel
 *   onComplete()
 */
export function buildIntro({ onCaption, onGate, onComplete }) {
  resetStage();
  const tl = gsap.timeline({ paused: true, onComplete });

  // exposure / ambience
  tl.to(stage, { exposure: 0.35, duration: 1.6, ease: 'power1.in' }, 0)
    .to(stage, { exposure: 0.8, duration: 3.6, ease: 'power1.inOut' }, 1.6)
    .to(stage, { exposure: 1, duration: 2.4, ease: 'power1.out' }, 8.8)
    .to(stage, { fogOpacity: 1, duration: 4, ease: 'none' }, 0);

  // camera: slow dolly in with a lateral drift, then dive at the portal
  tl.to(stage, { camZ: 17, camX: 0, camY: 0.2, duration: 6.4, ease: 'power2.inOut' }, 0)
    .to(stage, { camZ: 10.2, camY: 0.1, duration: 1.7, ease: 'power3.in' }, 7.1)
    .to(stage, { camZ: 12, camY: 0.4, duration: 2.6, ease: 'power3.out' }, 8.8)
    .to(stage, { fov: 52, duration: 1.7, ease: 'power3.in' }, 7.1)
    .to(stage, { fov: 38, duration: 2.2, ease: 'power3.out' }, 8.8);

  // lightning
  strike(0.8, tl, { x: -0.55 });
  strike(2.0, tl, { x: 0.7 });
  strike(3.5, tl, { x: 0.05, big: true });
  strike(5.3, tl, { x: -0.3 });
  strike(6.6, tl, { x: 0.4, big: true });

  // dimensional crack spreads
  tl.to(stage, { crack: 0.85, duration: 4.6, ease: 'power1.in' }, 2.2)
    .to(stage, { threat: 1, duration: 4, ease: 'power1.in' }, 2.6);

  // mask reveal
  tl.to(stage, { maskLight: 1, duration: 2.2, ease: 'power2.out' }, 3.5)
    .to(stage, { eye: 1, duration: 0.25, ease: 'power4.out' }, 5.0)
    .call(() => audio.crackle(), null, 5.0)
    .to(stage, { flash: 0.5, duration: 0.06 }, 5.0)
    .to(stage, { flash: 0, duration: 0.6 }, 5.06);

  // title
  tl.to(stage, { title: 1, duration: 2.2, ease: 'power2.inOut' }, 4.6)
    .to(stage, { titleSub: 1, duration: 1.1, ease: 'power2.out' }, 6.4);

  // captions
  tl.call(() => onCaption?.('SECTOR 7 // SIGNAL LOST'), null, 0.5)
    .call(() => onCaption?.('DIMENSIONAL BREACH DETECTED'), null, 3.0)
    .call(() => onCaption?.('ONE ACCESS REMAINS'), null, 5.2)
    .call(() => onCaption?.(null), null, 7.0);

  // portal opens, swallows the frame, burns away
  tl.call(() => audio.whoosh(), null, 6.7)
    .to(stage, { portal: 1, duration: 1.7, ease: 'power3.in' }, 7.1)
    .to(stage, { shake: 0.8, duration: 1.7, ease: 'power2.in' }, 7.1)
    .to(stage, { portalFlash: 1, duration: 0.18, ease: 'power2.in' }, 8.65)
    .call(() => audio.boom(), null, 8.8)
    .to(stage, { portalFlash: 0, duration: 0.6, ease: 'power2.out' }, 8.85)
    .to(stage, { shake: 0, duration: 0.8, ease: 'power2.out' }, 8.85)
    .to(stage, { layout: 1, duration: 2.6, ease: 'power3.inOut' }, 8.9)
    .to(stage, { portalDissolve: 1, duration: 2.3, ease: 'power1.inOut' }, 9.0)
    .to(stage, { threat: 0.25, crack: 0.6, duration: 2.4 }, 9.2);

  tl.call(() => onGate?.(), null, 10.5);
  tl.set({}, {}, INTRO_DURATION); // pad to exactly 12s
  return tl;
}

/** Skip: glide the whole stage to its final composition. */
export function skipIntro(tl, { onComplete, onCaption }) {
  tl?.kill();
  onCaption?.(null);
  gsap.killTweensOf(stage);
  stage.flash = 0.6;
  gsap.to(stage, { ...FINAL, duration: 0.9, ease: 'power2.inOut', onComplete });
  gsap.fromTo(stage, { flash: 0.7 }, { flash: 0, duration: 0.7, ease: 'power2.out', overwrite: false });
}

/** Ambient lightning while idling on the login screen. */
let stormTimer;
export function startStorm() {
  stopStorm();
  const loop = () => {
    const tl = gsap.timeline();
    strike(0, tl, { big: Math.random() < 0.25 });
    stormTimer = setTimeout(loop, 4500 + Math.random() * 6500);
  };
  stormTimer = setTimeout(loop, 3000);
}
export function stopStorm() {
  clearTimeout(stormTimer);
}

export function pulse(key, peak, rise = 0.12, fall = 0.8) {
  gsap.timeline().to(stage, { [key]: peak, duration: rise, ease: 'power2.out' }).to(stage, { [key]: 0, duration: fall, ease: 'power2.inOut' });
}

export function accessDenied() {
  audio.denied();
  const tl = gsap.timeline();
  tl.to(stage, { red: 1, flash: 0.5, shake: 1, duration: 0.1 })
    .to(stage, { shake: 0, flash: 0, duration: 0.6, ease: 'power2.out' }, 0.1)
    .to(stage, { red: 0, duration: 0.9, ease: 'power1.inOut' }, 1.2);
}

export function accessGranted() {
  audio.granted();
  const tl = gsap.timeline();
  tl.to(stage, { white: 0.15, flash: 0.8, duration: 0.12 })
    .to(stage, { white: 0, flash: 0, duration: 0.9, ease: 'power2.out' }, 0.12)
    .to(stage, { crack: 1, threat: 0, duration: 1.2 }, 0);
}

export function enterWelcome() {
  audio.vault();
  const tl = gsap.timeline();
  tl.to(stage, { welcome: 1, duration: 2.4, ease: 'power3.inOut' }, 0)
    .to(stage, { shake: 0.9, duration: 0.2 }, 0.6)
    .to(stage, { shake: 0, duration: 1.1 }, 0.8)
    .to(stage, { white: 0.35, duration: 0.2 }, 2.0)
    .to(stage, { white: 0, duration: 1.2 }, 2.2);
}

export function leaveWelcome() {
  gsap.to(stage, { welcome: 0, duration: 1.4, ease: 'power3.inOut' });
}
