// Shared IntersectionObserver that enables real backdrop-filter only near
// the viewport (rootMargin 300px). Elements opt in with the .glass-io
// class; .glass-on re-enables the blur (see tokens.css).
//
// installGlassGating() auto-opts-in every .glass-surface on the page
// (initial scan + MutationObserver for later mounts). Elements are
// tagged glass-io AND glass-on together so nothing on screen ever
// flashes unblurred; the IO then drops glass-on once they're >300px
// from the viewport. If React re-renders wipe the classes the element
// simply returns to always-on blur — the original behaviour.
let observer = null;
let gated = false;

export function observeGlass(el) {
  if (!el) return () => {};
  if (typeof IntersectionObserver === 'undefined') {
    el.classList.add('glass-on');
    return () => {};
  }
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.target.isConnected) { observer.unobserve(e.target); continue; }
        e.target.classList.toggle('glass-on', e.isIntersecting);
      }
    }, { rootMargin: '300px' });
  }
  observer.observe(el);
  return () => observer.unobserve(el);
}

export function installGlassGating() {
  if (gated || typeof document === 'undefined') return;
  if (typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') return;
  gated = true;

  const tag = (el) => {
    if (el.classList.contains('glass-io')) return;
    el.classList.add('glass-io', 'glass-on');
    observeGlass(el);
  };
  const scan = (node) => {
    if (!(node instanceof Element)) return;
    if (node.classList.contains('glass-surface')) tag(node);
    node.querySelectorAll('.glass-surface').forEach(tag);
  };

  scan(document.body);
  new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) scan(n);
  }).observe(document.body, { childList: true, subtree: true });
}
