// Where files come in: drop, choose, paste. `accept` is what the file dialog
// offers; `open` gets an array of files that fit.
import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "../../components/ui";
import { notice } from "../../lib/notice";

// Windows doesn't know every ending, so a HEIC, AVIF or WebP file can come without a kind. Its ending says it.
const KINDS = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", avif: "image/avif", heic: "image/heic", heif: "image/heif", bmp: "image/bmp", tif: "image/tiff", tiff: "image/tiff", svg: "image/svg+xml", ico: "image/x-icon", jxl: "image/jxl" };
export const typed = (file) => { const type = !file.type && KINDS[file.name.split(".").pop().toLowerCase()]; return type ? new File([file], file.name, { type, lastModified: file.lastModified }) : file; };

const fits = (file, accept) => !accept || accept.split(",").map((a) => a.trim()).some((a) => (a.startsWith(".") ? file.name.toLowerCase().endsWith(a) : a.endsWith("/*") ? file.type.startsWith(a.slice(0, -1)) : file.type === a));

export default function DropZone({ accept, many = false, open, title = many ? "Drop files here" : "Drop a file here", note, small = false, whole = true }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const take = useRef(null);
  take.current = (list) => {
    const all = [...list].map(typed);
    if (!all.length) return;
    const good = all.filter((f) => fits(f, accept));
    if (!good.length) { notice.warning(`${all[0].name} is not a kind of file this tool opens.`); return; }
    if (good.length < all.length) notice.info(`${all.length - good.length} of ${all.length} files are of another kind and were left out.`);
    open(many ? good : good.slice(0, 1));
  };

  // the whole page takes a drop, and a picture from the clipboard
  useEffect(() => {
    if (!whole) return undefined;
    let depth = 0;
    const has = (e) => e.dataTransfer?.types?.includes("Files");
    const enter = (e) => { if (has(e)) { depth += 1; setOver(true); } };
    const leave = (e) => { if (has(e) && --depth <= 0) { depth = 0; setOver(false); } };
    const hold = (e) => { if (has(e)) e.preventDefault(); };
    const drop = (e) => { if (!has(e)) return; e.preventDefault(); depth = 0; setOver(false); take.current(e.dataTransfer.files); };
    const paste = (e) => { if (e.clipboardData?.files?.length && !e.target.closest?.("input, textarea")) take.current(e.clipboardData.files); };
    const on = [["dragenter", enter], ["dragleave", leave], ["dragover", hold], ["drop", drop], ["paste", paste]];
    on.forEach(([k, f]) => window.addEventListener(k, f));
    return () => on.forEach(([k, f]) => window.removeEventListener(k, f));
  }, [whole]);

  return (
    <Button variant="bare" className="tl-drop" data-over={over || undefined} data-small={small || undefined} onClick={() => input.current.click()}>
      <span aria-hidden className="tl-drop-icon"><Upload size={small ? 18 : 26} strokeWidth={1.75} /></span>
      <span className="min-w-0">
        <span className="tl-drop-title">{title}</span>
        <span className="tl-drop-note">{note ?? "or tap to choose. You can paste one too."}</span>
      </span>
      <input ref={input} type="file" hidden tabIndex={-1} accept={accept} multiple={many} onClick={(e) => e.stopPropagation()} onChange={(e) => { take.current(e.target.files); e.target.value = ""; }} />
    </Button>
  );
}
