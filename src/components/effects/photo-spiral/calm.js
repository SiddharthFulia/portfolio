import { getTier } from '../../../lib/perfTier';

export const REDUCE = '(prefers-reduced-motion: reduce)';
// The stage is pinned with sticky, which needs these two (see the CSS).
const canPin = () => CSS.supports('overflow', 'clip') && CSS.supports('selector(:has(a))');
// Judged once per visit. A computer can turn out to be slow while somebody looks
// around; with a shorter section Back would then land in the wrong place.
let weak;
const isWeak = () => (weak ??= getTier() === 'low');
// Who gets the still picture, one screen high, instead of the long scroll.
export const isCalm = () => window.matchMedia(REDUCE).matches || isWeak() || !('WebGL2RenderingContext' in window) || !canPin();
export const PLACE = 'sid-spiral'; // where somebody was when they opened a picture
