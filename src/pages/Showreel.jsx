// /ai/video/showreel: what the video tools really made. Every scene is a full
// screen window onto one picture: the picture stands still, the page moves, so
// scrolling cuts from one clip to the next. Clips, prompts and render times are
// from finished jobs of this studio (public/media/showreel, a small version for
// phones). A clip gets its file when it comes near and only plays on screen.

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRightOutlined, CaretRightOutlined, PauseOutlined } from "@ant-design/icons";
import GestureHint from "../components/ui/GestureHint";
import { Button, WorkerPulse } from "../components/ui";
import { onScreen, play, still } from "../components/redesign/motion";
import "../styles/showreel.css";
import { followText } from "../components/effects/follow-text";

const DIR = "/media/showreel/";

const SCENES = [
  {
    id: "still",
    picture: "still-forest",
    title: ["It starts as a", "still."],
    text: "Flux paints one frame from a sentence. A frame is quick to redo, so this is where a shot gets settled.",
    prompt: "… wide shot, the samurai walks through the misty forest, slow forward tracking, mist swirling around",
    facts: ["Flux Dev", "1 frame", "26 seconds"],
  },
  {
    id: "ltx",
    picture: "forest",
    clip: true,
    title: ["The same words,", "moving."],
    text: "LTX-Video is the quick one, so it is the model for trying ideas.",
    prompt: "wide shot, the samurai walks through the misty forest, slow forward tracking, mist swirling around",
    facts: ["LTX-Video", "8 second clip", "87 seconds"],
  },
  {
    id: "hunyuan",
    picture: "samurai-walk",
    clip: true,
    title: ["Slow, and", "worth it."],
    text: "HunyuanVideo takes its time. Armour, cloth and weight hold together better than in anything else here.",
    prompt: "samurai walks forward, slow dolly follows, misty trees occlude frame",
    facts: ["HunyuanVideo", "3 second clip", "20 minutes"],
  },
];

const WORLDS = [
  { id: "wolves", name: "Wolves", facts: ["Wan 2.2", "5 second clip", "100 seconds"], prompt: "… hidden valley revealed, pack reunites with kin, slow dolly back at golden hour" },
  { id: "bamboo", name: "Bamboo", facts: ["Wan 2.2", "5 second clip", "6 minutes"], prompt: "Samurai walks through misty bamboo forest at dawn, golden hour lighting casts long shadows …" },
  { id: "surfer", name: "Sunrise", facts: ["Wan 2.2", "3 second clip", "54 seconds"], prompt: "Surfer paddles out to sea at sunrise, silhouetted against vibrant orange sky, low-angle wide shot …" },
  { id: "neon", name: "Neon", facts: ["Wan 2.2", "5 second clip", "107 seconds"], prompt: "Detective walks alone down rainy neon-lit street at night, dimly lit, camera follows from behind …" },
];

const STEPS = [
  ["You write", "One sentence and a few settings."],
  ["It waits its turn", "The job goes into a queue, so nothing gets lost."],
  ["The 5090 draws", <>A desktop graphics card at home makes every frame. <Link to="/machine" className="text-ink-1 underline decoration-accent underline-offset-4">Look inside it</Link></>],
  ["It comes back", "The clip is stored and lands in your library."],
];

const ALSO = [
  ["Mochi 1", "A look of its own"],
  ["SVD-XT", "Moves a picture without a prompt"],
  ["Wan 2.1", "Camera moves from a still"],
  ["Flux Fill", "Repaints one part of a frame"],
  ["Flux Kontext", "Changes a frame, keeps the person"],
];

const small = () => window.matchMedia("(max-width: 767px)").matches;
const calm = () => still() || navigator.connection?.saveData;

function Clip({ name, eager, running, clip = true }) {
  const box = useRef(null);
  const video = useRef(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (!clip || calm()) return undefined;
    const a = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "60% 0px" });
    const b = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    a.observe(box.current);
    b.observe(box.current);
    return () => { a.disconnect(); b.disconnect(); };
  }, [clip]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (seen && running) v.play().catch(() => {});
    else v.pause();
  }, [near, seen, running, name]);

  return (
    <div ref={box} className="reel-window" aria-hidden>
      <div className="reel-picture">
        <img src={`${DIR}${name}.webp`} alt="" decoding="async" loading={eager ? "eager" : "lazy"} fetchpriority={eager ? "high" : undefined} />
        {clip && near && (
          <video ref={video} key={name} src={`${DIR}${name}${small() ? ".sm" : ""}.webm`} muted loop playsInline preload="auto" tabIndex={-1}
            data-on={moving === name ? "" : undefined} onPlaying={() => setMoving(name)} />
        )}
      </div>
    </div>
  );
}

function Facts({ of }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-1">
      {of.map((f, i) => (
        <li key={f} className={i ? "border-l border-line-strong pl-5" : "font-semibold"}>{f}</li>
      ))}
    </ul>
  );
}

function Scene({ picture, clip, eager, running, onRunning, className = "", children }) {
  return (
    <section data-theme="dark" className={`reel-scene text-ink-1 ${className}`}>
      <Clip name={picture} clip={clip} eager={eager} running={running} />
      <div className="reel-text mx-auto flex w-full max-w-container flex-col px-5 sm:px-8">{children}</div>
      {clip && onRunning && !calm() && (
        <button type="button" onClick={onRunning} aria-label={running ? "Pause the clips" : "Play the clips"} className="reel-pause glass">
          {running ? <PauseOutlined /> : <CaretRightOutlined />}
        </button>
      )}
    </section>
  );
}

export default function Showreel() {
  const navigate = useNavigate();
  const root = useRef(null);
  const [running, setRunning] = useState(true);
  const [world, setWorld] = useState(WORLDS[0]);
  const toggle = () => setRunning((on) => !on);

  // The words of a scene come up with its picture. They are never hidden while they wait.
  useEffect(() => {
    const off = [...root.current.querySelectorAll("[data-rise]")].map((el) => onScreen(el, (_, now) => {
      if (now) return;
      [...el.children].forEach((line, i) => play(line, [{ translate: "0 56px", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 620, delay: i * 70 }));
    }));
    return () => off.forEach((stop) => stop());
  }, []);

  return (
    <>
    <div ref={root} className="reel bg-bg text-ink-1">
      <Scene picture="samurai-turn" clip eager running={running} onRunning={toggle} className="reel-first">
        <h1 ref={followText} className="reel-title max-w-[12ch]">
          Nobody <span className="serif-accent text-grad">filmed</span> this.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-1">
          Every clip on this page began as a written sentence and was made by the models in this studio.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button variant="primary" size="large" className="!min-h-[48px] !px-6 !font-semibold" onClick={() => navigate("/ai/video")}>
            Make a clip <ArrowRightOutlined />
          </Button>
          <Button size="large" className="glass !min-h-[48px] !px-6 !font-semibold" onClick={() => navigate("/ai/video?tab=cinema")}>
            Plan a longer film
          </Button>
        </div>
        <div className="mt-7 flex min-h-[64px] flex-wrap items-center gap-6">
          <WorkerPulse pill />
          <GestureHint id="showreel" of={root} steps={["scroll"]} bare say="Scroll to start." />
        </div>
      </Scene>

      {SCENES.map((s) => (
        <Scene key={s.id} picture={s.picture} clip={!!s.clip} running={running} onRunning={toggle}>
          <div data-rise className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-end lg:gap-12">
            <h2 className="reel-title">
              {s.title[0]} <span className="serif-accent text-grad">{s.title[1]}</span>
            </h2>
            <div>
              <p className="text-base leading-relaxed text-ink-1 sm:text-lg">{s.text}</p>
              <blockquote className="reel-quote">{s.prompt}</blockquote>
              <Facts of={s.facts} />
            </div>
          </div>
        </Scene>
      ))}

      <Scene picture={world.id} clip running={running} onRunning={toggle}>
        <div data-rise className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-end lg:gap-12">
          <h2 className="reel-title">One model, <span className="serif-accent text-grad">any place.</span></h2>
          <div>
            <p className="text-base leading-relaxed text-ink-1 sm:text-lg">Wan 2.2 is the all-round one. Pick a place.</p>
            <div role="group" aria-label="Clips made with Wan 2.2" className="mt-4 grid grid-cols-4 gap-2">
              {WORLDS.map((w) => (
                <button key={w.id} type="button" aria-pressed={w.id === world.id} onClick={() => setWorld(w)} className="reel-pick">
                  <img src={`${DIR}${w.id}.webp`} alt="" loading="lazy" decoding="async" />
                  <span>{w.name}</span>
                </button>
              ))}
            </div>
            <blockquote className="reel-quote min-h-[4.5rem]">{world.prompt}</blockquote>
            <Facts of={world.facts} />
          </div>
        </div>
      </Scene>

      <section className="mx-auto w-full max-w-container px-5 pt-24 sm:px-8 sm:pt-32">
        <h2 className="max-w-[24ch] text-h2">From a sentence to a <span className="serif-accent text-grad">clip</span></h2>
        <ol className="reel-path mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {STEPS.map(([name, text], i) => (
            <li key={name} style={{ "--i": i }}>
              <span aria-hidden className="reel-node" />
              <h3 className="mt-5 text-lg font-semibold">{name}</h3>
              <p className="mt-1.5 max-w-[28ch] text-[15px] leading-relaxed text-ink-2">{text}</p>
            </li>
          ))}
        </ol>

        <h3 className="mt-20 text-lg font-semibold">Also on the card</h3>
        <dl className="mt-4 grid gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {ALSO.map(([name, text]) => (
            <div key={name} className="flex items-baseline justify-between gap-4 border-b border-line py-4">
              <dt className="shrink-0 font-semibold">{name}</dt>
              <dd className="text-right text-sm text-ink-2">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto w-full max-w-container px-5 py-24 text-center sm:px-8 sm:py-32">
        <h2 className="reel-title">Now make <span className="serif-accent text-grad">yours.</span></h2>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" size="large" className="!min-h-[48px] !px-6 !font-semibold" onClick={() => navigate("/ai/video")}>Make a clip</Button>
          <Button size="large" className="!min-h-[48px] !px-6 !font-semibold" onClick={() => navigate("/ai/video?tab=cinema")}>Plan a film</Button>
          <Button size="large" className="!min-h-[48px] !px-6 !font-semibold" onClick={() => navigate("/ai/3d/splat")}>Walk through a splat</Button>
          <Button size="large" className="!min-h-[48px] !px-6 !font-semibold" onClick={() => navigate("/ai/3d/room")}>Design a room</Button>
        </div>
      </section>
    </div>
    </>
  );
}
