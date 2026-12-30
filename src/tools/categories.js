// The shelves of /tools, in the order the page shows them. Plain data.
//   short   the name where there is no room for the whole one
export const TOOL_CATEGORIES = [
  { id: "image", label: "Images", hue: "var(--cat-ai)", about: "Convert, shrink, crop and retouch. Pictures stay on your device." },
  { id: "pdf", label: "PDF", hue: "var(--rose)", about: "Merge, split, sign, stamp and lock documents without sending them anywhere." },
  { id: "media", label: "Video and sound", short: "Media", hue: "var(--cat-sim)", about: "Trim, convert and record. Long films are worked on by the server and deleted after a day." },
  { id: "text", label: "Text", hue: "var(--cat-eng)", about: "Clean up, count, compare and rewrite the shape of any text." },
  { id: "social", label: "Social", hue: "var(--fuchsia)", about: "Posts, banners and captions in the sizes each network wants." },
  { id: "data", label: "Data", hue: "var(--cat-game)", about: "Read tables and JSON, find what is wrong with them and turn one into the other." },
  { id: "code", label: "Developer", hue: "var(--cat-tool)", about: "Encoders, formatters, testers and the references you look up every week." },
  { id: "design", label: "Design", hue: "var(--cat-ai)", about: "Colours, gradients, type and CSS you can copy." },
  { id: "privacy", label: "Files and privacy", short: "Privacy", hue: "var(--cat-game)", about: "Archives, checksums, passwords and encryption. Nothing here is ever saved or sent." },
  { id: "math", label: "Calculators", hue: "var(--cat-sim)", about: "Units, dates, money, health and the maths in between." },
  { id: "business", label: "Business", hue: "var(--cat-eng)", about: "Invoices, receipts and the numbers behind a small company." },
];

export const categoryAt = (id) => TOOL_CATEGORIES.find((c) => c.id === id);
