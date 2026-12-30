// Device performance tiers, set once on <html data-tier="low|mid|high">.
// CSS and the ambient canvas read the attribute; dropTier() is called by
// the frame monitor (ambientCanvas) when scrolling stays above 22 ms a frame
// for 2 s, and by effects that watch their own pictures.
let installed = false;

export function installPerfTier() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const mm = (q) => { try { return window.matchMedia(q).matches; } catch { return false; } };
  const reduce = mm('(prefers-reduced-motion: reduce)');
  const saveData = (navigator.connection && navigator.connection.saveData) || mm('(prefers-reduced-data: reduce)');
  const mem = navigator.deviceMemory || 8;
  const cores = navigator.hardwareConcurrency || 8;

  let tier = 'high';
  if (reduce || saveData || mem <= 4 || cores <= 4) tier = 'low';
  else if (mem <= 6 || cores <= 6) tier = 'mid';
  document.documentElement.dataset.tier = tier;
}

export const getTier = () => (typeof document === 'undefined' ? 'high' : document.documentElement.dataset.tier || 'high');

export function dropTier() {
  const t = getTier();
  if (t === 'low') return;
  document.documentElement.dataset.tier = t === 'high' ? 'mid' : 'low';
}
