// /lodge: a walk through a cabin in which every room leads to a part of the
// site. Below the walk the same rooms stand as plain text with links.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Calm from '../components/effects/lodge/Calm';
import RoomList from '../components/effects/lodge/RoomList';
import Walk from '../components/effects/lodge/Walk';
import { ROOMS } from '../components/effects/lodge/rooms';
import { getTier } from '../lib/perfTier';
import '../components/effects/lodge/lodge.css';

const needsCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || getTier() === 'low' || !('WebGL2RenderingContext' in window);

export default function Lodge() {
  const [params] = useSearchParams(), asked = params.get('room');
  const room = ROOMS.some((r) => r.id === asked) ? asked : null;
  const [calm, setCalm] = useState(needsCalm);
  return (
    <div className="bg-bg text-ink-1">
      {calm ? <Calm room={room} /> : <Walk room={room} onFail={() => setCalm(true)} />}
      <RoomList />
    </div>
  );
}
