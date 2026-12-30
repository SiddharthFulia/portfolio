// What a room says: its links, and the ways to the other rooms. The walk and
// the calm version show the same card.
import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightOutlined } from '@ant-design/icons';
import { Button } from '../../ui';
import { ROOMS } from './rooms';

const Card = forwardRef(function Card({ room, busy, onWalk }, heading) {
  return (
    <article key={room.id} className="lodge-card glass-surface" aria-labelledby="lodge-room">
      <h2 id="lodge-room" ref={heading} tabIndex={-1} className="lodge-card__name">
        The <span className="serif-accent text-grad">{room.name}</span>
      </h2>
      <p className="lodge-card__says">{room.says}</p>
      <div className="lodge-card__links">
        {room.links.map((l) => (
          <Link key={l.to} to={l.to} className="lodge-card__link">
            <span className="min-w-0">
              <span className="lodge-card__title">{l.title}</span>
              <span className="lodge-card__what">{l.what}</span>
            </span>
            <ArrowRightOutlined aria-hidden />
          </Link>
        ))}
      </div>
      <nav aria-label="Walk to another room" className="lodge-card__ways">
        {ROOMS.filter((r) => r.id !== room.id).map((r) => (
          <Button key={r.id} variant="ghost" className="lodge-card__way" loading={busy === r.id} onClick={() => onWalk(r.id)} title={room.ways[r.id].says}>
            {r.short}
          </Button>
        ))}
      </nav>
    </article>
  );
});
export default Card;
