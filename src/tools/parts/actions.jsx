// Copy, save and share: the buttons under every result.
import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "../../components/ui";
import { notice } from "../../lib/notice";
import { saveBlob } from "../../lib/saveFile";

export { saveBlob };

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { notice.error("The browser did not allow copying. Select the text and copy it by hand."); return false; }
}

export function CopyButton({ text, label = "Copy", variant = "secondary", ...rest }) {
  const [done, setDone] = useState(false);
  const run = async () => { if (await copyText(typeof text === "function" ? text() : text)) { setDone(true); setTimeout(() => setDone(false), 1400); } };
  return (
    <Button variant={variant} disabled={!text} onClick={run} icon={done ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {...rest}>
      {done ? "Copied" : label}
    </Button>
  );
}

export function SaveButton({ blob, name, label = "Download", variant = "primary", ...rest }) {
  return (
    <Button variant={variant} disabled={!blob} onClick={() => saveBlob(typeof blob === "function" ? blob() : blob, name)} icon={<Download size={16} aria-hidden />} {...rest}>
      {label}
    </Button>
  );
}

export const sizeOf = (n) => (n < 1000 ? `${n} B` : n < 1e6 ? `${(n / 1e3).toFixed(n < 1e4 ? 1 : 0)} KB` : n < 1e9 ? `${(n / 1e6).toFixed(n < 1e7 ? 2 : 1)} MB` : `${(n / 1e9).toFixed(2)} GB`);
export const baseName = (name) => name.replace(/\.[^.]+$/, "") || "file";
export const extOf = (name) => /\.([^.]+)$/.exec(name)?.[1].toLowerCase() ?? "";
