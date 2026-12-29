import { Bot, ChartColumn, CodeXml, Feather, Palette, Scale, Telescope } from 'lucide-react';

// One hue and one icon per specialist, the same everywhere they appear.
export const SPECIALISTS = {
  researcher: { icon: Telescope, hue: 'var(--cat-eng)' },
  coder: { icon: CodeXml, hue: 'var(--cat-game)' },
  analyst: { icon: ChartColumn, hue: 'var(--cat-sim)' },
  writer: { icon: Feather, hue: 'var(--cat-ai)' },
  critic: { icon: Scale, hue: 'var(--rose)' },
  artist: { icon: Palette, hue: 'var(--cat-tool)' },
};

export const specialist = (id) => SPECIALISTS[id] || { icon: Bot, hue: 'rgb(var(--ink-3-c))' };

/** A hue that shows on the dark and on the light theme. */
export const readable = (hue) => `color-mix(in srgb, ${hue} var(--sw-hue), rgb(var(--ink-1-c)))`;

// Two researchers at once are told apart by a shade: each strand has its own.
const SHADES = [null, '#818cf8', '#34d399', '#f6b23c', '#f472b6'];

/** Map(agent id → css colour) for every specialist of a run. */
export function strandHues(waves, agents) {
  const hues = new Map();
  for (const w of waves) {
    const seen = {};
    for (const id of w.ids) {
      const kind = agents[id]?.specialist;
      const nth = seen[kind] || 0;
      seen[kind] = nth + 1;
      const shade = SHADES[nth % SHADES.length];
      const base = shade ? `color-mix(in srgb, ${specialist(kind).hue} 42%, ${shade})` : specialist(kind).hue;
      hues.set(id, readable(base));
    }
  }
  return hues;
}
