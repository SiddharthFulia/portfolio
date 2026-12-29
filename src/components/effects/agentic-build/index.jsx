// The agentic build — a small crowd builds algorithm shapes in the hero.
//
// Inspired by Joel Califa's Swarm (a site built by its own cursors as you
// scroll), by way of Dhvanil Patel's Swarm Rebuild and Sahir Veerancheri's
// site. Our agents carry pieces instead of drawing a page.
//
// This file only reserves the space; the stage itself loads after first paint.
// The hero's text, search and links live outside it, so if the stage cannot run
// (no canvas, failed chunk) it removes itself and leaves no gap.
import { Component, Suspense, lazy, useState } from 'react';

const Stage = lazy(() => import('./Stage'));

class Quiet extends Component { // decoration must never take the page down
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function AgenticBuild({ className = '', style }) {
  const [off, setOff] = useState(false);
  if (off) return null;
  return (
    <Quiet>
      <div className={className} style={style}>
        <Suspense fallback={null}><Stage onUnavailable={() => setOff(true)} /></Suspense>
      </div>
    </Quiet>
  );
}
