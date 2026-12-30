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
  // ── Cleaning ──
  { slug: "clean-text", name: "Clean up text", about: "Hidden characters, double spaces and odd marks gone, all at once.", kit: "text/clean", words: "fix pasted text formatting tidy pdf word cleaner", takes: ["text"], star: true, short: "Clean up" },
  { slug: "hidden-characters", name: "Find hidden characters", about: "Shows the characters nobody sees, and lookalikes from other alphabets.", kit: "text/clean", words: "invisible zero width space nbsp unicode homoglyph bom", takes: ["text"] },
  { slug: "remove-line-breaks", name: "Remove line breaks", about: "Text from a PDF or an e-mail runs on again, and the paragraphs stay.", kit: "text/clean", words: "join lines unwrap newline pdf copy", takes: ["text"] },
  { slug: "remove-extra-spaces", name: "Remove extra spaces", about: "Double spaces, tabs and spaces at the ends of lines go away.", kit: "text/clean", words: "whitespace trim double blanks tabs", takes: ["text"] },
  { slug: "remove-empty-lines", name: "Remove empty lines", about: "Closes the gaps in a text, or leaves one empty line where there were many.", kit: "text/clean", words: "blank lines delete gaps", takes: ["text"] },
  { slug: "remove-duplicate-lines", name: "Remove duplicate lines", about: "Keep each line of a list once, or find out which ones are there twice.", kit: "text/lines", words: "dedupe unique doubles", takes: ["text", "csv"] },
  { slug: "remove-punctuation", name: "Remove punctuation", about: "Only the words stay; apostrophes and hyphens inside them if you like.", kit: "text/strip", words: "strip marks symbols commas" },
  { slug: "remove-numbers", name: "Remove numbers", about: "Take out whole numbers, every digit, or the numbers in front of a list.", kit: "text/strip", words: "delete digits strip numbering list" },
  { slug: "remove-emojis", name: "Remove emojis", about: "Take the emojis out of a text, or keep nothing but them.", kit: "text/strip", words: "delete emoji smileys strip symbols", also: ["social"] },
  { slug: "remove-accents", name: "Remove accents", about: "Turns é into e and ł into l, for file names, forms and old systems.", kit: "text/strip", words: "diacritics ascii umlaut transliterate special letters" },
  { slug: "remove-html-tags", name: "Remove HTML tags", about: "Only the text of a web page, with its paragraphs, lists and tables.", kit: "text/strip", words: "strip html to text plain convert", takes: ["text"] },
  { slug: "smart-quotes", name: "Smart quotes", about: "Straight quotes become curly ones the way your language sets them, or back.", kit: "text/clean", words: "curly straight typographic quotation marks apostrophe dash" },
  // ── Letters and names ──
  { slug: "change-case", name: "Change case", about: "Capital letters, small letters, or a capital at the start of each sentence.", kit: "text/cases", words: "uppercase lowercase capitalize sentence case convert caps lock", takes: ["text"], star: true, short: "Change case" },
  { slug: "title-case", name: "Title case", about: "Capitals for a headline, by the rules of AP or Chicago.", kit: "text/cases", words: "capitalize headline heading title converter apa" },
  { slug: "name-styles", name: "camelCase and snake_case", about: "One name in every way that programs write it.", kit: "text/cases", words: "camel snake kebab pascal constant case converter variable", also: ["code"] },
  { slug: "slug-maker", name: "Slug for a web address", about: "Turns a title into the end of a link, also from Russian or Greek.", kit: "text/cases", words: "url slug permalink generator seo friendly", also: ["code"] },
  { slug: "sort-lines", name: "Sort lines", about: "Put a list in order: by letter, by number or by length, or shuffle it.", kit: "text/lines", words: "alphabetical order list shuffle randomize", takes: ["text", "csv"], star: true },
];
