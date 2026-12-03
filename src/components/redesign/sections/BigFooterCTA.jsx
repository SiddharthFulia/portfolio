// Closing section used on every page. Replaces the small "Have a project in mind?"
// line with a full-width statement, a copy-email button and a live local clock.
import { motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Marquee from "../ui/Marquee";

const EMAIL = "siddharthfulia7@gmail.com";

function MumbaiClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000 * 30); return () => clearInterval(t); }, []);
  return (
    <span className="tabular-nums">
      {now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST
    </span>
  );
}

export default function BigFooterCTA() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const y = useTransform(scrollYProgress, [0, 1], ["30%", "0%"]);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { window.location.href = `mailto:${EMAIL}`; }
  };

  return (
    <footer ref={ref} className="relative overflow-hidden border-t border-line pt-24">
      <Marquee className="py-6 text-[clamp(3rem,9vw,8rem)] font-extrabold tracking-tight text-white/[0.06]" items={["Let's build", "something", "cinematic"]} baseVelocity={-1.5} />

      <motion.div style={{ y }} className="mx-auto max-w-container px-6 pb-12 pt-16">
        <p className="eyebrow">Have a project in mind?</p>
        <h2 className="mt-4 max-w-[16ch] text-h1 font-extrabold">
          Let's make something <span className="serif-accent text-grad">people remember.</span>
        </h2>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <button onClick={copy} className="group flex items-center gap-3 rounded-full border border-line-strong px-6 py-4 text-[17px] font-medium transition-colors hover:bg-white/5">
            {EMAIL}
            <span className="rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold text-accent-ink">{copied ? "Copied ✓" : "Copy"}</span>
          </button>
          <Link to="/contact" className="rounded-full px-6 py-4 text-[17px] font-medium text-ink-2 transition-colors hover:text-ink-1">Or use the form →</Link>
        </div>

        <div className="mt-20 flex flex-col justify-between gap-6 border-t border-line pt-6 text-[14px] text-ink-3 md:flex-row">
          <span>© {new Date().getFullYear()} Siddharth Fulia · built solo, no template</span>
          <span className="flex gap-6">
            <a href="https://github.com/Sid-passion" target="_blank" rel="noreferrer" className="hover:text-ink-1">GitHub</a>
            <a href="https://www.linkedin.com/in/siddharthfulia" target="_blank" rel="noreferrer" className="hover:text-ink-1">LinkedIn</a>
            <span>Mumbai · <MumbaiClock /></span>
          </span>
        </div>
      </motion.div>
    </footer>
  );
}
