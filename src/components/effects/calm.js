import { useEffect, useState } from 'react';
import { getTier } from '../../lib/perfTier';

const REDUCE = '(prefers-reduced-motion: reduce)';
export const isCalm = () => window.matchMedia(REDUCE).matches || getTier() === 'low';

/** True when an effect should show its still version. Both reasons can come up
 *  while the page is open: a setting is changed, or the device turns out slow. */
export function useCalm() {
  const [calm, setCalm] = useState(isCalm);
  useEffect(() => {
    const check = () => setCalm(isCalm());
    const mq = window.matchMedia(REDUCE), tier = new MutationObserver(check);
    mq.addEventListener('change', check);
    tier.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] });
    check();
    return () => { mq.removeEventListener('change', check); tier.disconnect(); };
  }, []);
  return calm;
}
