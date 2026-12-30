export default [
  { slug: "merge-pdf", name: "Merge PDFs", about: "Join several PDF files into one, in the order you choose.", kit: "pdf/pages", words: "combine join together documents", takes: ["pdf"], star: true, short: "Merge PDFs" },
  { slug: "split-pdf", name: "Split a PDF", about: "Into single pages, equal parts, chapters, or wherever you tap.", kit: "pdf/choose", words: "divide separate cut apart ranges chapters size burst", takes: ["pdf"], star: true },
  { slug: "extract-pdf-pages", name: "Extract PDF pages", about: "Tap the pages you want and get a new PDF with only those.", kit: "pdf/choose", words: "take out save some select keep odd even", takes: ["pdf"] },
  { slug: "delete-pdf-pages", name: "Delete PDF pages", about: "Tap the pages that should go. What was on them is really gone from the file.", kit: "pdf/choose", words: "remove drop erase", takes: ["pdf"] },
  { slug: "rotate-pdf", name: "Rotate a PDF", about: "Turn all pages, the odd or even ones, or only those you tap.", kit: "pdf/choose", words: "turn sideways upside down landscape portrait orientation", takes: ["pdf"] },
  { slug: "reverse-pdf", name: "Reverse a PDF", about: "The last page becomes the first. For scans that came out backwards.", kit: "pdf/pages", words: "backwards order last first flip pages", takes: ["pdf"] },
  { slug: "interleave-pdf", name: "Mix fronts and backs of a scan", about: "Two scans, one with the fronts and one with the backs, become one PDF in the right order.", kit: "pdf/pages", words: "interleave duplex alternate merge odd even double sided collate", takes: ["pdf"] },
  { slug: "remove-empty-pages", name: "Remove empty pages from a PDF", about: "Finds the blank pages by looking at them and takes them out, also in scans.", kit: "pdf/pages", words: "blank white pages delete scan", takes: ["pdf"] },
  { slug: "count-pdf-pages", name: "Count PDF pages", about: "The number of pages and the paper size of as many files as you like, with the sum.", kit: "pdf/pages", words: "how many number total several files print cost sheets", takes: ["pdf"] },
];
