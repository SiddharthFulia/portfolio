// Debounce a fast-changing value (search inputs). Returns the value only
// after it has stopped changing for `delay` ms — so API-backed search
// bars can fire as-you-type without a request per keystroke.
import { useEffect, useState } from 'react';

export function useDebouncedValue(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
