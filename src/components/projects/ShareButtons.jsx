// Share a project: LinkedIn, or copy the link.
import { useEffect, useRef, useState } from "react";
import { Button } from "../ui";

const ICON = "h-[18px] w-[18px]";
const ROUND = "!inline-flex !h-11 !min-h-[44px] !w-11 !min-w-0 !items-center !justify-center !rounded-full !p-0";

// The clipboard can be blocked (old browsers, some embedded views); then a
// hidden text field does the copying.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch { /* nothing more to try */ }
    ta.remove();
  }
}

export default function ShareButtons({ url, name, className = "" }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = () => {
    copyText(url);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex items-center ${className}`}>
      <Button
        variant="subtle"
        className={ROUND}
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        title="Share on LinkedIn"
        aria-label={`Share ${name} on LinkedIn`}
      >
        <svg aria-hidden className={ICON} fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
      </Button>
      <Button
        variant="subtle"
        className={`${ROUND} ${copied ? "!text-accent" : ""}`}
        onClick={copy}
        title={copied ? "Link copied" : "Copy link"}
        aria-label={copied ? "Link copied" : `Copy the link to ${name}`}
      >
        <svg aria-hidden className={ICON} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          {copied ? (
            <path d="M4.5 12.75l6 6 9-13.5" />
          ) : (
            <>
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </>
          )}
        </svg>
      </Button>
    </div>
  );
}
