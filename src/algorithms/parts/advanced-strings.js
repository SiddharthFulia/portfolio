// The parts of this topic, see README.md.
export default [
  { id: 'rolling-hash', title: 'Rolling hash', about: 'Read a text as one number, which is quicker to compare than its letters.', problems: ['fingerprint-of-a-text', 'are-two-pieces-of-a-text-equal', 'same-pieces-from-both-ends', 'find-a-small-picture-in-a-large-one'] },
  { id: 'z-array-and-manacher', title: 'Z array and Manacher', about: 'Reuse the stretch that reaches farthest instead of comparing it again.', problems: ['how-far-does-each-ending-match-the-beginning', 'palindromes-around-every-middle', 'longest-piece-written-twice-in-a-row', 'how-many-different-palindromes'] },
  { id: 'suffix-array-and-aho-corasick', title: 'Suffix array, Aho-Corasick', about: 'All endings of a text, or all words of a list, in one structure.', problems: ['find-a-word-in-the-sorted-endings', 'sort-all-endings-of-a-text', 'find-many-words-in-one-walk'] },
  { id: 'string-automata', title: 'String automata', about: 'A table that says for each letter how far the word has come, and never looks back.', problems: ['table-that-never-looks-back', 'how-many-texts-avoid-a-word'] },
  { id: 'lcp-array', title: 'LCP array and substrings', about: 'Repeated, shared and different pieces, read off the sorted endings of a text.', problems: ['common-beginnings-of-sorted-endings', 'shortest-text-that-does-not-occur', 'how-many-different-pieces', 'longest-piece-that-occurs-twice', 'longest-piece-that-all-texts-share'] },
  { id: 'rotations', title: 'Rotations and BWT', about: 'Write a text in a ring, sort all its turns, and get the text back from their last letters.', problems: ['first-turn-in-the-dictionary', 'last-letters-of-the-sorted-turns', 'text-from-the-last-letters-of-its-turns'] },
  { id: 'fuzzy-and-compression', title: 'Fuzzy search, compression', about: 'Find a word although some letters are wrong, or write a text with fewer signs.', problems: ['shorten-a-text-with-a-growing-word-list', 'find-a-word-with-up-to-k-wrong-letters'] },
  { id: 'first-tools', title: 'First tools', about: 'Small steps that the large text methods are made of.', problems: [] },
]
