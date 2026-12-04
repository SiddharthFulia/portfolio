// One-shot codemod (redesign pass 2, A1): swap hardcoded dark-only colour
// classes for semantic theme tokens across src/. Presentation-only — it
// touches class tokens, never logic. Run:  node _redesign-kit/codemod-theme.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = join(import.meta.dirname, '..', 'src');
const SKIP_FILES = new Set(['ScrollCinematicHero.jsx']); // hero stays verbatim
const SKIP_DIRS = new Set(['api']); // rule 1: never touch src/api

// Ordered — earlier rules must not create text later rules would re-hit.
const RULES = [
  // page backgrounds
  [/bg-\[#0a0a0e\]/g, 'bg-bg'],
  [/bg-\[#07070b\]/g, 'bg-bg'],
  [/bg-\[#05050a\]/g, 'bg-bg'],
  [/bg-(?:gray|slate|neutral|zinc)-950(?![\d])/g, 'bg-bg'],
  [/bg-black(?![\/\w-])/g, 'bg-bg'],          // plain only; bg-black/50 scrims stay
  // raised surfaces (suffix /xx preserved automatically)
  [/bg-gray-900(?![\d])/g, 'bg-surface-1'],
  [/bg-gray-800(?![\d])/g, 'bg-surface-2'],
  // hairlines
  [/border-white\/10(?![\d])/g, 'border-line'],
  [/border-gray-800(?![\d])/g, 'border-line'],
  // low-alpha white washes -> ink washes (bg-white/[0.03], hover:bg-white/[0.06], …)
  [/white\/\[0\.0/g, 'ink-1/[0.0'],
  // text
  [/text-white(?![\w-])/g, 'text-ink-1'],
  [/text-gray-300(?![\d])/g, 'text-ink-2'],
  [/text-gray-400(?![\d])/g, 'text-ink-2'],
  [/text-gray-500(?![\d])/g, 'text-ink-3'],
  [/text-gray-600(?![\d])/g, 'text-ink-3'],
];

const report = [];
let totalFiles = 0, totalRepl = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(name)) continue;
      walk(p);
    } else if (/\.(jsx|js)$/.test(name) && !SKIP_FILES.has(name)) {
      const src = readFileSync(p, 'utf8');
      let out = src;
      const hits = [];
      for (const [re, to] of RULES) {
        const n = (out.match(re) || []).length;
        if (n) { out = out.replace(re, to); hits.push(`${re.source} → ${to}: ${n}`); }
      }
      if (out !== src) {
        writeFileSync(p, out);
        const rel = relative(join(ROOT, '..'), p).split(sep).join('/');
        report.push(`## ${rel}\n${hits.map(h => `- ${h}`).join('\n')}`);
        totalFiles++;
        totalRepl += hits.reduce((s, h) => s + Number(h.split(': ').pop()), 0);
      }
    }
  }
}

walk(ROOT);
const header = `# Theme codemod report — ${new Date().toISOString()}\n\nFiles changed: ${totalFiles} · Replacements: ${totalRepl}\n`;
writeFileSync(join(import.meta.dirname, 'CODEMOD_REPORT.md'), header + '\n' + report.join('\n\n') + '\n');
console.log(header);
