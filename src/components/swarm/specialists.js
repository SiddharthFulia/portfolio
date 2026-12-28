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
