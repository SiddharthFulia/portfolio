// How a shelf of /tools is put in order. Plain data.
//   all     what its tools are called together: "All 84 image tools"
//   first   the few that speak for it in the overview, the ones asked for most
//   groups  small headings, and what stands under each: files of kits ("convert"
//           is kits/<shelf>/convert, "image/pad" one of another shelf) or single
//           tools by their slug. A slug counts before a file.
// scripts/check-workbench.mjs says when a tool stands under no heading.
import { TOOL_CATEGORIES } from "./categories.js";
import { onShelf } from "./registry.js";

const ORDER = {
  image: {
    all: "image tools",
    first: "compress-image convert-image resize-image crop-image transparent-background blur-areas collage-maker gif-maker",
    groups: {
      "Size and format": "convert paper ai-image",
      "Crop and shape": "shape frame design/shapes",
      "Light and colour": "look colour design/contrast design/effects",
      "Write and draw": "words hide pad design/svg",
      "Turn it into art": "art",
      "Collages, GIFs and icons": "join film mock icons",
      "What is in a picture": "info vector image-to-text",
    },
  },
  pdf: {
    all: "PDF tools",
    first: "merge-pdf split-pdf compress-pdf sign-pdf fill-pdf-form pdf-to-word jpg-to-pdf protect-pdf",
    groups: {
      "Pages": "pages choose organize crop",
      "Sign, fill and mark": "place fill highlight redact marks image/pad",
      "To and from PDF": "photos words write",
      "Paper and print": "sheets stationery colours",
      "Size, locks and details": "reduce lock about details bookmarks compare",
    },
  },
  media: {
    all: "video and sound tools",
    first: "compress-video convert-video video-to-gif sound-editor voice-recorder",
    groups: {
      "Video": "video filmTools slides snapshot video-editor download-video",
      "Sound": "soundEditor soundTools soundPictures convert-audio m4a-to-mp3 wav-to-mp3 even-loudness speech-and-music text/voice",
      "Subtitles": "subEditor subTools",
      "Record": "recorders booth prompter",
      "Music and listening": "tuner chords piano drums tap tones noise board",
    },
  },
  text: {
    all: "text tools",
    first: "word-counter compare-texts find-replace change-case clean-text",
    groups: {
      "Count and compare": "count measure compare",
      "Clean up": "clean strip replace",
      "Lines and lists": "lines lists",
      "Letters and styles": "cases letters image/art",
      "Get something out": "extract text-from-picture image-to-text",
      "Markdown": "mdpages mdtools",
      "Codes and numerals": "codes numerals",
      "Write and read": "notes voice reader typing cloud placeholder summarize-text",
      "Names and word games": "wheel groups play",
    },
  },
  social: {
    all: "social tools",
    first: "image-sizes post-counter emoji-picker carousel-maker link-in-bio",
    groups: {
      "Pictures": "sizes grid quote moments thumb image/frame image/mock",
      "Captions and words": "posts emoji names text/strip text/extract text/letters",
      "Links": "linkpage links",
      "Plan and count": "plan chapters rates draw",
    },
  },
  data: {
    all: "data tools",
    first: "json-formatter csv-viewer csv-chart excel-to-csv json-to-csv",
    groups: {
      "JSON": "json-text json-view json-shape schema",
      "Tables": "table-view table-chart table-tools table-files",
      "From one format to another": "convert yaml toml xml",
      "Maps, logs and numbers": "geo-view log-view encoding fake-view math/stats",
    },
  },
  code: {
    all: "developer tools",
    first: "base64 regex-tester uuid-generator jwt-reader cron-times",
    groups: {
      "Encode and decode": "encode strings chars tables image-to-base64 base64-to-image",
      "Format and convert": "format jsx types text/cases text/mdpages text/mdtools text/letters image/vector",
      "Test and check": "regex cron globs jsonpath semver weigh",
      "Websites": "web policy site snippets requests domain-lookup",
      "Tokens and ids": "tokens ids",
      "Numbers, time and networks": "time datefmt bits bases net",
      "Projects and servers": "project server chmod-calculator",
      "Pictures and playgrounds": "studio design/svgcss design/tokens responsive-images image/join image/icons image/mock business/barcodes",
      "To look up": "lists keyboard-codes",
    },
  },
  design: {
    all: "design tools",
    first: "color-picker color-palette contrast-checker gradient-maker smooth-shadow",
    groups: {
      "Colour": "pick palette contrast image/colour mix-colors",
      "Gradients, shadows and shapes": "gradients shadows shapes effects",
      "Layout and motion": "layout motion widgets",
      "Type and sizes": "type sizes text/placeholder",
      "Drawings and icons": "svg svgcss tokens image/icons image/mock image/pad image/vector",
    },
  },
  privacy: {
    all: "file and privacy tools",
    first: "password-generator encrypt-file open-zip zip-files remove-metadata",
    groups: {
      "Passwords and keys": "passwords strength codes password-reuse-check key-pair-generator secret-sharing",
      "Encrypt and hide": "encrypt-text decrypt-text encrypt-file decrypt-file note-page redact-text hide",
      "Files and archives": "files zip-view names hex-view download-time image/info",
      "Checksums and numbers": "hash-text file-checksum hmac-generator checks",
      "Traces you leave": "link-cleaner clip email-headers browser-view read-metadata remove-metadata qr-code",
    },
  },
  math: {
    all: "calculators",
    first: "scientific-calculator unit-converter percentage-calculator loan-calculator age-calculator",
    groups: {
      "Every day": "Calculator money percent",
      "Units and sizes": "Converter units sizes",
      "Dates and time": "dates hours Zones Clocks Timers Metronome sky",
      "Money": "loans saving living",
      "Health and training": "health training pregnancy",
      "Home and school": "recipes home school",
      "Numbers and equations": "fractions numbers algebra Plotter text/numerals",
      "Shapes": "geometry shapes points",
      "Chance and statistics": "stats chance Throws",
    },
  },
  business: {
    all: "business tools",
    first: "make-invoice make-receipt business-card margin-and-markup break-even",
    groups: {
      "Papers": "documents write-letter simple-agreement image/pad",
      "Cards, labels and signs": "cards signs signature barcodes",
      "Prices and taxes": "price math/percent",
      "Growth and costs": "growth running math/loans math/living",
      "Plan and decide": "boards gantt kanban tables meeting math/hours",
    },
  },
};

const kitOf = (t) => t.kit?.split("#")[0];

/** The tools of a shelf under their headings: [{ name, tools }]. What nobody has placed yet stands under the last one. */
function inGroups(id, tools) {
  const names = Object.keys(ORDER[id].groups), group = new Map(names.map((n) => [n, []]));
  const bySlug = new Map(), byKit = new Map();
  for (const n of names) for (const word of ORDER[id].groups[n].split(" ")) {
    if (tools.some((t) => t.slug === word)) bySlug.set(word, n); else byKit.set(word.includes("/") ? word : `${id}/${word}`, n);
  }
  for (const t of tools) group.get(bySlug.get(t.slug) ?? byKit.get(kitOf(t)) ?? names.at(-1)).push(t);
  return [...group].map(([name, list]) => ({ name, tools: list }));
}

export const SHELVES = TOOL_CATEGORIES.map((c) => {
  const tools = onShelf(c.id), { all, first } = ORDER[c.id];
  return { ...c, all, tools, first: first.split(" ").map((slug) => tools.find((t) => t.slug === slug)), groups: inGroups(c.id, tools) };
});

/** For the check: tools under no heading, and words in the lists above that fit nothing. */
export function outOfOrder() {
  return SHELVES.flatMap(({ id, tools }) => {
    const words = Object.values(ORDER[id].groups).join(" ").split(" "), first = ORDER[id].first.split(" ");
    const is = (t, w) => t.slug === w || kitOf(t) === (w.includes("/") ? w : `${id}/${w}`);
    return [
      ...tools.filter((t) => !words.some((w) => is(t, w))).map((t) => `${t.slug} stands under no heading of ${id}`),
      ...words.filter((w) => !tools.some((t) => is(t, w))).map((w) => `no tool of ${id} fits "${w}"`),
      ...first.filter((w) => !tools.some((t) => t.slug === w)).map((w) => `${w} is not on ${id}`),
    ];
  });
}
