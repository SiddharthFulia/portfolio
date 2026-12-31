import { Button } from '../ui';
import RunGlyph from './cord/RunGlyph';

// Whole requests, ready to send. The drawing and the line under each title say
// who will work on it, and in which order.
const lane = (specialist, from, to) => ({ specialist, from, to });
const STARTERS = [
  {
    title: 'Compare three note-taking apps',
    team: 'Three researchers, then an analyst',
    prompt: 'Compare Notion, Obsidian and Apple Notes for a student who takes a lot of handwritten notes. Look into each one, put the differences in a short table, then recommend one.',
    lanes: [lane('researcher', 0, 0.55), lane('researcher', 0, 0.45), lane('researcher', 0, 0.6), lane('analyst', 0.62, 1)],
  },
  {
    title: 'Plan a weekend in Lisbon',
    team: 'Two researchers, then a writer',
    prompt: 'Plan a two-day weekend in Lisbon for two people who love food and hate queues. Check what is worth booking ahead, and save the plan as a document.',
    lanes: [lane('researcher', 0, 0.5), lane('researcher', 0, 0.62), lane('writer', 0.64, 1)],
  },
  {
    title: 'Write a pitch, then tear it apart',
    team: 'A writer, a critic, the writer again',
    prompt: 'Write a one-paragraph pitch for a neighbourhood tool library. Have a critic tear it apart, then give me the improved version and what changed.',
    lanes: [lane('writer', 0, 0.4), lane('critic', 0.42, 0.7), lane('writer', 0.72, 1)],
  },
  {
    title: 'Design a poster for a jazz night',
    team: 'A writer and an artist together',
    prompt: 'Come up with a poster idea for a small jazz night in a bookshop, draw it, and write the one line that goes under it.',
    lanes: [lane('writer', 0, 0.5), lane('artist', 0, 1)],
  },
];

export default function EmptyState({ onPick }) {
  return (
    <div className="sw-empty-state">
      <h2>What should we work on?</h2>
      <p>One agent answers. When a job is big, it brings in specialists who work on the parts at the same time. Free, without an account.</p>
      <ul>
        {STARTERS.map((s, i) => (
          <li key={s.title} style={{ '--i': i }}>
            <Button block className="sw-starter" onClick={() => onPick(s.prompt)}>
              <span className="sw-starter-in">
                <RunGlyph lanes={s.lanes} width={112} height={30} />
                <span className="sw-starter-text"><b>{s.title}</b><small>{s.team}</small></span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
