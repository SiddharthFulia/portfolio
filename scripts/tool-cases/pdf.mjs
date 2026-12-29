export default {
  "merge-pdf": [
    { files: ["three.pdf", "one.pdf"], check: async ([r], { pdf, words, assert }) => { assert.equal((await pdf(r.bytes)).getPageCount(), 4); assert.deepEqual(await words(r.bytes), ["Page 1", "Page 2", "Page 3", "Page 1"]); } },
    { files: ["one.pdf", "locked.pdf"], error: /locked/ },
    { files: ["one.pdf", "broken.pdf"], error: /not a PDF/ },
  ],
};
