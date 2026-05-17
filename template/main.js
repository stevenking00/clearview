window.creativeState = { assets: {}, ready: false, frame: 0, locked: false };
let mainTimeline = null;

window.registerAsset = (key) => { window.creativeState.assets[key] = false; };
window.markAssetReady = (key) => {
  window.creativeState.assets[key] = true;
  validateReadiness();
};

function validateReadiness() {
  const vals = Object.values(window.creativeState.assets);
  window.creativeState.ready = vals.length === 0 ? true : vals.every(v => v === true);
}

window.waitUntilReady = () => new Promise((resolve) => {
  const check = () => window.creativeState.ready ? resolve(true) : requestAnimationFrame(check);
  check();
});

window.hydrateScene = (state) => {
  window.creativeState.assets = {};
  window.creativeState.ready = false;

  document.getElementById('headline').textContent = state.headline || '';
  document.getElementById('cta').textContent = state.cta || '';

  if (state.branding?.primaryColor) {
    document.documentElement.style.setProperty('--primary-color', state.branding.primaryColor);
  }
  if (state.branding?.fontFamily) {
    document.documentElement.style.setProperty('--font-family', state.branding.fontFamily);
  }

  const assetKeys = Object.keys(state.assets || {});
  if (assetKeys.length === 0) {
    validateReadiness();
  } else {
    assetKeys.forEach(key => {
      window.registerAsset(key);
      if (key === 'heroImage') {
        const img = document.getElementById('hero-image');
        img.onload = () => window.markAssetReady(key);
        img.onerror = () => window.markAssetReady(key);
        img.src = state.assets[key];
      }
    });
  }
  buildTimeline();
};

function buildTimeline() {
  if (mainTimeline) mainTimeline.kill();
  mainTimeline = gsap.timeline({ paused: true });
  mainTimeline.fromTo('#hero-image',
    { opacity: 0, scale: 0.92 },
    { opacity: 1, scale: 1, duration: 0.6, ease: 'power2.out' }, 0);
  mainTimeline.fromTo('#headline',
    { opacity: 0, y: 30 },
    { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 0.3);
  mainTimeline.fromTo('#cta',
    { opacity: 0, scale: 0.95 },
    { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.4)' }, 0.7);
}

window.tick = async (frame) => {
  if (window.creativeState.locked) return false;
  window.creativeState.locked = true;
  if (mainTimeline) mainTimeline.seek(frame / 60, false);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.creativeState.locked = false;
  return true;
};
