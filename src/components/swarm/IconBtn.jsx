import { Button } from '../ui';
import { spinner } from './lib/busy';

// Icon-only button. `label` is required: it is the accessible name and tooltip.
export default function IconBtn({ label, icon: Icon, size = 18, className = '', loading, ...rest }) {
  return (
    <Button
      variant="subtle"
      aria-label={label}
      title={label}
      icon={<Icon size={size} strokeWidth={1.75} aria-hidden="true" />}
      className={`sw-icon ${className}`}
      loading={spinner(loading)}
      {...rest}
    />
  );
}
