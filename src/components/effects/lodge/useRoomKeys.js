// The keyboard in the house: left and right walk through the rooms, Esc leaves.
// Only while the stage is in view and no other part of the page has the focus.
import { useEffect } from 'react';
import { ROOMS } from './rooms';

export default function useRoomKeys(stage, room, go) {
  useEffect(() => {
    const onKey = (e) => {
      const el = stage.current, at = document.activeElement;
      if (!room || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (at && at !== document.body && !el.contains(at)) return;
      if (el.getBoundingClientRect().bottom < window.innerHeight * 0.5) return;
      const i = ROOMS.findIndex((r) => r.id === room);
      const to = { Escape: null, ArrowRight: ROOMS[i + 1]?.id, ArrowLeft: ROOMS[i - 1]?.id }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      go(to);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
}
