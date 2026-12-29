// An address for a file or a blob, given back when it is no longer shown.
import { useEffect, useMemo } from "react";

export default function useUrl(blob) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}
