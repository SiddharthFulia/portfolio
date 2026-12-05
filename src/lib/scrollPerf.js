// Flags on <html> that tokens.css uses to pause endless ambient
// animations (film grain, fallback blob drift) while the user scrolls
// (resume 150ms after the last scroll event) and while the tab is hidden.
let installed = false;

export function installScrollPerf() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const root = document.documentElement;
  let t = 0;

  const onScroll = () => {
    if (!root.hasAttribute('data-scrolling')) root.setAttribute('data-scrolling', '');
    clearTimeout(t);
    t = setTimeout(() => root.removeAttribute('data-scrolling'), 150);
  };
  // capture: also catches inner scrollers (chat panes, code panels)
  window.addEventListener('scroll', onScroll, { passive: true, capture: true });

  const onVis = () => root.toggleAttribute('data-hidden', document.hidden);
  document.addEventListener('visibilitychange', onVis);
  onVis();
}
