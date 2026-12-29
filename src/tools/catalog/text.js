export default [
  { slug: "sort-lines", name: "Sort lines", about: "Put a list in order: by letter, by number or by length, or shuffle it.", kit: "text/lines", words: "alphabetical order list shuffle randomize", takes: ["text", "csv"], star: true },
  { slug: "remove-duplicate-lines", name: "Remove duplicate lines", about: "Keep each line of a list once, or find out which ones are there twice.", kit: "text/lines", words: "dedupe unique doubles", takes: ["text", "csv"] },
];
