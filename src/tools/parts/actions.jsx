// Copy, save and share: the buttons under every result.
import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "../../components/ui";
import { notice } from "../../lib/notice";
import { finished } from "../../lib/finished";
import { saveBlob as save } from "../../lib/saveFile";

export function saveBlob(blob, name) { save(blob, name); finished("tool"); }

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); finished("tool"); return true; } catch { notice.error("The browser did not allow copying. Select the text and copy it by hand."); return false; }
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
