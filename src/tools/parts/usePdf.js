// A PDF for looking at, opened while it is shown and closed afterwards. While
// another one is opened the old one stays, so that nothing flickers.
import { useEffect, useRef, useState } from "react";
import { readPdf } from "./pdf";

export default function usePdf(file, password) {
  const [got, setGot] = useState({ pdf: null, sizes: null, error: null, busy: true });
  const last = useRef(null);
  useEffect(() => {
    let here = true;
    if (!file) { setGot({ pdf: null, sizes: null, error: null, busy: false }); return undefined; }
    setGot((g) => ({ ...g, busy: true }));
    (async () => {
      let pdf;
      try {
        pdf = await readPdf(file, password);
        const first = await pdf.getPage(1), { width, height } = first.getViewport({ scale: 1 });
        if (!here) { pdf.destroy(); return; }
        const old = last.current;
        last.current = pdf;
        setGot({ pdf, sizes: { width, height }, error: null, busy: false });
        if (old) setTimeout(() => old.destroy(), 1500);
      } catch (error) { pdf?.destroy(); if (here) setGot({ pdf: null, sizes: null, error, busy: false }); }
    })();
    return () => { here = false; };
  }, [file, password]);
  useEffect(() => () => { last.current?.destroy(); last.current = null; }, []);
  return got;
}
