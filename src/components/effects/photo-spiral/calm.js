import { getTier } from '../../../lib/perfTier';

export const REDUCE = '(prefers-reduced-motion: reduce)';
// The stage is pinned with sticky, which needs these two (see the CSS).
const canPin = () => CSS.supports('overflow', 'clip') && CSS.supports('selector(:has(a))');
// Who gets the still picture, one screen high, instead of the long scroll.
export const isCalm = () => window.matchMedia(REDUCE).matches || getTier() === 'low' || !('WebGL2RenderingContext' in window) || !canPin();
export const PLACE = 'sid-spiral'; // where somebody was when they opened a picture
