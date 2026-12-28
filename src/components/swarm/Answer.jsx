import { Suspense, lazy } from 'react';
import { usePacedText } from './lib/hooks';

const load = () => import('./Markdown');
const Markdown = lazy(load);
/** Fetch the renderer before the first answer needs it. */
export const preloadMarkdown = () => { load().catch(() => {}); };

export default function Answer({ text, live = false }) {
  const shown = usePacedText(text, live);
  return (
    <Suspense fallback={<div className="sw-prose whitespace-pre-wrap">{shown}</div>}>
      <Markdown text={shown} live={live} />
    </Suspense>
  );
}
