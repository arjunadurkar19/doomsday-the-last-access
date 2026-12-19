# DOOMSDAY — THE LAST ACCESS
React + Vite + Three.js + React Three Fiber + GSAP.

    npm install
    npm run dev       # development
    npm run build     # production build -> dist/

Demo login: operator@doomsday.io / Emerald#2099 (or enlist a new operator; stored in localStorage only).
Add `?q=low|medium|high` to force a quality tier. Click the mask for an easter egg.

Recovered components live in `src/scenes/`. Recreated: Mask.jsx, shaders.js, textures.js, `src/lib/*`, `src/ui/*`, plus the truncated ends of City.jsx, TitleText.jsx and CameraRig.jsx. QualityContext.jsx moved from `src/context/` to `src/scenes/` to match the existing imports.
