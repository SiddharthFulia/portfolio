// The way to the lodge from another page: the house in the snow as one wide
// card. Pointing at it takes a first step towards the door.
import { Link } from 'react-router-dom';
import { ArrowRightOutlined } from '@ant-design/icons';
import Picture from './Picture';
import { HOUSE } from './rooms';

export default function WayIn() {
  return (
    <Link to="/lodge" data-theme="dark" className="group relative isolate flex min-h-[620px] flex-col justify-end overflow-hidden rounded-[28px] bg-bg text-ink-1 md:aspect-[21/10] md:min-h-0">
      <Picture place={HOUSE} className="absolute left-0 top-0 -z-10 h-[460px] w-full md:h-full md:w-[122%] [&_img]:h-full [&_img]:w-full [&_img]:object-cover [&_img]:transition-transform [&_img]:duration-[1400ms] [&_img]:ease-[var(--ease-out)] group-hover:[&_img]:scale-[1.09] group-focus-visible:[&_img]:scale-[1.09] motion-reduce:[&_img]:!transform-none" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-bg from-[26%] to-transparent to-[58%] md:bg-gradient-to-r md:from-bg/90 md:from-0% md:to-transparent md:to-[62%]" />
      <span className="block max-w-[520px] p-6 sm:p-10 lg:p-12">
        <span className="block text-balance text-[clamp(2.25rem,1.5rem+2.4vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.03em]">Come in from the <em className="serif-accent text-grad">snow</em></span>
        <span className="mt-4 block max-w-[38ch] md:max-w-[29ch] lg:max-w-[38ch] text-[17px] leading-relaxed text-ink-1/85">The Lodge is a cabin where every room opens a part of this site. Chess is on the table, the telescope is in the attic.</span>
        <span className="mt-6 inline-flex min-h-[48px] items-center gap-2.5 text-[17px] font-semibold text-accent">Walk to the house <ArrowRightOutlined aria-hidden className="transition-transform duration-300 group-hover:translate-x-1.5" /></span>
      </span>
    </Link>
  );
}
