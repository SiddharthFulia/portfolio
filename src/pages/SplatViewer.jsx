// /ai/3d/splat — Gaussian splats: places rebuilt from photos.
//
// The page opens on one of them as a picture next to the dots it is made of.
// The editor is PlayCanvas SuperSplat, self-hosted in public/supersplat (to
// renew it: build it upstream and copy dist/* there). It takes a file from its
// address, `?load=<url>&filename=<name>`, once, when it starts; so every scene
// gets a new frame. The frame is on this origin, which lets the page level a
// scene and put the camera in it: on its own the editor opens the samples
// tilted and looks past them.
import { useEffect, useRef, useState } from "react";
import { ArrowRightOutlined, CloseOutlined, FullscreenExitOutlined, FullscreenOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, NearVideo } from "../components/ui";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import SplitHeading from "../components/redesign/motion/SplitHeading";
import { still } from "../components/redesign/motion";
import { Stage } from "../components/vision/Stage";
import Compare from "../components/vision/Compare";
import "../styles/scene3d.css";

const BE_URL = import.meta.env.VITE_BE_URL || "http://localhost:4001";
const PICTURES = "/samples/splat";

// Served by the backend at /api/splat-sample. `level` turns the scene upright
// (x, y, z, w), `from` is where the camera stands and `to` what it looks at.
const SCENES = [
  { slug: "garden", name: "Garden", dots: "3.1 million dots", size: "72 MB", level: [0, -0.24505, 0.96951, 0], from: [3.1, 0.39, -0.16], to: [0.1, -0.95, 0.1] },
  { slug: "truck", name: "Truck", dots: "1.2 million dots", size: "28 MB", level: [0, -0.0841, 0.99646, 0], from: [4.5, 1.46, -0.98], to: [0.1, 0.35, -0.2] },
  { slug: "bonsai", name: "Bonsai", dots: "176,000 dots", size: "4 MB", level: [0, -0.34748, 0.93763, 0.01031], from: [-1.77, -0.9, -1.8], to: [-0.9, -1.44, 0.59] },
];
const TYPES = [".ply", ".splat", ".ksplat", ".spz"];

const editorHref = (file) => {
  if (!file?.url) return "/supersplat/index.html";
  return `/supersplat/index.html?load=${encodeURIComponent(file.url)}&filename=${encodeURIComponent(file.name)}`;
};

/** Upright, with the camera inside, coming in from a few steps away. */
function stepIn(win, scene) {
  const { elements, events } = win.scene;
  const splat = elements.find((e) => e.splatData);
  if (!scene) { events.fire("camera.focus"); return; }
  const Turn = splat.entity.getLocalRotation().constructor;
  const Point = splat.entity.getLocalPosition().constructor;
  splat.move(null, new Turn(...scene.level), null);
  events.fire("grid.setVisible", false);
  const target = () => new Point(...scene.to);
  const away = scene.from.map((v, i) => scene.to[i] + (v - scene.to[i]) * 1.7);
  if (!still()) events.fire("camera.setPose", { position: new Point(...away), target: target() }, 0);
  win.requestAnimationFrame(() => events.fire("camera.setPose", { position: new Point(...scene.from), target: target() }, still() ? 0 : 1));
}

export default function SplatViewer() {
  const boxRef = useRef(null);
  const frameRef = useRef(null);
  const fileRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // What is open: null for the picture, else { key, scene?, url?, file?, name? }.
  const [open, setOpen] = useState(null);
  const [ready, setReady] = useState(false);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState("");

  const show = (what) => {
    setReady(false);
    setProblem("");
    setOpen((was) => ({ ...what, key: (was?.key || 0) + 1 }));
    boxRef.current?.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
  };
  const openScene = (scene) => show({ scene, url: `${BE_URL}/api/splat-sample/${scene.slug}.ksplat`, name: `${scene.slug}.ksplat` });
  const openFile = (file) => {
    if (!file) return;
    if (!TYPES.some((t) => file.name.toLowerCase().endsWith(t))) {
      setProblem(`${file.name} isn't a splat. It takes PLY, SPLAT, KSPLAT and SPZ files.`);
      return;
    }
    show({ file, name: file.name });
  };

  // Wait until the editor has the scene, or says that it couldn't get it. Your
  // own file is handed over once the editor runs; its address takes no local one.
  useEffect(() => {
    if (!open) return undefined;
    let given = !open.file;
    const t = setInterval(() => {
      const win = frameRef.current?.contentWindow;
      try {
        if (!win?.scene) return;
        const there = win.scene.elements.some((e) => e.splatData);
        const popup = win.document.querySelector("#popup:not(.pcui-hidden)");
        if (!given && win.scene.events.functions.has("import")) {
          given = true;
          win.scene.events.invoke("import", [{ filename: open.file.name, contents: open.file }]);
        }
        if ((open.url || open.file) && !there && !popup) return;
        clearInterval(t);
        if (there) stepIn(win, open.scene);
        else if (popup) {
          // The editor tells it in its own words ("HTTP error 502: Bad Gateway …").
          popup.querySelector("#popup-header").textContent = "That did not load";
          popup.querySelector("#popup-text").textContent = open.file
            ? "This file could not be read. It may be damaged, or hold something else than a splat. Try another one."
            : "Its file could not be fetched just now. Close this, wait a minute, then choose the place again.";
        }
      } catch {
        clearInterval(t); // another version of the editor: it works, only the view is its own
      }
      setReady(true);
    }, 250);
    return () => clearInterval(t);
  }, [open]);

  // Real browser fullscreen: covers the navbar, Esc leaves it, and the
  // iframe keeps its scene (moving it in the DOM would reload it).
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else boxRef.current?.requestFullscreen?.().catch(() => {});
  };

  // F11 or Ctrl/Cmd+. toggle it from the keyboard.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "F11" || ((e.ctrlKey || e.metaKey) && e.key === ".")) {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, []);

  const name = open?.scene?.name || open?.name || "Empty editor";

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <div className="sight-font relative mx-auto max-w-container px-5 sm:px-6">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <SplitHeading as="h1" text="Walk into a *photograph*"
            className="text-h1" />
          <p className="max-w-[44ch] text-[16px] leading-snug text-ink-2 lg:pb-1.5">
            A Gaussian splat is a place rebuilt from photos, out of millions of soft dots. You can stand anywhere in it.
          </p>
        </header>

        <div ref={boxRef} className="splat-box mt-6">
          <Stage ratio="16 / 9"
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }}
            onDrop={(e) => { e.preventDefault(); setOver(false); openFile(e.dataTransfer.files?.[0]); }}
            dock={
              <>
                {open ? (
                  <>
                    <p className="min-w-0 truncate px-2 text-[17px] font-semibold">{name}</p>
                    <span className="ml-auto flex flex-wrap gap-2">
                      {document.fullscreenEnabled && (
                        <Button size="large" icon={isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />} title="F11" onClick={toggleFullscreen}>
                          {isFullscreen ? "Smaller" : "Full screen"}
                        </Button>
                      )}
                      {!isFullscreen && <Button size="large" variant="ghost" icon={<CloseOutlined />} onClick={() => setOpen(null)}>Close</Button>}
                    </span>
                  </>
                ) : (
                  <>
                    <Button variant="primary" size="large" className="max-sm:w-full" icon={<ArrowRightOutlined />} onClick={() => openScene(SCENES[0])}>Step into the garden, {SCENES[0].size}</Button>
                    <Button size="large" className="max-sm:flex-1" icon={<UploadOutlined />} onClick={() => fileRef.current?.click()}>Open your own</Button>
                    <Button size="large" variant="ghost" className="max-sm:flex-1" onClick={() => show({})}>Empty editor</Button>
                  </>
                )}
                <input ref={fileRef} type="file" accept={TYPES.join(",")} aria-label="Splat file" className="hidden"
                  onChange={(e) => { openFile(e.target.files?.[0]); e.target.value = ""; }} />
              </>
            }>
            {open ? (
              <>
                <iframe key={open.key} ref={frameRef} src={editorHref(open)} title="SuperSplat Editor" className="sight-fill border-0"
                  allow="clipboard-read; clipboard-write; web-share; xr-spatial-tracking" />
                {!ready && (
                  <div role="status" className="splat-wait">
                    {open.scene && <img src={`${PICTURES}/${open.scene.slug}.webp`} alt="" />}
                    <p><b>{open.name ? `Opening ${open.scene ? `the ${name.toLowerCase()}` : name}` : "Opening the editor"}</b>{open.scene && <span>{open.scene.size}</span>}</p>
                    <span aria-hidden className="splat-bar" />
                  </div>
                )}
              </>
            ) : (
              <>
                <Compare fill from={36} names={["Its dots", "The place"]} before={`${PICTURES}/dots.webp`} after={`${PICTURES}/place.webp`}
                  altBefore="A garden table as coloured dots on black" altAfter="The same garden table, looking like a photo" />
                <div aria-hidden className="drop-here" data-on={over || undefined}>Let go to open it</div>
              </>
            )}
          </Stage>
        </div>
        {problem && <p role="alert" className="mo-rise mt-3 text-[15px] font-medium text-rose-brand">{problem}</p>}

        <h2 className="mt-12 text-h2">Three places to stand in</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {SCENES.map((s) => (
            <Button key={s.slug} variant="ghost" className="scene-pick splat-pick" aria-pressed={open?.scene?.slug === s.slug} onClick={() => openScene(s)}
              onMouseEnter={(e) => play(e.currentTarget)} onMouseLeave={(e) => stop(e.currentTarget)} onFocus={(e) => play(e.currentTarget)} onBlur={(e) => stop(e.currentTarget)}>
              <span className="scene-shot">
                <img src={`${PICTURES}/${s.slug}.webp`} alt="" width="640" height="400" loading="lazy" />
                <NearVideo src={`${PICTURES}/${s.slug}.webm`} muted loop playsInline preload="none" aria-hidden tabIndex={-1} />
              </span>
              <span className="flex items-baseline justify-between gap-3 px-4 pb-3.5 pt-3">
                <span className="text-[17px] font-semibold text-ink-1">{s.name}</span>
                <span className="text-[14px] tabular-nums text-ink-2">{s.dots}, {s.size}</span>
              </span>
            </Button>
          ))}
        </div>

        <p className="mt-8 max-w-[70ch] text-[15px] leading-relaxed text-ink-2">
          The editor is{" "}
          <a href="https://superspl.at/editor" target="_blank" rel="noreferrer" className="idea">SuperSplat by PlayCanvas</a>.
          It can select, crop, move, recolour and export. Your own PLY, SPLAT, KSPLAT and SPZ files stay in your browser.
        </p>
        <p className="mt-3 max-w-[70ch] text-[15px] leading-relaxed text-ink-2">
          The garden and the bonsai were photographed for{" "}
          <a href="https://jonbarron.info/mipnerf360/" target="_blank" rel="noreferrer" className="idea">Mip-NeRF 360</a> by Jonathan Barron and others,{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="idea">CC BY 4.0</a>, the truck for{" "}
          <a href="https://www.tanksandtemples.org/" target="_blank" rel="noreferrer" className="idea">Tanks and Temples</a> by Arno Knapitsch and others.
          The files of dots come from Mark Kellogg&apos;s{" "}
          <a href="https://github.com/mkkellogg/GaussianSplats3D" target="_blank" rel="noreferrer" className="idea">GaussianSplats3D</a> demo.
        </p>
      </div>
    </div>
  );
}

const play = (card) => { if (!still()) card.querySelector("video")?.play().catch(() => {}); };
const stop = (card) => card.querySelector("video")?.pause();
