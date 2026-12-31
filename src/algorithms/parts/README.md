# The parts of a topic

One file for each topic, `parts/<id>.js`, with the ids of `sections.js`. It says in which sub-categories the problems of a topic stand, and in which order.

```js
export default [
  { id: 'prefix-sums', title: 'Prefix sums', about: 'Add up once, then answer every stretch with one subtraction.', problems: ['range-sums', 'count-stretches-with-given-sum'] },
]
```

- `title`: the words people look for, at most 26 characters. "Prefix sums", not "Totals carried along".
- `about`: one sentence, at most 90 characters: what the problems have in common.
- `problems`: file names without `.js`, the easiest first. Every problem of the topic stands in exactly one part.
- A part has 2 to 12 problems, a topic 2 to 8 parts. The part to begin with comes first.
- The `id` is in addresses (`?part=prefix-sums`), so it stays when a title changes.

A problem that no part names is shown under "More", and `npm run check:site` stops. Check one topic with `node scripts/check-parts.mjs arrays`.
