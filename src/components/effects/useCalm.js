// True while an effect should show its calm version: reduced motion or a weak
// device. Both can change while the page is open.
import { useEffect, useState } from 'react';
import { getTier } from '../../lib/perfTier';

const REDUCE = '(prefers-reduced-motion: reduce)';
const isCalm = () => window.matchMedia(REDUCE).matches || getTier() === 'low';

export function useCalm() {
  const [calm, setCalm] = useState(isCalm);
  useEffect(() => {
    const check = () => setCalm(isCalm());
    const reduce = window.matchMedia(REDUCE);
    reduce.addEventListener('change', check);
    const tier = new MutationObserver(check);
    tier.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] });
    check();
    return () => { reduce.removeEventListener('change', check); tier.disconnect(); };
  }, []);
  return calm;
}
