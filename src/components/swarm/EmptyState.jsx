import { Button } from '../ui';
import Lanes from './Lanes';

// Whole requests, ready to send. The bars show who works on it and when.
const lane = (specialist, from, to) => ({ specialist, from, to });
const STARTERS = [
  {
    title: 'Compare three note-taking apps',
    prompt: 'Compare Notion, Obsidian and Apple Notes for a student who takes a lot of handwritten notes. Look into each one, put the differences in a short table, then recommend one.',
    lanes: [lane('researcher', 0, 0.55), lane('researcher', 0, 0.45), lane('researcher', 0, 0.6), lane('analyst', 0.62, 1)],
  },
  {
    title: 'Plan a weekend in Lisbon',
    prompt: 'Plan a two-day weekend in Lisbon for two people who love food and hate queues. Check what is worth booking ahead, and save the plan as a document.',
    lanes: [lane('researcher', 0, 0.5), lane('researcher', 0, 0.62), lane('writer', 0.64, 1)],
  },
  {
    title: 'Write a pitch, then tear it apart',
    prompt: 'Write a one-paragraph pitch for a neighbourhood tool library. Have a critic tear it apart, then give me the improved version and what changed.',
    lanes: [lane('writer', 0, 0.4), lane('critic', 0.42, 0.7), lane('writer', 0.72, 1)],
  },
  {
    title: 'Design a poster for a jazz night',
    prompt: 'Come up with a poster idea for a small jazz night in a bookshop, draw it, and write the one line that goes under it.',
    lanes: [lane('writer', 0, 0.5), lane('artist', 0, 1)],
  },
];

export default function EmptyState({ onPick }) {
  return (
    <div className="sw-empty-state">
      <h2>What should we work on?</h2>
      <p>One agent answers. When a job is big, it brings in specialists who work on the parts at the same time.</p>
      <ul>
        {STARTERS.map((s) => (
          <li key={s.title}>
            <Button block className="sw-starter" onClick={() => onPick(s.prompt)}>
              <span className="sw-starter-in">
                <Lanes lanes={s.lanes} />
                <span>{s.title}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
