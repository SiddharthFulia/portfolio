export default [
  // ── Counting and measuring ──
  { slug: "word-counter", name: "Word counter", about: "Count words, characters and sentences, and see the rhythm of your text.", kit: "text/count", words: "count words text length essay reading time letters", takes: ["text"], star: true, short: "Word count" },
  { slug: "character-counter", name: "Character counter", about: "Count characters with and without spaces, against a limit if there is one.", kit: "text/count", words: "letter count length limit bytes twitter sms", takes: ["text"] },
  { slug: "keyword-density", name: "Keyword density", about: "Which words and phrases come most often: single ones, pairs, or three in a row.", kit: "text/count", words: "seo frequent words phrases repeated word frequency", takes: ["text"] },
  { slug: "letter-frequency", name: "Letter frequency", about: "How often each letter comes, next to what is usual in English.", kit: "text/count", words: "count letters histogram cipher analysis" },
  { slug: "word-list", name: "List of all words", about: "Every word of a text once, in order, with how often it comes.", kit: "text/count", words: "unique words vocabulary index extract", takes: ["text"] },
  { slug: "readability", name: "Readability checker", about: "How hard a text is to read, with the sentences that make it so.", kit: "text/measure", words: "flesch kincaid gunning fog score grade level plain language", takes: ["text"] },
  { slug: "syllable-counter", name: "Syllable counter", about: "Syllables in every line, for poems, songs and haiku.", kit: "text/measure", words: "count syllables haiku poem lyrics meter" },
  // ── Comparing ──
  { slug: "compare-texts", name: "Compare two texts", about: "Shows line by line and word by word what was added, removed or changed.", kit: "text/compare", words: "diff difference checker changes versions", takes: ["text"], star: true, short: "Compare" },
  { slug: "compare-lists", name: "Compare two lists", about: "What is in both lists, and what is only in one of them.", kit: "text/compare", words: "common missing intersection difference venn", takes: ["text"] },
  { slug: "merge-lists", name: "Merge two lists", about: "Put lists below each other, in turns, or side by side with a sign between.", kit: "text/compare", words: "combine join zip interleave lines columns" },
  // ── Finding and replacing ──
  { slug: "find-replace", name: "Find and replace", about: "Change words, many pairs at once or a pattern, and see every place.", kit: "text/replace", words: "search substitute regex swap words bulk", takes: ["text"], star: true, short: "Replace" },
  { slug: "filter-lines", name: "Filter lines", about: "Keep or remove the lines that contain certain words.", kit: "text/replace", words: "grep delete lines containing keep search log", takes: ["text", "csv"] },
  { slug: "sort-lines", name: "Sort lines", about: "Put a list in order: by letter, by number or by length, or shuffle it.", kit: "text/lines", words: "alphabetical order list shuffle randomize", takes: ["text", "csv"], star: true },
  { slug: "remove-duplicate-lines", name: "Remove duplicate lines", about: "Keep each line of a list once, or find out which ones are there twice.", kit: "text/lines", words: "dedupe unique doubles", takes: ["text", "csv"] },
];
