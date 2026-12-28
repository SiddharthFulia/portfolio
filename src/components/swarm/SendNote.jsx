import { X } from 'lucide-react';
import IconBtn from './IconBtn';
import { useNow } from './lib/clock';
import { countdown, plural } from './lib/format';
import { session } from './state/session';
import { useStore } from './state/tinyStore';

const clockTime = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

// Why a message was not accepted, in plain words.
function explain(hold, left, limits) {
  const wait = left > 0 ? countdown(left) : null;
  switch (hold.code) {
    case 'RATE_MINUTE':
      return `That was a lot at once. ${wait ? `You can send again in ${wait}.` : 'You can send again now.'}`;
    case 'RATE_DAY':   // today's messages, or today's text when something was attached
      return `${hold.message}${wait ? ` That is in ${wait}, at ${clockTime(hold.until)}.` : ''}${hold.attached && limits?.remainingToday > 0 ? ' Messages without an attached document still work.' : ''}`;
    case 'QUEUE_FULL':
      return `Many people are asking at the moment, so the line is full. ${wait ? `Try again in ${wait}.` : 'Try again now.'}`;
    case 'CAPACITY':
      return `The free AI models behind this chat are used up for the moment. ${wait ? `They should be back at ${clockTime(hold.until)}.` : 'Try again a little later.'}`;
    default:
      return hold.message;
  }
}

/** Sits above the message box: a problem to fix, or quietly what is left today. */
export default function SendNote({ problem, onDismiss }) {
  const hold = useStore(session, (s) => s.hold);
  const service = useStore(session, (s) => s.service);
  const now = useNow(!!hold?.until);
  const limits = service?.limits;

  if (problem || hold) {
    const text = problem || explain(hold, hold.until ? hold.until - now : 0, limits);
    return (
      <div className="sw-note" data-kind="problem">
        <p>
          <span aria-hidden="true">{text}</span>
          {/* Announced once, not on every tick of the countdown. */}
          <span className="sr-only" role="alert">{problem || hold.message}</span>
        </p>
        <IconBtn label="Dismiss" icon={X} size={16} onClick={onDismiss} />
      </div>
    );
  }

  const left = limits?.remainingToday;
  let text = null;
  if (service?.capacity === 'exhausted') text = 'The free AI models are used up for the moment. Answers may have to wait.';
  else if (left === 0) text = `No messages left today. More at ${clockTime(limits.resetsAt)}.`;
  else if (service?.capacity === 'reduced') text = 'Some models are resting, so answers may take a little longer.';
  else if (left != null) text = `${plural(left, 'message')} left today`;
  return <p className="sw-left">{text}</p>;
}
