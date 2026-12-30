// The answer of a job (see jobs.js) for a text: at once when it is short, from the worker when it is long.
import { useEffect, useMemo, useState } from "react";

export default function useJob(job, text) {
  const long = text.length > 150_000;
  const near = useMemo(() => { if (long) return null; if (!text.trim()) return {}; try { return { answer: job.run.work(text) }; } catch (error) { return { error }; } }, [job, text, long]);
  const [far, setFar] = useState(null);
  useEffect(() => {
    setFar(null);
    if (!long) return undefined;
    let here = true;
    const id = setTimeout(() => job.run(text).then((answer) => here && setFar({ answer }), (error) => here && setFar({ error })), 150);
    return () => { here = false; clearTimeout(id); };
  }, [job, text, long]);
  return near ?? far ?? { busy: true };
}
