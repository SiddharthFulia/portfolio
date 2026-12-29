import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';
import { notice } from '../../lib/notice';
import { Button } from '../ui';
import IconBtn from './IconBtn';

// Copies and says so in place. `text` may be a function, read on click.
export default function CopyBtn({ text, label = 'Copy', done = 'Copied', compact = false, link = false, onCopied, ...rest }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof text === 'function' ? text() : text);
    } catch {
      notice.warning("This browser didn't allow copying. Select the text and copy it by hand.");
      return;
    }
    setCopied(true);
    onCopied?.();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  const Icon = copied ? Check : link ? Link2 : Copy;
  if (compact) return <IconBtn label={copied ? done : label} icon={Icon} size={16} onClick={copy} {...rest} />;
  return (
    <Button icon={<Icon key={copied ? 'done' : 'copy'} size={rest.size === 'small' ? 14 : 16} strokeWidth={copied ? 2.25 : 1.75} className={copied ? 'sw-copied' : ''} aria-hidden="true" />} onClick={copy} {...rest} aria-label={copied ? done : rest['aria-label']}>
      {copied ? done : label}
    </Button>
  );
}
