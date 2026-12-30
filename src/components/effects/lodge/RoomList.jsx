// The rooms once more, as plain text under the walk: nothing on this page
// depends on the show above it.
import { Link } from 'react-router-dom';
import { ArrowRightOutlined } from '@ant-design/icons';
import Reveal from '../../redesign/motion/Reveal';
import SplitHeading from '../../redesign/motion/SplitHeading';
import { ROOMS } from './rooms';
import Picture from './Picture';

export default function RoomList() {
  return (
    <section className="lodge-rooms" aria-label="The rooms as text">
      <div className="mx-auto max-w-container px-4 sm:px-6">
        <Reveal>
          <SplitHeading as="h2" className="text-h2 font-semibold" text="Every room, *without the walk*" />
          <p className="mt-4 max-w-[52ch] text-body text-ink-2">The same five rooms and where they lead. Pick a page, or a picture to stand in that room.</p>
        </Reveal>
        <ul className="lodge-rooms__list">
          {ROOMS.map((r) => (
            <Reveal key={r.id} as="li" className="lodge-room">
              <Link to={`/lodge?room=${r.id}`} className="lodge-room__picture" aria-label={`Stand in the ${r.name}`}>
                <Picture place={r} wide alt={r.alt} />
              </Link>
              <h3 className="text-h3 mt-5 font-semibold">The {r.name}</h3>
              <p className="mt-1.5 max-w-[46ch] text-base text-ink-2">{r.says}</p>
              <p className="mt-2 flex flex-wrap gap-x-7">
                {r.links.map((l) => (
                  <Link key={l.to} to={l.to} className="inline-flex min-h-[44px] items-center gap-2 text-base font-semibold text-accent underline-offset-4 hover:underline">
                    {l.title} <ArrowRightOutlined aria-hidden className="text-[13px]" />
                  </Link>
                ))}
              </p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
